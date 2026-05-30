/* Canvas & Connections Operations Handler */

import { ICONS } from './components.js';

let activeWiringNodeId = null;
let rubberBandLine = null;
let canvasContainer = null;
let connectionSvg = null;
let canvasZoomWrapper = null;

export function initCanvas(containerId, svgId) {
  canvasContainer = document.getElementById(containerId);
  connectionSvg = document.getElementById(svgId);
  canvasZoomWrapper = document.getElementById('canvas-zoom-wrapper') || canvasContainer;
  
  // Create rubber band line for wire drawing
  rubberBandLine = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  rubberBandLine.setAttribute('class', 'connection-path tcp');
  rubberBandLine.setAttribute('stroke', '#00f0ff');
  rubberBandLine.setAttribute('stroke-width', '2');
  rubberBandLine.setAttribute('stroke-dasharray', '5,5');
  rubberBandLine.style.display = 'none';
  connectionSvg.appendChild(rubberBandLine);
  
  // Track mouse moves for rubber band line drawing
  canvasContainer.addEventListener('mousemove', (e) => {
    if (activeWiringNodeId) {
      const rect = canvasContainer.getBoundingClientRect();
      const scrollX = canvasContainer.scrollLeft;
      const scrollY = canvasContainer.scrollTop;
      
      const zoom = parseFloat(document.documentElement.style.getPropertyValue('--zoom-level')) || 1.0;
      
      const mouseX = (e.clientX - rect.left + scrollX) / zoom;
      const mouseY = (e.clientY - rect.top + scrollY) / zoom;
      
      updateRubberBand(mouseX, mouseY);
    }
  });

  // Cancel wiring on Escape
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeWiringNodeId) {
      cancelWiring();
    }
  });
}

// Calculate center point of a node element
export function getNodeCenter(nodeId) {
  const nodeEl = document.getElementById(`node-${nodeId}`);
  if (!nodeEl) return { x: 0, y: 0 };
  
  const width = nodeEl.offsetWidth || 170;
  const height = nodeEl.offsetHeight || 110;
  
  const x = parseFloat(nodeEl.style.left);
  const y = parseFloat(nodeEl.style.top);
  
  return {
    x: x + width / 2,
    y: y + height / 2
  };
}

// Redraw all connections in the system
export function drawConnections(nodes, connections) {
  // Clear existing paths except the rubber band
  const paths = connectionSvg.querySelectorAll('path:not(:first-child)');
  paths.forEach(p => p.remove());
  
  connections.forEach(conn => {
    const fromCenter = getNodeCenter(conn.from);
    const toCenter = getNodeCenter(conn.to);
    
    // Check if either node is failed
    const fromNode = nodes.find(n => n.id === conn.from);
    const toNode = nodes.find(n => n.id === conn.to);
    const isFailed = (fromNode && fromNode.status === 'failed') || (toNode && toNode.status === 'failed');
    
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('id', `wire-${conn.id}`);
    
    // Choose connection type style
    let pathClass = `connection-path ${conn.protocol}`;
    if (isFailed) {
      pathClass += ' failed';
    }
    path.setAttribute('class', pathClass);
    
    // Enable hover and clicks directly on thin paths
    path.setAttribute('pointer-events', 'visibleStroke');
    path.style.cursor = 'pointer';
    
    // Add a helper hover tooltip
    const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
    title.textContent = `Click to Flip Direction (Flow: ${fromNode.name} → ${toNode.name})`;
    path.appendChild(title);
    
    // Register flip click trigger
    path.addEventListener('click', (e) => {
      e.stopPropagation();
      onEventCallback('flip-connection', conn.id);
    });
    
    // Draw smooth S-curve / Circuit Bezier curve
    const dx = toCenter.x - fromCenter.x;
    const dy = toCenter.y - fromCenter.y;
    const controlOffset = Math.max(Math.abs(dx) * 0.5, 50);
    
    const d = `M ${fromCenter.x} ${fromCenter.y} ` +
              `C ${fromCenter.x + controlOffset} ${fromCenter.y}, ` +
              `${toCenter.x - controlOffset} ${toCenter.y}, ` +
              `${toCenter.x} ${toCenter.y}`;
              
    path.setAttribute('d', d);
    connectionSvg.appendChild(path);
  });
}

// Start visual connection wiring process
export function startWiring(nodeId) {
  activeWiringNodeId = nodeId;
  rubberBandLine.style.display = 'block';
  updateRubberBand(0, 0); // initial trigger
  
  // Highlight connection state
  document.querySelectorAll('.node-card').forEach(card => {
    const cardId = card.dataset.id;
    const btn = card.querySelector('.connect-btn');
    if (cardId === nodeId) {
      btn.classList.add('active');
      btn.innerHTML = 'Connecting...';
    } else {
      card.classList.add('wiring-target-mode');
    }
  });
}

// Cancel wiring operation
export function cancelWiring() {
  activeWiringNodeId = null;
  rubberBandLine.style.display = 'none';
  
  document.querySelectorAll('.node-card').forEach(card => {
    card.classList.remove('wiring-target-mode');
    const btn = card.querySelector('.connect-btn');
    if (btn) {
      btn.classList.remove('active');
      btn.innerHTML = 'Connect';
    }
  });
}

export function getActiveWiringNodeId() {
  return activeWiringNodeId;
}

// Update SVG coordinates of the wiring line
function updateRubberBand(mx, my) {
  if (!activeWiringNodeId) return;
  const start = getNodeCenter(activeWiringNodeId);
  
  const dx = mx - start.x;
  const controlOffset = Math.max(Math.abs(dx) * 0.5, 50);
  
  const d = `M ${start.x} ${start.y} C ${start.x + controlOffset} ${start.y}, ${mx - controlOffset} ${my}, ${mx} ${my}`;
  rubberBandLine.setAttribute('d', d);
}

// Render dynamic HTML nodes onto the canvas
export function renderNode(node, onEventCallback) {
  // Check if element exists
  let nodeEl = document.getElementById(`node-${node.id}`);
  if (!nodeEl) {
    nodeEl = document.createElement('div');
    nodeEl.id = `node-${node.id}`;
    nodeEl.dataset.id = node.id;
    canvasZoomWrapper.appendChild(nodeEl);
  }
  
  nodeEl.className = `node-card cat-${node.category} ${node.status === 'failed' ? 'failed-state' : ''}`;
  nodeEl.style.left = `${node.x}px`;
  nodeEl.style.top = `${node.y}px`;
  
  // Render internal node card markup
  nodeEl.innerHTML = `
    <div class="node-header">
      <div class="node-header-icon">${ICONS[node.type] || ICONS.server}</div>
      <div class="node-title-container">
        <div class="node-title" title="${node.name}">${node.name}</div>
        <div class="node-ip">${node.ip}</div>
      </div>
      <div class="node-status-dot"></div>
    </div>
    <div class="node-actions">
      <button class="node-btn logs-btn">Logs</button>
      <button class="node-btn connect-btn">Connect</button>
      <button class="node-btn fail-btn">${node.status === 'failed' ? 'Resume' : 'Fail'}</button>
      <button class="node-btn delete-btn">Remove</button>
    </div>
  `;
  
  nodeEl.querySelector('.logs-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    onEventCallback('logs', node.id);
  });
  
  nodeEl.querySelector('.connect-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    onEventCallback('connect', node.id);
  });
  
  nodeEl.querySelector('.fail-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    onEventCallback('toggle-status', node.id);
  });

  nodeEl.querySelector('.delete-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    onEventCallback('delete', node.id);
  });

  // Inline Double-Click Rename
  const titleEl = nodeEl.querySelector('.node-title');
  titleEl.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    
    const input = document.createElement('input');
    input.type = 'text';
    input.value = node.name;
    input.style.width = '100%';
    input.style.background = 'rgba(0, 0, 0, 0.6)';
    input.style.border = '1px solid var(--color-edge)';
    input.style.color = '#fff';
    input.style.fontFamily = 'inherit';
    input.style.fontSize = '12px';
    input.style.padding = '2px 4px';
    input.style.borderRadius = '4px';
    input.style.outline = 'none';
    
    titleEl.parentNode.replaceChild(input, titleEl);
    input.focus();
    input.select();
    
    let isSaved = false;
    const saveRename = () => {
      if (isSaved) return;
      isSaved = true;
      const newName = input.value.trim() || node.name;
      onEventCallback('rename', { id: node.id, name: newName });
    };
    
    input.addEventListener('keydown', (evt) => {
      if (evt.key === 'Enter') {
        saveRename();
      } else if (evt.key === 'Escape') {
        isSaved = true;
        onEventCallback('rename', { id: node.id, name: node.name });
      }
    });
    
    input.addEventListener('blur', () => {
      saveRename();
    });
  });
  
  nodeEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (activeWiringNodeId) {
      if (activeWiringNodeId !== node.id) {
        onEventCallback('wiring-complete', { from: activeWiringNodeId, to: node.id });
      } else {
        cancelWiring();
      }
    } else {
      onEventCallback('select', node.id);
    }
  });
  
  // Make Node Draggable
  setupDraggable(nodeEl, node, onEventCallback);
}

// Clear single node from DOM
export function removeNodeElement(nodeId) {
  const el = document.getElementById(`node-${nodeId}`);
  if (el) el.remove();
}

// Drag functionality helper
function setupDraggable(element, node, onEventCallback) {
  let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
  
  element.onmousedown = dragMouseDown;
  element.ontouchstart = dragTouchStart;
  
  function dragMouseDown(e) {
    // If clicking a button, don't trigger drag
    if (e.target.closest('button')) return;
    
    e.preventDefault();
    // Get mouse cursor position at startup
    pos3 = e.clientX;
    pos4 = e.clientY;
    
    document.onmouseup = closeDragElement;
    document.onmousemove = elementDrag;
    
    onEventCallback('drag-start', node.id);
  }
  
  function dragTouchStart(e) {
    if (e.target.closest('button')) return;
    
    const touch = e.touches[0];
    pos3 = touch.clientX;
    pos4 = touch.clientY;
    
    document.ontouchend = closeDragElement;
    document.ontouchmove = elementTouchDrag;
    
    onEventCallback('drag-start', node.id);
  }
  
  function elementDrag(e) {
    e.preventDefault();
    // Calculate new cursor position
    pos1 = pos3 - e.clientX;
    pos2 = pos4 - e.clientY;
    pos3 = e.clientX;
    pos4 = e.clientY;
    
    moveNode(pos1, pos2);
  }
  
  function elementTouchDrag(e) {
    const touch = e.touches[0];
    pos1 = pos3 - touch.clientX;
    pos2 = pos4 - touch.clientY;
    pos3 = touch.clientX;
    pos4 = touch.clientY;
    
    moveNode(pos1, pos2);
  }
  
  function moveNode(pos1, pos2) {
    // Get current zoom level
    const zoom = parseFloat(document.documentElement.style.getPropertyValue('--zoom-level')) || 1.0;
    
    // Set element's new position (divide client delta by zoom to avoid slippage)
    let newX = element.offsetLeft - (pos1 / zoom);
    let newY = element.offsetTop - (pos2 / zoom);
    
    // Bounds check
    newX = Math.max(10, Math.min(2800, newX));
    newY = Math.max(10, Math.min(2800, newY));
    
    element.style.left = `${newX}px`;
    element.style.top = `${newY}px`;
    
    node.x = newX;
    node.y = newY;
    
    // Fire callback to trigger connection redrawing
    onEventCallback('drag', node);
  }
  
  function closeDragElement() {
    // Stop moving when mouse button is released
    document.onmouseup = null;
    document.onmousemove = null;
    document.ontouchend = null;
    document.ontouchmove = null;
    
    onEventCallback('drag-end', node);
  }
}
