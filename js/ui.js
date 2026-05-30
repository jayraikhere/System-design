/* User Interface Elements and Modals Manager */

import { COMPONENT_CATALOG, CATEGORY } from './components.js';
import { getLogs, clearLogs, getNodeTelemetry, globalTelemetry } from './simulator.js';

let activeOpenNode = null;
let chartsInterval = null;

// Populate sidebar component tools
export function populateSidebar(sidebarContentId, filterQuery = '') {
  const sidebar = document.getElementById(sidebarContentId);
  if (!sidebar) return;
  
  // Group elements by category
  const categories = {
    [CATEGORY.EDGE]: { title: 'Edge Devices', class: 'group-edge', list: [] },
    [CATEGORY.ONPREM]: { title: 'On-Premise Infrastructure', class: 'group-onprem', list: [] },
    [CATEGORY.CLOUD]: { title: 'Cloud & SaaS Managed Services', class: 'group-cloud', list: [] }
  };
  
  const q = filterQuery.toLowerCase().trim();
  
  COMPONENT_CATALOG.forEach(item => {
    const matches = !q || item.name.toLowerCase().includes(q) || item.type.toLowerCase().includes(q);
    if (matches && categories[item.category]) {
      categories[item.category].list.push(item);
    }
  });
  
  // Render html
  let html = '';
  Object.keys(categories).forEach(catKey => {
    const cat = categories[catKey];
    if (cat.list.length === 0) return; // skip empty groups
    
    html += `
      <div class="component-group ${cat.class}">
        <div class="component-group-title">${cat.title}</div>
        <div class="component-list">
    `;
    
    cat.list.forEach(item => {
      html += `
        <div class="component-item" draggable="true" data-type="${item.type}">
          ${item.icon}
          <div class="component-name">${item.name}</div>
        </div>
      `;
    });
    
    html += `
        </div>
      </div>
    `;
  });
  
  if (!html) {
    html = `<div style="font-size: 12px; color: var(--text-muted); text-align: center; padding: 20px;">No matching services found.</div>`;
  }
  
  sidebar.innerHTML = html;
  
  // Register HTML5 drag start events
  sidebar.querySelectorAll('.component-item').forEach(item => {
    item.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', item.dataset.type);
    });
  });
}

// Open modal popup helper
export function openModal(modalId) {
  const overlay = document.getElementById(modalId);
  if (overlay) {
    overlay.classList.add('open');
  }
}

// Close modal popup helper
export function closeModal(modalId) {
  const overlay = document.getElementById(modalId);
  if (overlay) {
    overlay.classList.remove('open');
  }
}

// Initialize all modal close actions
export function initModals() {
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        closeModal(overlay.id);
        if (overlay.id === 'modal-cloud-dashboard' && chartsInterval) {
          clearInterval(chartsInterval);
          chartsInterval = null;
        }
      }
    });
  });
  
  document.querySelectorAll('.modal-close-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const modal = btn.closest('.modal-overlay');
      closeModal(modal.id);
      if (modal.id === 'modal-cloud-dashboard' && chartsInterval) {
        clearInterval(chartsInterval);
        chartsInterval = null;
      }
    });
  });
}

/// Open settings and logs for clicked node
export function openDeviceModal(node, allNodes, connections, onSaveCallback, onToggleStatusCallback, onManualRequestCallback, onToggleConnectionProtocol, onDeleteConnection, onFlipConnection) {
  activeOpenNode = node;
  
  const modal = document.getElementById('modal-device-config');
  const title = document.getElementById('device-modal-title');
  const activeIdInput = document.getElementById('active-logs-node-id');
  const infoCategory = document.getElementById('info-device-category');
  const infoType = document.getElementById('info-device-type');
  
  // Set basic details
  activeIdInput.value = node.id;
  title.innerText = `${node.name} Logs & Configuration`;
  infoCategory.innerText = node.category.toUpperCase();
  infoType.innerText = node.type.toUpperCase();
  
  // Display specific configuration form inputs based on node type
  renderConfigTabs(node, allNodes, connections, onSaveCallback, onToggleStatusCallback, onManualRequestCallback, onToggleConnectionProtocol, onDeleteConnection, onFlipConnection);
  
  // Load initial logs
  renderLogs(node.id);
  
  openModal('modal-device-config');
}

// Render dynamic tab parameters based on category/type
function renderConfigTabs(node, allNodes, connections, onSaveCallback, onToggleStatusCallback, onManualRequestCallback, onToggleConnectionProtocol, onDeleteConnection, onFlipConnection) {
  const container = document.getElementById('config-tabs-container');
  if (!container) return;
  
  // Query connections connected to this node
  const nodeConns = connections.filter(c => c.from === node.id || c.to === node.id);
  
  let html = `
    <!-- Tabs Header -->
    <div class="tab-container">
      <button class="tab-btn active" data-tab="tab-logs">Console Logs</button>
      <button class="tab-btn" data-tab="tab-settings">Network & Properties</button>
      <button class="tab-btn" data-tab="tab-connections">Cables & Wires</button>
    </div>
    
    <!-- Tab logs -->
    <div class="tab-content active" id="tab-logs">
      <div class="console-container">
        <div class="console-header-actions">
          <div class="console-title">FIFO Log Terminal (Capped at 500 lines)</div>
          <button class="node-btn clear-logs-btn" style="color: var(--color-error)">Clear Console</button>
        </div>
        <div class="console-screen" id="console-screen"></div>
      </div>
    </div>
    
    <!-- Tab settings -->
    <div class="tab-content" id="tab-settings">
      <div class="form-group">
        <label>Device Label Name</label>
        <input type="text" class="form-control" id="cfg-device-name" value="${node.name}">
      </div>
      <div class="form-group">
        <label>Static IP Address</label>
        <input type="text" class="form-control" id="cfg-device-ip" value="${node.ip}" style="font-family: var(--font-mono)">
      </div>
  `;
  
  // Edge-specific options (frequency and socket toggle)
  if (node.category === CATEGORY.EDGE) {
    html += `
      <div class="form-group" style="border-top: 1px solid rgba(255,255,255,0.06); padding-top: 12px;">
        <label>Connection Protocol Mode</label>
        <select class="form-control" id="cfg-connection-mode">
          <option value="http" ${node.config.connectionMode === 'http' ? 'selected' : ''}>HTTP Requests (Manual/Periodic)</option>
          <option value="websocket" ${node.config.connectionMode === 'websocket' ? 'selected' : ''}>WebSocket (Continuous Data Stream)</option>
        </select>
      </div>
      <div class="form-group">
        <label>Individual Packet Speed / Frequency (ms)</label>
        <input type="number" class="form-control" id="cfg-edge-speed" value="${node.config.edgeSpeed || 1500}" min="200" max="10000">
      </div>
      <div class="form-group" id="manual-trigger-group" style="display: ${node.config.connectionMode === 'http' ? 'block' : 'none'}">
        <label>Manual Actions</label>
        <button class="node-btn" id="cfg-manual-req-btn" style="width: 100%; height: 35px; background: rgba(0, 240, 255, 0.1); border-color: var(--color-edge); font-weight:600;">
          Send HTTP GET Request Now
        </button>
      </div>
    `;
  }
  
  // Category-specific properties (HDD, SSD, NVMe or Rate limits)
  if (node.type === 'database-sql' || node.type === 'database-nosql' || node.type === 'database' || node.type === 'managed-db' || node.type === 'managed-nosql') {
    html += `
      <div class="form-group">
        <label>Database Engine</label>
        <select class="form-control" id="cfg-db-engine">
          <option value="PostgreSQL" ${node.config.dbType === 'PostgreSQL' || node.config.engine === 'Aurora MySQL' ? 'selected' : ''}>PostgreSQL / Aurora (SQL)</option>
          <option value="MongoDB" ${node.config.dbType === 'MongoDB' || node.config.billingMode ? 'selected' : ''}>MongoDB / DynamoDB (NoSQL)</option>
          <option value="Cassandra" ${node.config.dbType === 'Cassandra' ? 'selected' : ''}>Cassandra (Wide Column)</option>
        </select>
      </div>
      <div class="form-group">
        <label>Disk Storage Medium</label>
        <select class="form-control" id="cfg-db-disk">
          <option value="HDD" ${node.config.diskType === 'HDD' ? 'selected' : ''}>HDD (Slower I/O, High Latency)</option>
          <option value="SSD" ${node.config.diskType === 'SSD' ? 'selected' : ''}>SSD (Fast Flash Storage)</option>
          <option value="NVMe" ${node.config.diskType === 'NVMe' ? 'selected' : ''}>NVMe M.2 (Max Write/Read Speeds)</option>
        </select>
      </div>
    `;
  }
  else if (node.type === 'cdn') {
    const ratio = node.config.cacheHitRatio !== undefined ? node.config.cacheHitRatio : 0.75;
    html += `
      <div class="form-group">
        <label>CDN Edge Cache Hit Ratio (Edge Offload)</label>
        <div style="display:flex; align-items:center; gap:10px;">
          <input type="range" class="speed-slider" id="cfg-cdn-hit-ratio" min="0.0" max="1.0" step="0.05" value="${ratio}" style="flex:1;">
          <span id="cfg-cdn-hit-val" style="font-size:13px; font-weight:600; min-width:35px;">${ratio}</span>
        </div>
      </div>
    `;
  }
  else if (node.type === 'k8s-cluster' || node.type === 'managed-k8s') {
    html += `
      <div class="form-group">
        <label>Replica Pods Count</label>
        <input type="number" class="form-control" id="cfg-k8s-pods" value="${node.config.pods || 3}" min="1" max="15">
      </div>
    `;
  }
  else if (node.type === 'sensor') {
    html += `
      <div class="form-group">
        <label>Sensor Telemetry Payload Key</label>
        <input type="text" class="form-control" id="cfg-sensor-type" value="${node.config.dataType || 'temperature'}">
      </div>
      <div class="form-group">
        <label>Stream Emission Frequency (ms)</label>
        <input type="number" class="form-control" id="cfg-sensor-freq" value="${node.config.dataInterval || 1000}" min="100" max="10000">
      </div>
    `;
  }
  else if (node.type === 'server' || node.type === 'cloudvm' || node.type === 'lambda') {
    html += `
      <div class="form-group">
        <label>Internal Processing Lag (ms)</label>
        <input type="number" class="form-control" id="cfg-srv-delay" value="${node.config.delay || 50}" min="0" max="2000">
      </div>
    `;
  }
  else if (node.type === 'loadbalancer4' || node.type === 'loadbalancer7' || node.type === 'cloud-l4-lb' || node.type === 'cloud-l7-lb') {
    html += `
      <div class="form-group">
        <label>Load Balancing Routing Policy</label>
        <select class="form-control" id="cfg-lb-algo">
          <option value="round-robin" ${node.config.algorithm === 'round-robin' ? 'selected' : ''}>Round Robin (Sequential)</option>
          <option value="random" ${node.config.algorithm === 'random' ? 'selected' : ''}>Random Uniform Routing</option>
        </select>
      </div>
    `;
  }
  else if (node.type === 'rabbitmq' || node.type === 'kafka' || node.type === 'managed-kafka') {
    html += `
      <div class="form-group">
        <label>Message Queues / Partitions Count</label>
        <input type="number" class="form-control" id="cfg-queues-count" value="${node.config.queuesCount || node.config.partitions || 3}" min="1" max="10">
      </div>
    `;
  }
  else if (node.type === 'san-storage') {
    html += `
      <div class="form-group">
        <label>RAID Array Configuration</label>
        <select class="form-control" id="cfg-san-raid">
          <option value="RAID 0" ${node.config.raidLevel === 'RAID 0' ? 'selected' : ''}>RAID 0 (Striping - Fast, No Redundancy)</option>
          <option value="RAID 1" ${node.config.raidLevel === 'RAID 1' ? 'selected' : ''}>RAID 1 (Mirroring - Redundant)</option>
          <option value="RAID 5" ${node.config.raidLevel === 'RAID 5' ? 'selected' : ''}>RAID 5 (Parity - Balanced)</option>
          <option value="RAID 10" ${node.config.raidLevel === 'RAID 10' ? 'selected' : ''}>RAID 10 (Mirror + Stripe - Performance & Redundancy)</option>
        </select>
      </div>
    `;
  }
  else if (node.type === 'ldap-auth') {
    html += `
      <div class="form-group">
        <label>LDAP Internal Domain</label>
        <input type="text" class="form-control" id="cfg-ldap-domain" value="${node.config.domain || 'corp.internal'}">
      </div>
    `;
  }
  
  // Custom Redirection / Proxy options for ALL devices
  html += `
      <div class="form-group" style="border-top: 1px solid rgba(255,255,255,0.06); padding-top: 12px; margin-top: 12px;">
        <label>Traffic Handling Action</label>
        <select class="form-control" id="cfg-route-policy">
          <option value="reply" ${node.config.routePolicy === 'reply' ? 'selected' : ''}>Reply Directly (Sender gets ACK)</option>
          <option value="forward" ${node.config.routePolicy === 'forward' ? 'selected' : ''}>Redirect Traffic (Proxy / Forward)</option>
        </select>
      </div>
      <div class="form-group" id="forward-target-group" style="display: ${node.config.routePolicy === 'forward' ? 'block' : 'none'}">
        <label>Proxy Target Node</label>
        <select class="form-control" id="cfg-forward-target">
          <option value="">-- Choose target device --</option>
          ${allNodes.filter(n => n.id !== node.id).map(n => `
            <option value="${n.id}" ${String(node.config.forwardTargetId) === String(n.id) ? 'selected' : ''}>${n.name} (${n.ip})</option>
          `).join('')}
        </select>
      </div>
  `;
  
  html += `
      <div class="form-group mt-12">
        <button class="action-btn primary" id="cfg-save-btn" style="width: 100%; justify-content: center;">Save Configurations</button>
      </div>
      
      <div class="form-group">
        <button class="action-btn" id="cfg-toggle-btn" style="width: 100%; justify-content: center; color: ${node.status === 'failed' ? 'var(--color-success)' : 'var(--color-error)'}">
          ${node.status === 'failed' ? 'Resume / Boot Device' : 'Interrupt / Fail Device'}
        </button>
      </div>
    </div>

    <!-- Tab connections -->
    <div class="tab-content" id="tab-connections">
      <div class="form-group">
        <label>Active Cable Connections (Wired)</label>
        <div class="network-connections-list" style="max-height: 250px; overflow-y: auto;">
  `;

  if (nodeConns.length === 0) {
    html += `<div style="font-size: 12px; color: var(--text-muted); padding: 8px 0; text-align: center;">No active cables connected to this device. Use the canvas Connect tool.</div>`;
  } else {
    nodeConns.forEach(c => {
      const otherId = c.from === node.id ? c.to : c.from;
      const otherNode = allNodes.find(n => n.id === otherId);
      if (!otherNode) return;
      
      html += `
        <div class="network-conn-item" style="display: flex; justify-content: space-between; align-items: center; padding: 10px; background: rgba(255,255,255,0.02); border: 1px solid var(--border-color); border-radius: 8px; margin-bottom: 8px;">
          <div style="display: flex; flex-direction: column; gap: 2px;">
            <span style="font-size: 12px; font-weight: 600;">${c.from === node.id ? 'Outbound To' : 'Inbound From'}</span>
            <span style="font-size: 11px; color: var(--text-muted);">${otherNode.name} (${otherNode.ip})</span>
          </div>
          <div style="display: flex; gap: 6px;">
            <button class="node-btn toggle-proto-btn" data-conn-id="${c.id}" style="color: ${c.protocol === 'tcp' ? 'var(--color-tcp)' : 'var(--color-udp)'}; min-width: 50px;" title="Toggle Connection Protocol">
              ${c.protocol.toUpperCase()}
            </button>
            <button class="node-btn flip-btn toggle-proto-btn" data-conn-id="${c.id}" style="color: var(--color-success);" title="Flip Cable Direction">
              Flip ⇄
            </button>
            <button class="node-btn cut-conn-btn" data-conn-id="${c.id}" style="color: var(--color-error);" title="Sever Connection Line">
              Cut
            </button>
          </div>
        </div>
      `;
    });
  }

  html += `
        </div>
      </div>
    </div>
  `;
  
  container.innerHTML = html;
  
  // Hook up dynamic conditional display of fields
  const routePolicySelect = document.getElementById('cfg-route-policy');
  const forwardTargetGroup = document.getElementById('forward-target-group');
  if (routePolicySelect && forwardTargetGroup) {
    routePolicySelect.addEventListener('change', (e) => {
      forwardTargetGroup.style.display = e.target.value === 'forward' ? 'block' : 'none';
    });
  }

  const connectionModeSelect = document.getElementById('cfg-connection-mode');
  const manualTriggerGroup = document.getElementById('manual-trigger-group');
  if (connectionModeSelect && manualTriggerGroup) {
    connectionModeSelect.addEventListener('change', (e) => {
      manualTriggerGroup.style.display = e.target.value === 'http' ? 'block' : 'none';
    });
  }
  
  // Register tab switching behavior
  const tabContainer = container.querySelector('.tab-container');
  tabContainer.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('.tab-btn');
    if (!tabBtn) return;
    
    // Deactivate all
    container.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    container.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    
    // Activate clicked
    tabBtn.classList.add('active');
    document.getElementById(tabBtn.dataset.tab).classList.add('active');
  });
  
  // Hook up logs clearing
  container.querySelector('.clear-logs-btn').addEventListener('click', () => {
    clearLogs(node.id);
  });
  
  // Hook up fail/resume toggle
  document.getElementById('cfg-toggle-btn').addEventListener('click', () => {
    onToggleStatusCallback(node.id);
    closeModal('modal-device-config');
  });

  // Hook up manual HTTP trigger button
  const manualReqBtn = document.getElementById('cfg-manual-req-btn');
  if (manualReqBtn) {
    manualReqBtn.addEventListener('click', () => {
      onManualRequestCallback(node.id);
    });
  }

  // Hook up CDN range slider listener
  const cdnSlider = document.getElementById('cfg-cdn-hit-ratio');
  const cdnSliderVal = document.getElementById('cfg-cdn-hit-val');
  if (cdnSlider && cdnSliderVal) {
    cdnSlider.addEventListener('input', (e) => {
      cdnSliderVal.innerText = e.target.value;
    });
  }

  // Hook up toggle protocol triggers
  container.querySelectorAll('.toggle-proto-btn:not(.flip-btn)').forEach(btn => {
    btn.addEventListener('click', () => {
      const connId = parseInt(btn.dataset.connId);
      onToggleConnectionProtocol(connId);
      // Re-render configuration tabs dynamically
      renderConfigTabs(node, allNodes, connections, onSaveCallback, onToggleStatusCallback, onManualRequestCallback, onToggleConnectionProtocol, onDeleteConnection, onFlipConnection);
    });
  });

  // Hook up flip connection direction triggers
  container.querySelectorAll('.toggle-proto-btn.flip-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const connId = parseInt(btn.dataset.connId);
      onFlipConnection(connId);
      // Re-render configuration tabs dynamically
      renderConfigTabs(node, allNodes, connections, onSaveCallback, onToggleStatusCallback, onManualRequestCallback, onToggleConnectionProtocol, onDeleteConnection, onFlipConnection);
    });
  });

  // Hook up cut connection triggers
  container.querySelectorAll('.cut-conn-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const connId = parseInt(btn.dataset.connId);
      onDeleteConnection(connId);
      // Re-render configuration tabs dynamically
      renderConfigTabs(node, allNodes, connections, onSaveCallback, onToggleStatusCallback, onManualRequestCallback, onToggleConnectionProtocol, onDeleteConnection, onFlipConnection);
    });
  });
  
  // Hook up settings saving
  document.getElementById('cfg-save-btn').addEventListener('click', () => {
    const updated = {
      name: document.getElementById('cfg-device-name').value,
      ip: document.getElementById('cfg-device-ip').value,
      config: { ...node.config }
    };
    
    // Extract routing policies
    const routePolicy = document.getElementById('cfg-route-policy');
    const forwardTarget = document.getElementById('cfg-forward-target');
    if (routePolicy) updated.config.routePolicy = routePolicy.value;
    if (forwardTarget) updated.config.forwardTargetId = forwardTarget.value ? parseInt(forwardTarget.value) : null;
    
    // Extract Edge configurations
    const connectionMode = document.getElementById('cfg-connection-mode');
    const edgeSpeed = document.getElementById('cfg-edge-speed');
    if (connectionMode) updated.config.connectionMode = connectionMode.value;
    if (edgeSpeed) updated.config.edgeSpeed = parseInt(edgeSpeed.value) || 1500;

    // Custom values extract
    const dbEngine = document.getElementById('cfg-db-engine');
    const dbDisk = document.getElementById('cfg-db-disk');
    if (dbEngine) updated.config.dbType = dbEngine.value;
    if (dbDisk) updated.config.diskType = dbDisk.value;
    
    const sensorType = document.getElementById('cfg-sensor-type');
    const sensorFreq = document.getElementById('cfg-sensor-freq');
    if (sensorType) updated.config.dataType = sensorType.value;
    if (sensorFreq) updated.config.dataInterval = parseInt(sensorFreq.value) || 1000;
    
    const srvDelay = document.getElementById('cfg-srv-delay');
    if (srvDelay) updated.config.delay = parseInt(srvDelay.value) || 50;
    
    const lbAlgo = document.getElementById('cfg-lb-algo');
    if (lbAlgo) updated.config.algorithm = lbAlgo.value;

    const cdnHitRatioInput = document.getElementById('cfg-cdn-hit-ratio');
    if (cdnHitRatioInput) updated.config.cacheHitRatio = parseFloat(cdnHitRatioInput.value);

    const k8sPodsInput = document.getElementById('cfg-k8s-pods');
    if (k8sPodsInput) updated.config.pods = parseInt(k8sPodsInput.value) || 3;

    const queuesCountInput = document.getElementById('cfg-queues-count');
    if (queuesCountInput) {
      if (node.config.partitions !== undefined) updated.config.partitions = parseInt(queuesCountInput.value) || 3;
      else updated.config.queuesCount = parseInt(queuesCountInput.value) || 3;
    }

    const sanRaidSelect = document.getElementById('cfg-san-raid');
    if (sanRaidSelect) updated.config.raidLevel = sanRaidSelect.value;

    const ldapDomainInput = document.getElementById('cfg-ldap-domain');
    if (ldapDomainInput) updated.config.domain = ldapDomainInput.value;
    
    onSaveCallback(node.id, updated);
    closeModal('modal-device-config');
  });
}

// Render existing logs from storage to modal
function renderLogs(nodeId) {
  const consoleScreen = document.getElementById('console-screen');
  if (!consoleScreen) return;
  
  consoleScreen.innerHTML = '';
  const nodeLogs = getLogs(nodeId);
  
  nodeLogs.forEach(log => {
    const line = document.createElement('div');
    line.className = `console-line ${log.type}`;
    line.textContent = `[${log.time}] ${log.text}`;
    consoleScreen.appendChild(line);
  });
  
  consoleScreen.scrollTop = consoleScreen.scrollHeight;
}

// Open protocol configuration popup when drawing links
export function openWiringProtocolModal(fromNode, toNode, onProtocolSelected) {
  const modal = document.getElementById('modal-protocol-select');
  const details = document.getElementById('wiring-nodes-details');
  
  details.innerText = `Connect ${fromNode.name} (${fromNode.ip}) → ${toNode.name} (${toNode.ip})`;
  
  // Set up selections
  const tcpBtn = modal.querySelector('.tcp-opt');
  const udpBtn = modal.querySelector('.udp-opt');
  
  const handleSelect = (protocol) => {
    onProtocolSelected(protocol);
    closeModal('modal-protocol-select');
    // Clear event listeners
    tcpBtn.onclick = null;
    udpBtn.onclick = null;
  };
  
  tcpBtn.onclick = () => handleSelect('tcp');
  udpBtn.onclick = () => handleSelect('udp');
  
  openModal('modal-protocol-select');
}

// Open cloud dashboard and bootstrap updating graphs
export function openCloudDashboardModal(nodes) {
  openModal('modal-cloud-dashboard');
  
  // Start chart ticker loop
  updateCloudCharts(nodes);
  chartsInterval = setInterval(() => {
    updateCloudCharts(nodes);
  }, 1000);
}

// Real-time custom SVG Sparkline charting
function updateCloudCharts(nodes) {
  // Check telemetry values
  const telemetry = globalTelemetry;
  
  // Display general values
  document.getElementById('m-sent').innerText = telemetry.totalPacketsSent;
  document.getElementById('m-recv').innerText = telemetry.totalPacketsReceived;
  document.getElementById('m-failed').innerText = telemetry.totalPacketsFailed;
  
  const avgLat = telemetry.totalLatencyCount > 0 
    ? Math.round(telemetry.totalLatencySum / telemetry.totalLatencyCount)
    : 0;
  document.getElementById('m-latency').innerText = `${avgLat} ms`;
  
  // Draw CPU Sparkline Chart
  drawSparkline('sparkline-cpu-path', 'sparkline-cpu-fill', telemetry.cloudCpuHistory);
  drawSparkline('sparkline-ram-path', 'sparkline-ram-fill', telemetry.cloudMemoryHistory);
  
  // Render Compute workload breakdowns
  const breakDownList = document.getElementById('cloud-compute-breakdown');
  if (breakDownList) {
    let cloudNodes = nodes.filter(n => n.category === CATEGORY.CLOUD);
    let html = '';
    
    cloudNodes.forEach(node => {
      const stats = getNodeTelemetry(node.id);
      html += `
        <div class="metric-bar-group">
          <div class="metric-bar-row">
            <span>${node.name} (${node.ip})</span>
            <span>CPU: ${Math.round(stats.cpu)}% | Hits: ${stats.hits}</span>
          </div>
          <div class="bar-wrapper">
            <div class="bar-fill" style="width: ${stats.cpu}%"></div>
          </div>
        </div>
      `;
    });
    
    if (cloudNodes.length === 0) {
      html = '<div style="font-size: 12px; color: var(--text-muted)">No cloud devices deployed.</div>';
    }
    
    breakDownList.innerHTML = html;
  }
}

// Helper to compile SVG path coordinates for histories
function drawSparkline(pathId, fillId, history) {
  const path = document.getElementById(pathId);
  const fill = document.getElementById(fillId);
  if (!path || !fill) return;
  
  const width = 250;
  const height = 80;
  const length = history.length;
  
  if (length === 0) return;
  
  const stepX = width / (length - 1);
  let pathStr = '';
  
  history.forEach((val, idx) => {
    // Map values of 0-100 to svg height pixels (70 height maximum with 5px bounds padding)
    const x = idx * stepX;
    const y = height - 5 - (val / 100) * 70;
    
    if (idx === 0) {
      pathStr += `M ${x} ${y}`;
    } else {
      pathStr += ` L ${x} ${y}`;
    }
  });
  
  path.setAttribute('d', pathStr);
  
  // Complete the polygon paths for bottom gradients fill
  const fillStr = `${pathStr} L ${width} ${height} L 0 ${height} Z`;
  fill.setAttribute('d', fillStr);
}
