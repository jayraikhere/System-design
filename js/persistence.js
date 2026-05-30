/* Persistence Save & Import Handler */

export function exportWorkflow(nodes, connections) {
  const dataStr = JSON.stringify({
    version: '1.0',
    timestamp: Date.now(),
    nodes: nodes.map(n => ({
      id: n.id,
      type: n.type,
      name: n.name,
      category: n.category,
      ip: n.ip,
      x: n.x,
      y: n.y,
      status: n.status,
      config: n.config
    })),
    connections: connections
  }, null, 2);
  
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `system_design_workflow_${new Date().toISOString().slice(0,10)}.json`;
  document.body.appendChild(link);
  link.click();
  
  // Cleanup
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function importWorkflow(file, onLoadedCallback) {
  const reader = new FileReader();
  reader.onload = function(event) {
    try {
      const data = JSON.parse(event.target.result);
      
      // Simple validation
      if (!data.nodes || !data.connections) {
        alert('Invalid workflow file format.');
        return;
      }
      
      onLoadedCallback(data.nodes, data.connections);
    } catch (e) {
      alert('Failed to parse JSON file: ' + e.message);
    }
  };
  reader.readAsText(file);
}

// Auto-save active design configuration directly to localStorage
export function saveToLocalStorage(nodes, connections) {
  try {
    const data = JSON.stringify({
      nodes: nodes.map(n => ({
        id: n.id,
        type: n.type,
        name: n.name,
        category: n.category,
        ip: n.ip,
        x: n.x,
        y: n.y,
        status: n.status,
        config: n.config
      })),
      connections: connections
    });
    localStorage.setItem('system_design_sandbox_state', data);
  } catch (e) {
    console.error('Failed to auto-save to localStorage:', e);
  }
}

// Load active design configuration from localStorage
export function loadFromLocalStorage() {
  try {
    const dataStr = localStorage.getItem('system_design_sandbox_state');
    if (!dataStr) return null;
    return JSON.parse(dataStr);
  } catch (e) {
    console.error('Failed to load from localStorage:', e);
    return null;
  }
}
