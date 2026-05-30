import { allocateIP } from './components.js';
import { initCanvas, renderNode, drawConnections, removeNodeElement, startWiring, cancelWiring, getActiveWiringNodeId } from './canvas.js';
import { 
  initSimulator, startSimulation, stopSimulation, pauseSimulation, 
  setSimulationSpeed, refreshSensors, addLog, getLogs, clearLogs,
  sendManualRequest
} from './simulator.js';
import { 
  populateSidebar, initModals, openDeviceModal, 
  openWiringProtocolModal, openCloudDashboardModal, closeModal 
} from './ui.js';
import { exportWorkflow, importWorkflow, saveToLocalStorage, loadFromLocalStorage } from './persistence.js';
import { exportToPng } from './exporter.js';

// Application State
let nodes = [];
let connections = [];
let connectionIdCounter = 0;
let nodeIdCounter = 0;

function saveState() {
  saveToLocalStorage(nodes, connections);
}

// Initialize app on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  initModals();
  populateSidebar('sidebar-content');
  initCanvas('canvas-container', 'connection-svg');
  initSimulator();
  
  // Register Canvas Drag & Drop handlers
  setupCanvasDropZone();
  
  // Register Global Control Buttons
  setupGlobalControls();
  
  // Register Save/Load
  setupPersistenceControls();

  // Register Sidebar Search handler
  setupSidebarSearch();

  // Register Zoom Controls handler
  setupZoomControls();

  // Restore workspace from local storage if saved state is present
  autoLoadSavedState();
});

// Configure HTML5 canvas dropping logic
function setupCanvasDropZone() {
  const canvas = document.getElementById('canvas-container');
  
  canvas.addEventListener('dragover', (e) => {
    e.preventDefault();
  });
  
  canvas.addEventListener('drop', (e) => {
    e.preventDefault();
    const type = e.dataTransfer.getData('text/plain');
    if (!type) return;
    
    // Find client drag positions relative to canvas container
    const rect = canvas.getBoundingClientRect();
    const scrollX = canvas.scrollLeft;
    const scrollY = canvas.scrollTop;
    
    // Get current zoom level
    const zoom = parseFloat(document.documentElement.style.getPropertyValue('--zoom-level')) || 1.0;
    
    // Adapt drop positions to zoom factor
    const x = (e.clientX - rect.left + scrollX) / zoom - 85; // centered relative to card width
    const y = (e.clientY - rect.top + scrollY) / zoom - 35;  // centered relative to card height
    
    createNode(type, x, y);
  });
}

// Bind input listener to search field for filtering services catalog
function setupSidebarSearch() {
  const searchInput = document.getElementById('sidebar-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      populateSidebar('sidebar-content', e.target.value);
    });
  }
}

// Add components into system design state
function createNode(type, x, y) {
  const catalog = import('./components.js').then(module => {
    const blueprint = module.COMPONENT_CATALOG.find(b => b.type === type);
    if (!blueprint) return;
    
    nodeIdCounter++;
    const id = nodeIdCounter;
    
    const node = {
      id: id,
      type: blueprint.type,
      name: `${blueprint.name} ${id}`,
      category: blueprint.category,
      ip: allocateIP(blueprint.category),
      x: x,
      y: y,
      status: 'active',
      config: JSON.parse(JSON.stringify(blueprint.defaultConfig)) // clone config
    };
    
    nodes.push(node);
    
    // Render visual DOM representation
    renderNode(node, handleNodeEvents);
    
    addLog(node.id, `Booted device: ${node.name} with static IP address ${node.ip}.`, 'system');
    saveState();
  });
}

// Global visual status update
function updateUiTelemetry() {
  // Can be used to sync run state or status counts in headers if needed
}

// Handle action callbacks triggered by node elements
function handleNodeEvents(action, data) {
  if (action === 'drag') {
    // Redraw connections immediately while dragging
    drawConnections(nodes, connections);
    
    // Show/Hide and Highlight trash drop zone during drags
    showTrashZone(true);
    checkTrashOverlap(data);
  }
  else if (action === 'drag-start') {
    showTrashZone(true);
  }
  else if (action === 'drag-end') {
    showTrashZone(false);
    
    // Check if dropped inside trash zone boundaries
    const isTrash = checkTrashOverlap(data, true);
    if (isTrash) {
      deleteNode(data.id);
    } else {
      saveState();
    }
  }
  else if (action === 'select') {
    // Handle selections
  }
  else if (action === 'connect') {
    const activeId = getActiveWiringNodeId();
    if (activeId) {
      if (activeId === data) {
        cancelWiring();
      } else {
        // Complete connection
        promptWiringProtocol(activeId, data);
      }
    } else {
      startWiring(data);
    }
  }
  else if (action === 'wiring-complete') {
    promptWiringProtocol(data.from, data.to);
  }
  else if (action === 'logs') {
    const node = nodes.find(n => n.id === data);
    if (node) {
      openDeviceModal(node, nodes, connections, saveDeviceConfig, toggleDeviceStatus, triggerManualEdgeRequest, toggleConnectionProtocol, cutConnection, flipConnection);
    }
  }
  else if (action === 'toggle-status') {
    toggleDeviceStatus(data);
  }
  else if (action === 'delete') {
    deleteNode(data);
  }
  else if (action === 'rename') {
    const node = nodes.find(n => n.id === data.id);
    if (node) {
      node.name = data.name;
      renderNode(node, handleNodeEvents);
      addLog(node.id, `SYSTEM: Device renamed to ${node.name}`, 'system');
      saveState();
    }
  }
  else if (action === 'flip-connection') {
    flipConnection(data);
  }
}

function triggerManualEdgeRequest(nodeId) {
  sendManualRequest(nodeId, nodes, connections);
}

// Flip wire connection direction
function flipConnection(connId) {
  const conn = connections.find(c => c.id === connId);
  if (conn) {
    const oldFrom = conn.from;
    conn.from = conn.to;
    conn.to = oldFrom;
    drawConnections(nodes, connections);
    
    // Log flip
    const fromNode = nodes.find(n => n.id === conn.from);
    const toNode = nodes.find(n => n.id === conn.to);
    if (fromNode && toNode) {
      addLog(conn.from, `WIRE FLIPPED: Wire direction swapped. Now sending outbound traffic to ${toNode.name}`, 'system');
      addLog(conn.to, `WIRE FLIPPED: Wire direction swapped. Now receiving inbound traffic from ${fromNode.name}`, 'system');
    }
    
    // Restart sensory emitters if flow altered
    refreshSensors(nodes, connections);
    saveState();
  }
}

// Toggle protocol for wire connections
function toggleConnectionProtocol(connId) {
  const conn = connections.find(c => c.id === connId);
  if (conn) {
    conn.protocol = conn.protocol === 'tcp' ? 'udp' : 'tcp';
    drawConnections(nodes, connections);
    
    // Log protocol change
    const fromNode = nodes.find(n => n.id === conn.from);
    const toNode = nodes.find(n => n.id === conn.to);
    if (fromNode && toNode) {
      addLog(conn.from, `CONNECTION UPDATE: Changed protocol with ${toNode.name} to ${conn.protocol.toUpperCase()}`, 'system');
      addLog(conn.to, `CONNECTION UPDATE: Changed protocol with ${fromNode.name} to ${conn.protocol.toUpperCase()}`, 'system');
    }
    saveState();
  }
}

// Cut a connection cable
function cutConnection(connId) {
  const index = connections.findIndex(c => c.id === connId);
  if (index !== -1) {
    const conn = connections[index];
    connections.splice(index, 1);
    drawConnections(nodes, connections);
    
    // Log severance
    const fromNode = nodes.find(n => n.id === conn.from);
    const toNode = nodes.find(n => n.id === conn.to);
    if (fromNode && toNode) {
      addLog(conn.from, `WIRE CUT: Network link to ${toNode.name} severed.`, 'warn');
      addLog(conn.to, `WIRE CUT: Network link to ${fromNode.name} severed.`, 'warn');
    }
    
    // Refresh continuous sensors/sockets
    refreshSensors(nodes, connections);
    saveState();
  }
}

// Prompt TCP vs UDP before making connections
function promptWiringProtocol(fromId, toId) {
  const fromNode = nodes.find(n => n.id === fromId);
  const toNode = nodes.find(n => n.id === toId);
  
  if (!fromNode || !toNode) {
    cancelWiring();
    return;
  }
  
  // Check if connection already exists
  const exists = connections.find(c => (c.from === fromId && c.to === toId) || (c.from === toId && c.to === fromId));
  if (exists) {
    alert('These devices are already connected.');
    cancelWiring();
    return;
  }
  
  openWiringProtocolModal(fromNode, toNode, (protocol) => {
    createConnection(fromId, toId, protocol);
    cancelWiring();
  });
}

function createConnection(fromId, toId, protocol) {
  connectionIdCounter++;
  const conn = {
    id: connectionIdCounter,
    from: fromId,
    to: toId,
    protocol: protocol
  };
  
  connections.push(conn);
  drawConnections(nodes, connections);
  
  const fromNode = nodes.find(n => n.id === fromId);
  const toNode = nodes.find(n => n.id === toId);
  
  addLog(fromId, `WIRED network connection established to device ${toNode.name} (${toNode.ip}) using ${protocol.toUpperCase()}`, 'system');
  addLog(toId, `WIRED network connection established from device ${fromNode.name} (${fromNode.ip}) using ${protocol.toUpperCase()}`, 'system');
  
  // Dynamic sensors refresh if speed altered
  refreshSensors(nodes, connections);
  saveState();
}

// Device failed/active toggle switch
function toggleDeviceStatus(nodeId) {
  const node = nodes.find(n => n.id === nodeId);
  if (!node) return;
  
  node.status = node.status === 'active' ? 'failed' : 'active';
  
  // Re-render visual card borders
  renderNode(node, handleNodeEvents);
  
  // Re-draw wires (wires connecting failed devices turn faded red)
  drawConnections(nodes, connections);
  
  if (node.status === 'failed') {
    addLog(node.id, `CRITICAL: Device failed / manually shut down. All traffic dropped.`, 'drop');
  } else {
    addLog(node.id, `SYSTEM: Device successfully resumed / online. Listening to packets.`, 'system');
  }
  
  // Restart sensor emitters if sensor state updated
  refreshSensors(nodes, connections);
  saveState();
}

// Update settings saved inside config forms
function saveDeviceConfig(nodeId, updatedData) {
  const node = nodes.find(n => n.id === nodeId);
  if (!node) return;
  
  node.name = updatedData.name;
  
  // Check if IP is unique
  const duplicateIp = nodes.find(n => n.id !== nodeId && n.ip === updatedData.ip);
  if (duplicateIp) {
    alert(`Static IP address conflict: ${updatedData.ip} is already assigned.`);
  } else {
    node.ip = updatedData.ip;
  }
  
  node.config = updatedData.config;
  
  // Redraw labels/IP on canvas card
  renderNode(node, handleNodeEvents);
  drawConnections(nodes, connections);
  
  addLog(node.id, `SYSTEM: Configurations updated successfully.`, 'system');
  
  // Force reset sensory stream delays if customized
  refreshSensors(nodes, connections);
  saveState();
}

// Destroy node card and links
function deleteNode(nodeId) {
  const nodeIndex = nodes.findIndex(n => n.id === nodeId);
  if (nodeIndex === -1) return;
  
  const node = nodes[nodeIndex];
  
  // Prune any wires connected to the node
  connections = connections.filter(conn => {
    const isConn = conn.from === nodeId || conn.to === nodeId;
    if (isConn) {
      // Log disconnection on peer nodes
      const peerId = conn.from === nodeId ? conn.to : conn.from;
      const peer = nodes.find(n => n.id === peerId);
      if (peer) {
        addLog(peer.id, `WIRE DISCONNECTED: Wire link to ${node.name} severed.`, 'warn');
      }
    }
    return !isConn;
  });
  
  nodes.splice(nodeIndex, 1);
  
  // Erase element from HTML
  removeNodeElement(nodeId);
  
  // Redraw remaining wires
  drawConnections(nodes, connections);
  
  // Refresh sensors
  refreshSensors(nodes, connections);
  saveState();
}

// Display Trash Zone UI
function showTrashZone(visible) {
  const zone = document.getElementById('trash-zone');
  if (zone) {
    if (visible) zone.classList.add('active');
    else zone.classList.remove('active');
  }
}

// Check if dragged node overlaps garbage collector
function checkTrashOverlap(node, isDrop = false) {
  const trash = document.getElementById('trash-zone');
  const nodeEl = document.getElementById(`node-${node.id}`);
  if (!trash || !nodeEl) return false;
  
  const tRect = trash.getBoundingClientRect();
  const nRect = nodeEl.getBoundingClientRect();
  
  // Check bounding boxes overlap
  const overlap = !(
    nRect.right < tRect.left ||
    nRect.left > tRect.right ||
    nRect.bottom < tRect.top ||
    nRect.top > tRect.bottom
  );
  
  if (overlap) {
    trash.classList.add('hover');
  } else {
    trash.classList.remove('hover');
  }
  
  return overlap;
}

// Setup play, pause, stop and speed slider interactions
function setupGlobalControls() {
  const btnPlay = document.getElementById('sim-play');
  const btnPause = document.getElementById('sim-pause');
  const btnStop = document.getElementById('sim-stop');
  const speedSlider = document.getElementById('speed-slider');
  const speedVal = document.getElementById('speed-value');
  const btnCloud = document.getElementById('btn-cloud-dashboard');
  
  btnPlay.addEventListener('click', () => {
    btnPlay.classList.add('active');
    btnPause.classList.remove('active');
    btnStop.classList.remove('active');
    
    startSimulation(nodes, connections, updateUiTelemetry);
  });
  
  btnPause.addEventListener('click', () => {
    btnPlay.classList.remove('active');
    btnPause.classList.add('active');
    
    pauseSimulation();
  });
  
  btnStop.addEventListener('click', () => {
    btnPlay.classList.remove('active');
    btnPause.classList.remove('active');
    btnStop.classList.add('active');
    
    // Fades active play buttons
    setTimeout(() => btnStop.classList.remove('active'), 300);
    
    stopSimulation();
  });
  
  speedSlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    speedVal.innerText = `${val.toFixed(1)}x`;
    setSimulationSpeed(val);
    
    // Refresh sensors speeds
    refreshSensors(nodes, connections);
  });
  
  btnCloud.addEventListener('click', () => {
    openCloudDashboardModal(nodes);
  });
}

// Setup serialization controls (Export/Import)
function setupPersistenceControls() {
  const btnExport = document.getElementById('btn-export');
  const btnImport = document.getElementById('btn-import');
  const fileInput = document.getElementById('file-import');
  const btnExportPng = document.getElementById('btn-export-png');
  
  btnExport.addEventListener('click', () => {
    if (nodes.length === 0) {
      alert('Your system canvas is empty.');
      return;
    }
    exportWorkflow(nodes, connections);
  });

  if (btnExportPng) {
    btnExportPng.addEventListener('click', () => {
      exportToPng(nodes, connections);
    });
  }
  
  btnImport.addEventListener('click', () => {
    fileInput.click();
  });
  
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      importWorkflow(file, restoreWorkflowState);
    }
    fileInput.value = ''; // Clear for future uploads
  });
}

// Restore canvas components from file
function restoreWorkflowState(loadedNodes, loadedConnections) {
  // Terminate current simulation runs
  stopSimulation();
  
  // Clear HTML nodes
  nodes.forEach(n => removeNodeElement(n.id));
  
  // Re-initialize state
  nodes = [];
  connections = [];
  
  // Assign arrays and recalculate counters
  let maxNodeId = 0;
  let maxConnId = 0;
  
  loadedNodes.forEach(node => {
    nodes.push(node);
    renderNode(node, handleNodeEvents);
    
    // Restore logs space
    clearLogs(node.id);
    addLog(node.id, `RESTORED: Loaded from workflow file configuration.`, 'system');
    
    if (node.id > maxNodeId) maxNodeId = node.id;
  });
  
  loadedConnections.forEach(conn => {
    connections.push(conn);
    if (conn.id > maxConnId) maxConnId = conn.id;
  });
  
  nodeIdCounter = maxNodeId;
  connectionIdCounter = maxConnId;
  
  // Redraw SVG wires
  drawConnections(nodes, connections);
  saveState();
}

// Global zoom variables
let currentZoom = 1.0;
const ZOOM_STEP = 0.1;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.0;

function setupZoomControls() {
  const btnIn = document.getElementById('zoom-in');
  const btnOut = document.getElementById('zoom-out');
  const btnReset = document.getElementById('zoom-reset');
  const zoomVal = document.getElementById('zoom-value');
  const canvas = document.getElementById('canvas-container');
  
  const setZoom = (level) => {
    currentZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, level));
    document.documentElement.style.setProperty('--zoom-level', currentZoom);
    if (zoomVal) {
      zoomVal.innerText = `${Math.round(currentZoom * 100)}%`;
    }
  };

  // Set initial value in CSS
  document.documentElement.style.setProperty('--zoom-level', '1.0');

  if (btnIn) {
    btnIn.addEventListener('click', () => {
      setZoom(currentZoom + ZOOM_STEP);
    });
  }

  if (btnOut) {
    btnOut.addEventListener('click', () => {
      setZoom(currentZoom - ZOOM_STEP);
    });
  }

  if (btnReset) {
    btnReset.addEventListener('click', () => {
      setZoom(1.0);
    });
  }

  // Ctrl + Mouse Wheel Pinch to Zoom
  if (canvas) {
    canvas.addEventListener('wheel', (e) => {
      if (e.ctrlKey) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
        setZoom(currentZoom + delta);
      }
    }, { passive: false });
  }
}

// Auto-load state from local storage on bootstrap
function autoLoadSavedState() {
  try {
    const saved = loadFromLocalStorage();
    if (saved && saved.nodes && saved.nodes.length > 0) {
      restoreWorkflowState(saved.nodes, saved.connections || []);
      console.log('Successfully restored workspace from localStorage auto-save.');
    }
  } catch (e) {
    console.warn('Outdated or incompatible localstorage sandbox state detected. Clearing cache to prevent freeze.', e);
    try {
      localStorage.removeItem('system_design_sandbox_state');
    } catch (clearErr) {
      console.error('Failed to clear localstorage:', clearErr);
    }
  }
}
