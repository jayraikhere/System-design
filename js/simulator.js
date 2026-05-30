/* Core Simulation & Packet Traffic Engine */

import { getNodeCenter } from './canvas.js';
import { CATEGORY } from './components.js';

// Simulation state
let isPlaying = false;
let speedMultiplier = 1.0;
let packets = [];
let logs = {}; // nodeId -> Array of logs
let nodeTelemetry = {}; // nodeId -> metrics (cpu, latency, requests)
let sensorIntervals = {};
let lastStepTime = 0;
let simLoopId = null;

// Telemetry trackers for Cloud Metrics
export const globalTelemetry = {
  totalPacketsSent: 0,
  totalPacketsReceived: 0,
  totalPacketsFailed: 0,
  totalLatencySum: 0,
  totalLatencyCount: 0,
  cloudCpuHistory: Array(20).fill(0),
  cloudMemoryHistory: Array(20).fill(0),
  networkLatencyHistory: Array(20).fill(0),
  successHistory: Array(20).fill(0)
};

export function initSimulator() {
  packets = [];
  logs = {};
  nodeTelemetry = {};
  resetTelemetry();
}

export function resetTelemetry() {
  globalTelemetry.totalPacketsSent = 0;
  globalTelemetry.totalPacketsReceived = 0;
  globalTelemetry.totalPacketsFailed = 0;
  globalTelemetry.totalLatencySum = 0;
  globalTelemetry.totalLatencyCount = 0;
  globalTelemetry.cloudCpuHistory = Array(20).fill(0);
  globalTelemetry.cloudMemoryHistory = Array(20).fill(0);
  globalTelemetry.networkLatencyHistory = Array(20).fill(0);
  globalTelemetry.successHistory = Array(20).fill(0);
}

// Log Writer with 500 lines FIFO cap
export function addLog(nodeId, text, type = 'system') {
  if (!logs[nodeId]) {
    logs[nodeId] = [];
  }
  const time = new Date().toLocaleTimeString();
  logs[nodeId].push({
    time,
    text,
    type
  });
  
  // Strict FIFO cap of 500 entries
  if (logs[nodeId].length > 500) {
    logs[nodeId].shift();
  }
  
  // Trigger UI update if logs panel is open for this node
  const activeLogsNode = document.getElementById('active-logs-node-id');
  if (activeLogsNode && activeLogsNode.value === String(nodeId)) {
    const consoleScreen = document.getElementById('console-screen');
    if (consoleScreen) {
      const line = document.createElement('div');
      line.className = `console-line ${type}`;
      line.textContent = `[${time}] ${text}`;
      consoleScreen.appendChild(line);
      consoleScreen.scrollTop = consoleScreen.scrollHeight;
    }
  }
}

export function getLogs(nodeId) {
  return logs[nodeId] || [];
}

export function clearLogs(nodeId) {
  logs[nodeId] = [];
  const activeLogsNode = document.getElementById('active-logs-node-id');
  if (activeLogsNode && activeLogsNode.value === String(nodeId)) {
    const consoleScreen = document.getElementById('console-screen');
    if (consoleScreen) consoleScreen.innerHTML = '';
  }
}

// Cubic Bezier interpolation
function getCubicBezierPoint(t, p0, p1, p2, p3) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const t2 = t * t;
  const t3 = t2 * t;
  
  const x = mt3 * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t3 * p3.x;
  const y = mt3 * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t3 * p3.y;
  
  return { x, y };
}

// Launch simulation packets
export function sendPacket(fromNode, toNode, protocol, payload = {}, isAck = false, routeHistory = []) {
  const packetId = Math.random().toString(36).substr(2, 9);
  
  // Log transmission
  if (!isAck) {
    globalTelemetry.totalPacketsSent++;
    addLog(fromNode.id, `TRANSMIT packet [${protocol.toUpperCase()}] to IP: ${toNode.ip} (Device: ${toNode.name})`, 'sent');
  } else {
    addLog(fromNode.id, `SENDING TCP-ACK reply back to IP: ${toNode.ip}`, 'recv');
  }
  
  // Set up packet attributes
  packets.push({
    id: packetId,
    fromId: fromNode.id,
    toId: toNode.id,
    fromIp: fromNode.ip,
    toIp: toNode.ip,
    protocol,
    payload,
    isAck,
    progress: 0,
    speed: 0.015 * speedMultiplier, // base travel increment
    status: 'moving',
    routeHistory: routeHistory // trace proxy chain jumps
  });
  
  // Update node telemetry usage
  updateNodeLoad(fromNode.id, 5);
}

function updateNodeLoad(nodeId, percentage) {
  if (!nodeTelemetry[nodeId]) {
    nodeTelemetry[nodeId] = { cpu: 0, ram: 0, hits: 0 };
  }
  nodeTelemetry[nodeId].cpu = Math.min(100, nodeTelemetry[nodeId].cpu + percentage);
  nodeTelemetry[nodeId].ram = Math.min(100, nodeTelemetry[nodeId].ram + (percentage * 0.4));
  nodeTelemetry[nodeId].hits++;
}

// Start simulation loops
export function startSimulation(nodes, connections, updateUiCallback) {
  if (isPlaying) return;
  isPlaying = true;
  lastStepTime = performance.now();
  
  // Start the render/update loop
  function loop(time) {
    if (!isPlaying) return;
    updatePackets(time, nodes, connections, updateUiCallback);
    updateNodeTelemetryDecay(nodes);
    simLoopId = requestAnimationFrame(loop);
  }
  simLoopId = requestAnimationFrame(loop);
  
  // Start Continuous Emitters for Edge Devices (Sensors or active WebSockets/Clients)
  nodes.forEach(node => {
    if (node.category === CATEGORY.EDGE && node.status === 'active') {
      startEdgeEmitter(node, nodes, connections);
    }
  });
}

// Stop/Clear simulation
export function stopSimulation() {
  isPlaying = false;
  if (simLoopId) {
    cancelAnimationFrame(simLoopId);
    simLoopId = null;
  }
  
  // Stop all sensor and edge loops
  Object.keys(sensorIntervals).forEach(id => {
    clearInterval(sensorIntervals[id]);
  });
  sensorIntervals = {};
  
  // Clear all packets from HTML
  packets.forEach(p => {
    const el = document.getElementById(`packet-${p.id}`);
    if (el) el.remove();
  });
  packets = [];
  
  resetTelemetry();
}

// Pause simulation
export function pauseSimulation() {
  isPlaying = false;
  if (simLoopId) {
    cancelAnimationFrame(simLoopId);
    simLoopId = null;
  }
  
  // Stop all loops
  Object.keys(sensorIntervals).forEach(id => {
    clearInterval(sensorIntervals[id]);
  });
  sensorIntervals = {};
}

// Adjust simulation running rate
export function setSimulationSpeed(speed) {
  speedMultiplier = speed;
  // Update speed of in-flight packets
  packets.forEach(p => {
    p.speed = 0.015 * speedMultiplier;
  });
}

// Emits continuous sensor or websocket/http client streams
function startEdgeEmitter(edgeNode, nodes, connections) {
  if (sensorIntervals[edgeNode.id]) {
    clearInterval(sensorIntervals[edgeNode.id]);
  }
  
  // Calculate speed frequency adjusted for global rate
  const frequency = (edgeNode.type === 'sensor' 
    ? (edgeNode.config.dataInterval || 1000) 
    : (edgeNode.config.edgeSpeed || 1500)) / speedMultiplier;
  
  sensorIntervals[edgeNode.id] = setInterval(() => {
    if (!isPlaying) return;
    
    // Find outgoing routes
    const outgoing = connections.filter(conn => conn.from === edgeNode.id);
    if (outgoing.length === 0) return;
    
    outgoing.forEach(conn => {
      const destNode = nodes.find(n => n.id === conn.to);
      if (destNode) {
        let payload = {};
        if (edgeNode.type === 'sensor') {
          const range = edgeNode.config.dataRange || { min: 10, max: 40 };
          const val = (Math.random() * (range.max - range.min) + range.min).toFixed(1);
          payload = {
            sensorType: edgeNode.config.dataType || 'temperature',
            value: val,
            unit: edgeNode.config.dataType === 'temperature' ? '°C' : 'hPa',
            timestamp: Date.now()
          };
        } else {
          payload = {
            request: edgeNode.config.connectionMode === 'http' ? 'GET /api/v1/status HTTP/1.1' : 'WS_FEED',
            userAgent: edgeNode.name,
            tick: Date.now()
          };
        }
        sendPacket(edgeNode, destNode, conn.protocol, payload);
      }
    });
  }, frequency);
}

// Manual single request trigger (HTTP)
export function sendManualRequest(nodeId, nodes, connections) {
  const node = nodes.find(n => n.id === nodeId);
  if (!node || node.status === 'failed') return;
  
  const outgoing = connections.filter(conn => conn.from === nodeId);
  if (outgoing.length === 0) {
    addLog(nodeId, 'TRANSMIT ERROR: No outgoing network connections configured.', 'warn');
    return;
  }
  
  outgoing.forEach(conn => {
    const destNode = nodes.find(n => n.id === conn.to);
    if (destNode) {
      const payload = {
        request: 'GET /api/v1/resource HTTP/1.1',
        host: destNode.ip,
        client: node.name,
        timestamp: Date.now()
      };
      // Send manual HTTP requests via TCP protocol
      sendPacket(node, destNode, 'tcp', payload);
    }
  });
}

// Restart sensors when nodes are resumed/speed changes
export function refreshSensors(nodes, connections) {
  if (!isPlaying) return;
  // Clear and restart
  Object.keys(sensorIntervals).forEach(id => {
    clearInterval(sensorIntervals[id]);
  });
  sensorIntervals = {};
  
  nodes.forEach(node => {
    if (node.category === CATEGORY.EDGE && node.status === 'active') {
      startEdgeEmitter(node, nodes, connections);
    }
  });
}

// Main Frame Processing Loop
function updatePackets(time, nodes, connections, updateUiCallback) {
  const container = document.getElementById('canvas-container');
  if (!container) return;
  
  for (let i = packets.length - 1; i >= 0; i--) {
    const p = packets[i];
    p.progress += p.speed;
    
    let packetEl = document.getElementById(`packet-${p.id}`);
    
    // Check if packet reached destination
    if (p.progress >= 1.0) {
      if (packetEl) packetEl.remove();
      packets.splice(i, 1);
      
      handlePacketArrival(p, nodes, connections);
      continue;
    }
    
    // Check if packet passed failed device mid-way
    const fromNode = nodes.find(n => n.id === p.fromId);
    const toNode = nodes.find(n => n.id === p.toId);
    
    if (!fromNode || !toNode) {
      if (packetEl) packetEl.remove();
      packets.splice(i, 1);
      continue;
    }
    
    // If destination node is offline, packet gets dropped at the end or mid-flight
    if (toNode.status === 'failed' && p.progress >= 0.5 && p.status !== 'dropped') {
      p.status = 'dropped';
      if (packetEl) packetEl.classList.add('error');
      
      globalTelemetry.totalPacketsFailed++;
      addLog(toNode.id, `DROP: Device is OFFLINE. Packet [${p.protocol.toUpperCase()}] from IP: ${p.fromIp} dropped.`, 'drop');
      
      if (p.protocol === 'tcp' && !p.isAck) {
        // TCP nodes notice dropped messages and report timeouts
        addLog(fromNode.id, `TIMEOUT: TCP Transmission to IP: ${p.toIp} lost connection. Re-trying...`, 'warn');
      }
    }
    
    // Delete visual dropped packets slowly (fadeout simulation)
    if (p.status === 'dropped') {
      p.speed = 0.005; // decelerate
      if (p.progress >= 0.9) {
        if (packetEl) packetEl.remove();
        packets.splice(i, 1);
        continue;
      }
    }
    
    // Calculate path point along Bezier curves
    const fromCenter = getNodeCenter(p.fromId);
    const toCenter = getNodeCenter(p.toId);
    
    const dx = toCenter.x - fromCenter.x;
    const controlOffset = Math.max(Math.abs(dx) * 0.5, 50);
    
    const p0 = fromCenter;
    const p1 = { x: fromCenter.x + controlOffset, y: fromCenter.y };
    const p2 = { x: toCenter.x - controlOffset, y: toCenter.y };
    const p3 = toCenter;
    
    const coords = getCubicBezierPoint(p.progress, p0, p1, p2, p3);
    
    // Render/Move DOM Packet Element
    if (!packetEl) {
      packetEl = document.createElement('div');
      packetEl.id = `packet-${p.id}`;
      packetEl.className = `packet ${p.protocol}`;
      container.appendChild(packetEl);
    }
    
    packetEl.style.left = `${coords.x}px`;
    packetEl.style.top = `${coords.y}px`;
  }
  
  // Callback to update telemetry in UI
  updateUiCallback();
}

// Handlers for arrived packets
function handlePacketArrival(p, nodes, connections) {
  const toNode = nodes.find(n => n.id === p.toId);
  const fromNode = nodes.find(n => n.id === p.fromId);
  
  if (!toNode || toNode.status === 'failed') return; // dropped
  
  updateNodeLoad(toNode.id, 10);
  
  // Normal Packet arrived
  addLog(toNode.id, `RECEIVED packet [${p.protocol.toUpperCase()}] from IP: ${p.fromIp} (Payload: ${JSON.stringify(p.payload)})`, 'recv');
  
  // Custom logic for CDN caching edge proxy
  if (toNode.type === 'cdn') {
    const hitRatio = parseFloat(toNode.config.cacheHitRatio !== undefined ? toNode.config.cacheHitRatio : 0.75);
    const isHit = Math.random() < hitRatio;
    
    if (isHit) {
      addLog(toNode.id, `CDN CACHE HIT: Static content matched. Returning cached assets directly to IP: ${p.fromIp} (Offloaded origin server).`, 'recv');
      if (p.protocol === 'tcp') {
        addLog(fromNode.id, `SUCCESS: TCP transaction complete (Served by Edge CDN).`, 'recv');
        
        // Propagate success back to hops immediately
        if (p.routeHistory && p.routeHistory.length > 0) {
          p.routeHistory.forEach(hopId => {
            addLog(hopId, `SUCCESS: TCP transaction cached at CDN edge.`, 'recv');
          });
        }
        
        globalTelemetry.totalPacketsReceived++;
        // CDN returns edge traffic extremely quickly! (5-15ms)
        const latency = Math.round(5 + Math.random() * 10);
        globalTelemetry.totalLatencySum += latency;
        globalTelemetry.totalLatencyCount++;
      } else {
        globalTelemetry.totalPacketsReceived++;
      }
      return; // Stop forwarding on cache hit
    } else {
      addLog(toNode.id, `CDN CACHE MISS: Dynamic request or cache expired. Querying origin server...`, 'warn');
      // Set policy to forward to origin target
      toNode.config.routePolicy = 'forward';
    }
  }

  // Custom log embellishment for Kubernetes nodes
  if (toNode.type === 'k8s-cluster' || toNode.type === 'managed-k8s') {
    const podsCount = parseInt(toNode.config.pods || 3);
    const replicaId = Math.floor(Math.random() * podsCount) + 1;
    addLog(toNode.id, `K8S INGRESS: Routing request to Pod replica instance: pod-${toNode.type}-replica-${replicaId}`, 'system');
  }
  
  // Check custom device traffic policies (Reply vs Redirect)
  const policy = toNode.config.routePolicy || 'reply';
  
  if (policy === 'forward' && toNode.config.forwardTargetId) {
    // Forward/Redirect proxy routing logic
    const targetId = parseInt(toNode.config.forwardTargetId);
    const targetNode = nodes.find(n => n.id === targetId);
    
    if (targetNode && targetNode.status === 'active') {
      addLog(toNode.id, `PROXY REDIRECT: Redirecting packet to backend IP: ${targetNode.ip} (${targetNode.name})`, 'sent');
      
      // Append current node's previous hop to the route history
      const nextHistory = [...(p.routeHistory || []), fromNode.id];
      
      setTimeout(() => {
        if (isPlaying && toNode.status === 'active') {
          sendPacket(toNode, targetNode, p.protocol, p.payload, false, nextHistory);
        }
      }, 120);
    } else {
      addLog(toNode.id, `REDIRECT ERROR: Forward target server is offline or unreachable.`, 'warn');
      if (p.protocol === 'tcp') {
        // If TCP, log error and immediately propagate TCP timeout/failure to history
        addLog(fromNode.id, `HTTP/TCP ERROR: 502 Bad Gateway received from IP: ${toNode.ip}`, 'drop');
        if (p.routeHistory && p.routeHistory.length > 0) {
          p.routeHistory.forEach(hId => {
            addLog(hId, `TCP Error: Connection failed (502 Bad Gateway)`, 'drop');
          });
        }
      }
    }
  } else {
    // Reply policy (default processing behavior)
    if (p.protocol === 'tcp') {
      // Immediate TCP response confirmation without visual reverse packet
      addLog(toNode.id, `SUCCESS: TCP transaction complete. Replying to IP: ${p.fromIp}`, 'sent');
      addLog(fromNode.id, `SUCCESS: TCP transaction acknowledged by IP: ${toNode.ip}`, 'recv');
      
      // Walk back history list to log success immediately on all proxy hops
      if (p.routeHistory && p.routeHistory.length > 0) {
        p.routeHistory.forEach(hopId => {
          addLog(hopId, `SUCCESS: TCP hop complete & transaction verified.`, 'recv');
        });
      }
      
      globalTelemetry.totalPacketsReceived++;
      const latency = Math.round(50 + Math.random() * 40);
      globalTelemetry.totalLatencySum += latency;
      globalTelemetry.totalLatencyCount++;
    } else {
      // UDP
      globalTelemetry.totalPacketsReceived++;
    }
    
    // Execute server processing behaviors
    if (toNode.type === 'loadbalancer4' || toNode.type === 'loadbalancer7' || toNode.type === 'cloud-l4-lb' || toNode.type === 'cloud-l7-lb') {
      forwardTraffic(toNode, p, nodes, connections);
    }
    
    if (toNode.type === 'server' || toNode.type === 'cloudvm') {
      triggerServerProcessing(toNode, p, nodes, connections);
    }
  }
}

// Forward routing for routers/load balancers
function forwardTraffic(lbNode, originalPacket, nodes, connections) {
  const outgoing = connections.filter(conn => conn.from === lbNode.id);
  if (outgoing.length === 0) {
    addLog(lbNode.id, `CONFIG ERROR: Load Balancer has no backend destination links.`, 'warn');
    return;
  }
  
  // Choose backend based on round-robin algorithm
  let targetIndex = 0;
  if (!lbNode.config.lastRouteIndex) lbNode.config.lastRouteIndex = 0;
  targetIndex = lbNode.config.lastRouteIndex % outgoing.length;
  lbNode.config.lastRouteIndex++;
  
  const conn = outgoing[targetIndex];
  const backend = nodes.find(n => n.id === conn.to);
  
  if (backend) {
    addLog(lbNode.id, `FORWARDING: Routing packet from IP: ${originalPacket.fromIp} to Backend IP: ${backend.ip} via ${conn.protocol.toUpperCase()}`, 'sent');
    setTimeout(() => {
      if (isPlaying && lbNode.status === 'active') {
        sendPacket(lbNode, backend, conn.protocol, originalPacket.payload);
      }
    }, 100);
  }
}

// Process actions at the app servers
function triggerServerProcessing(srvNode, packet, nodes, connections) {
  // Find connected Database, Redis, Kafka, or Analytics nodes
  const outgoing = connections.filter(conn => conn.from === srvNode.id);
  
  outgoing.forEach(conn => {
    const dest = nodes.find(n => n.id === conn.to);
    if (!dest) return;
    
    // Intelligently route queries
    let delay = 150;
    
    if (dest.type === 'database' || dest.type === 'managed-db') {
      // Trigger Query Write/Read
      addLog(srvNode.id, `QUERY DATABASE: Writing payload records to database IP: ${dest.ip}`, 'sent');
      setTimeout(() => {
        if (isPlaying && srvNode.status === 'active') {
          sendPacket(srvNode, dest, conn.protocol, { query: 'INSERT', data: packet.payload });
        }
      }, delay);
    }
    else if (dest.type === 'redis' || dest.type === 'managed-redis') {
      // Cache query lookup
      addLog(srvNode.id, `CACHE CHECK: Querying IP: ${dest.ip} for redis cache records`, 'sent');
      setTimeout(() => {
        if (isPlaying && srvNode.status === 'active') {
          sendPacket(srvNode, dest, conn.protocol, { cacheKey: 'lookup', payload: packet.payload });
        }
      }, 50);
    }
    else if (dest.type === 'kafka' || dest.type === 'managed-kafka') {
      // Publish event streams
      addLog(srvNode.id, `PUBLISH STREAM: Ingesting telemetry event into Kafka stream IP: ${dest.ip}`, 'sent');
      setTimeout(() => {
        if (isPlaying && srvNode.status === 'active') {
          sendPacket(srvNode, dest, conn.protocol, { topic: 'sensor-telemetry', data: packet.payload });
        }
      }, 80);
    }
    else if (dest.type === 'analytics' || dest.type === 'cloud-analytics') {
      // Post logs
      addLog(srvNode.id, `ANALYTICS: Reporting event logs to IP: ${dest.ip}`, 'sent');
      setTimeout(() => {
        if (isPlaying && srvNode.status === 'active') {
          sendPacket(srvNode, dest, conn.protocol, { action: 'telemetry_log', payload: packet.payload });
        }
      }, 200);
    }
  });
}

// Decrease CPU / Memory workload on nodes slowly over time (decay simulation)
function updateNodeTelemetryDecay(nodes) {
  nodes.forEach(node => {
    if (!nodeTelemetry[node.id]) {
      nodeTelemetry[node.id] = { cpu: 0, ram: 0, hits: 0 };
    }
    const t = nodeTelemetry[node.id];
    t.cpu = Math.max(0, t.cpu - 0.5); // decay CPU workload
    t.ram = Math.max(0, t.ram - 0.2); // decay Memory usage
  });
  
  // Aggregate cloud telemetry analytics for graphs
  aggregateCloudMetrics(nodes);
}

function aggregateCloudMetrics(nodes) {
  let cloudNodes = nodes.filter(n => n.category === CATEGORY.CLOUD);
  if (cloudNodes.length === 0) return;
  
  let totalCpu = 0;
  let totalRam = 0;
  
  cloudNodes.forEach(node => {
    const telemetry = nodeTelemetry[node.id] || { cpu: 0, ram: 0 };
    totalCpu += telemetry.cpu;
    totalRam += telemetry.ram;
  });
  
  const avgCpu = Math.min(100, Math.round(totalCpu / cloudNodes.length));
  const avgRam = Math.min(100, Math.round(totalRam / cloudNodes.length));
  
  // Shift arrays & insert newest entries
  globalTelemetry.cloudCpuHistory.shift();
  globalTelemetry.cloudCpuHistory.push(avgCpu);
  
  globalTelemetry.cloudMemoryHistory.shift();
  globalTelemetry.cloudMemoryHistory.push(avgRam);
  
  // Network Latency & Success Rates
  const currentLatency = globalTelemetry.totalLatencyCount > 0 
    ? Math.round(globalTelemetry.totalLatencySum / globalTelemetry.totalLatencyCount)
    : 0;
  
  globalTelemetry.networkLatencyHistory.shift();
  globalTelemetry.networkLatencyHistory.push(currentLatency);
  
  const totalAttempts = globalTelemetry.totalPacketsSent;
  const successRatio = totalAttempts > 0 
    ? Math.round(((totalAttempts - globalTelemetry.totalPacketsFailed) / totalAttempts) * 100)
    : 100;
    
  globalTelemetry.successHistory.shift();
  globalTelemetry.successHistory.push(successRatio);
}

export function getNodeTelemetry(nodeId) {
  return nodeTelemetry[nodeId] || { cpu: 0, ram: 0, hits: 0 };
}
