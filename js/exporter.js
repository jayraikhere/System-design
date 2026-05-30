/* Client-side PNG Exporter for System Design Simulator */

export function exportToPng(nodes, connections) {
  if (!nodes || nodes.length === 0) {
    alert("Your canvas is empty. Drag and drop some components first!");
    return;
  }

  // 1. Determine bounding box of all nodes
  const nodeWidth = 170;
  const nodeHeight = 110;
  
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  nodes.forEach(node => {
    if (node.x < minX) minX = node.x;
    if (node.y < minY) minY = node.y;
    if (node.x + nodeWidth > maxX) maxX = node.x + nodeWidth;
    if (node.y + nodeHeight > maxY) maxY = node.y + nodeHeight;
  });

  // Add 100px padding around boundaries
  const padding = 100;
  const canvasWidth = maxX - minX + (padding * 2);
  const canvasHeight = maxY - minY + (padding * 2);

  // Offset converter
  const getCanvasCoords = (x, y) => ({
    x: x - minX + padding,
    y: y - minY + padding
  });

  // 2. Create offscreen canvas
  const canvas = document.createElement("canvas");
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext("2d");

  // 3. Draw Background
  ctx.fillStyle = "#0a0e1a"; // Cyberpunk deep dark navy
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  // 4. Draw Radial Grid Dots
  ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
  const gridSpacing = 24;
  for (let gx = 0; gx < canvasWidth; gx += gridSpacing) {
    for (let gy = 0; gy < canvasHeight; gy += gridSpacing) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Draw Connections (SVG path equivalent)
  connections.forEach(conn => {
    const fromNode = nodes.find(n => n.id === conn.from);
    const toNode = nodes.find(n => n.id === conn.to);
    if (!fromNode || !toNode) return;

    // Get unscaled center coordinates
    const fromCenter = { x: fromNode.x + nodeWidth / 2, y: fromNode.y + nodeHeight / 2 };
    const toCenter = { x: toNode.x + nodeWidth / 2, y: toNode.y + nodeHeight / 2 };

    const start = getCanvasCoords(fromCenter.x, fromCenter.y);
    const end = getCanvasCoords(toCenter.x, toCenter.y);

    const isFailed = fromNode.status === 'failed' || toNode.status === 'failed';

    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";

    if (isFailed) {
      ctx.strokeStyle = "rgba(239, 68, 68, 0.25)"; // faded red
      ctx.setLineDash([]);
    } else if (conn.protocol === "tcp") {
      ctx.strokeStyle = "rgba(59, 130, 246, 0.7)"; // TCP blue
      ctx.setLineDash([6, 6]);
    } else {
      ctx.strokeStyle = "rgba(249, 115, 22, 0.7)"; // UDP orange
      ctx.setLineDash([4, 8]);
    }

    // Cubic Bezier path
    const dx = end.x - start.x;
    const controlOffset = Math.max(Math.abs(dx) * 0.5, 50);

    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.bezierCurveTo(
      start.x + controlOffset, start.y,
      end.x - controlOffset, end.y,
      end.x, end.y
    );
    ctx.stroke();
  });

  // Reset line dash for drawing nodes
  ctx.setLineDash([]);

  // 6. Draw Nodes
  nodes.forEach(node => {
    const pos = getCanvasCoords(node.x, node.y);

    // Color definitions
    let categoryColor = "#00f0ff"; // Edge cyan
    if (node.category === "onprem") {
      categoryColor = "#ffa500"; // On-prem orange
    } else if (node.category === "cloud") {
      categoryColor = "#d000ff"; // Cloud purple
    }

    const isFailed = node.status === "failed";
    const statusColor = isFailed ? "#ef4444" : "#10b981";

    // Rounded rectangle card background
    const radius = 10;
    ctx.fillStyle = "#101726"; // glassmorphic card solid body
    ctx.strokeStyle = isFailed ? "#ef4444" : "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = isFailed ? 2.0 : 1.0;

    // Draw card path
    drawRoundedRect(ctx, pos.x, pos.y, nodeWidth, nodeHeight, radius);
    ctx.fill();
    ctx.stroke();

    // Draw category color indicator tag top border
    ctx.fillStyle = categoryColor;
    ctx.fillRect(pos.x + 10, pos.y, nodeWidth - 20, 2);

    // 7. Draw Stylized Component Icon
    drawStylizedIcon(ctx, node.type, pos.x + 24, pos.y + 32, categoryColor);

    // 8. Draw Status Light pulse indicator
    ctx.fillStyle = statusColor;
    ctx.beginPath();
    ctx.arc(pos.x + nodeWidth - 20, pos.y + 20, 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Slight outer status glow
    ctx.fillStyle = isFailed ? "rgba(239, 68, 68, 0.25)" : "rgba(16, 185, 129, 0.25)";
    ctx.beginPath();
    ctx.arc(pos.x + nodeWidth - 20, pos.y + 20, 8, 0, Math.PI * 2);
    ctx.fill();

    // 9. Draw Node Name text label
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px system-ui, -apple-system, sans-serif";
    ctx.fillText(truncateText(ctx, node.name, 110), pos.x + 48, pos.y + 28);

    // 10. Draw IP Address info
    ctx.fillStyle = "#64748b";
    ctx.font = "500 10px monospace, Fira Code";
    ctx.fillText(node.ip, pos.x + 48, pos.y + 42);

    // 11. Draw Category / Type metadata
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.font = "600 9px system-ui, sans-serif";
    ctx.fillText(node.type.toUpperCase(), pos.x + 18, pos.y + 78);

    // 12. Draw State indicator text
    ctx.fillStyle = isFailed ? "#ef4444" : "#10b981";
    ctx.font = "bold 9px system-ui, sans-serif";
    ctx.fillText(isFailed ? "FAILED" : "ACTIVE", pos.x + 18, pos.y + 92);

    // Special config badge info
    ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
    ctx.font = "500 9px monospace";
    if (node.type === 'cdn') {
      ctx.fillText(`HIT: ${Math.round((node.config.cacheHitRatio || 0.75) * 100)}%`, pos.x + 95, pos.y + 78);
    } else if (node.type === 'k8s-cluster' || node.type === 'managed-k8s') {
      ctx.fillText(`PODS: ${node.config.pods || 3}`, pos.x + 95, pos.y + 78);
    } else if (node.type === 'database-sql' || node.type === 'database-nosql' || node.type === 'database') {
      ctx.fillText(`${node.config.diskType || 'SSD'}`, pos.x + 95, pos.y + 78);
    } else if (node.config.connectionMode) {
      ctx.fillText(`${node.config.connectionMode.toUpperCase()}`, pos.x + 95, pos.y + 78);
    }
  });

  // 13. Download as PNG Image file
  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `system_design_export_${new Date().toISOString().slice(0,10)}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Draw rounded rectangles helper
function drawRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

// Text truncation helper
function truncateText(ctx, text, maxWidth) {
  const width = ctx.measureText(text).width;
  if (width <= maxWidth) return text;
  
  let temp = text;
  while (ctx.measureText(temp + "...").width > maxWidth && temp.length > 0) {
    temp = temp.slice(0, -1);
  }
  return temp + "...";
}

// Stylized vectors rendering for offline nodes on canvas
function drawStylizedIcon(ctx, type, cx, cy, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (type === 'computer') {
    ctx.strokeRect(cx - 10, cy - 8, 20, 13);
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy + 5);
    ctx.lineTo(cx - 4, cy + 9);
    ctx.lineTo(cx + 4, cy + 9);
    ctx.lineTo(cx + 4, cy + 5);
    ctx.moveTo(cx - 8, cy + 9);
    ctx.lineTo(cx + 8, cy + 9);
    ctx.stroke();
  }
  else if (type === 'mobile') {
    ctx.strokeRect(cx - 6, cy - 10, 12, 20);
    ctx.beginPath();
    ctx.arc(cx, cy + 7, 1, 0, Math.PI * 2);
    ctx.stroke();
  }
  else if (type === 'sensor') {
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.moveTo(cx - 8, cy);
    ctx.lineTo(cx + 8, cy);
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx, cy + 8);
    ctx.stroke();
  }
  else if (type.includes('db') || type.includes('database')) {
    // Cylinder icon
    ctx.beginPath();
    ctx.ellipse(cx, cy - 5, 8, 3, 0, 0, Math.PI * 2);
    ctx.moveTo(cx - 8, cy - 5);
    ctx.lineTo(cx - 8, cy + 5);
    ctx.ellipse(cx, cy + 5, 8, 3, 0, 0, Math.PI, false);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 5);
    ctx.lineTo(cx - 8, cy + 10);
    ctx.ellipse(cx, cy + 10, 8, 3, 0, 0, Math.PI, false);
    ctx.stroke();
  }
  else if (type.includes('redis')) {
    // Stacked layers
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 5);
    ctx.lineTo(cx, cy - 9);
    ctx.lineTo(cx + 8, cy - 5);
    ctx.lineTo(cx, cy - 1);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 8, cy);
    ctx.lineTo(cx, cy + 4);
    ctx.lineTo(cx + 8, cy);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 5);
    ctx.lineTo(cx, cy + 9);
    ctx.lineTo(cx + 8, cy + 5);
    ctx.stroke();
  }
  else if (type.includes('lb') || type.includes('loadbalancer')) {
    // Traffic load balancer arrows
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 4);
    ctx.lineTo(cx + 9, cy - 4);
    ctx.moveTo(cx - 9, cy + 4);
    ctx.lineTo(cx + 9, cy + 4);
    ctx.moveTo(cx, cy - 9);
    ctx.lineTo(cx, cy + 9);
    ctx.stroke();
  }
  else if (type.includes('k8s') || type.includes('cluster')) {
    // Kubernetes hexagon cluster
    ctx.beginPath();
    ctx.moveTo(cx, cy - 9);
    ctx.lineTo(cx + 8, cy - 4);
    ctx.lineTo(cx + 8, cy + 4);
    ctx.lineTo(cx, cy + 9);
    ctx.lineTo(cx - 8, cy + 4);
    ctx.lineTo(cx - 8, cy - 4);
    ctx.closePath();
    ctx.stroke();
  }
  else if (type === 'cdn') {
    // Global CDN circles
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.moveTo(cx - 4, cy - 4);
    ctx.lineTo(cx + 4, cy + 4);
    ctx.stroke();
  }
  else if (type === 'lambda') {
    // Lightning bolt
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy - 9);
    ctx.lineTo(cx - 6, cy + 1);
    ctx.lineTo(cx, cy + 1);
    ctx.lineTo(cx - 2, cy + 9);
    ctx.lineTo(cx + 6, cy - 1);
    ctx.lineTo(cx, cy - 1);
    ctx.closePath();
    ctx.stroke();
  }
  else {
    // Stacked server drawer boxes
    ctx.strokeRect(cx - 8, cy - 8, 16, 5);
    ctx.strokeRect(cx - 8, cy - 1, 16, 5);
    ctx.strokeRect(cx - 8, cy + 6, 16, 5);
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 5.5, 0.5, 0, Math.PI * 2);
    ctx.arc(cx - 4, cy + 1.5, 0.5, 0, Math.PI * 2);
    ctx.arc(cx - 4, cy + 8.5, 0.5, 0, Math.PI * 2);
    ctx.stroke();
  }
}
