/**
 * Shape primitives: draw, getBounds, hitTest, scale.
 * Every object type has: id, type, rotation (radians), opacity, stroke, fill, strokeWidth,
 * visible, locked, name, createdAt, updatedAt.
 * Position is type-specific but exposed as an axis-aligned "local bounds" for uniform handling.
 */

export function uid() {
  return (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36));
}

export function makeObject(type, extras = {}) {
  const now = Date.now();
  return {
    id: uid(),
    type,
    rotation: 0,
    opacity: 1,
    stroke: '#111827',
    fill: 'transparent',
    strokeWidth: 2,
    visible: true,
    locked: false,
    name: labelFor(type),
    createdAt: now,
    updatedAt: now,
    ...extras,
  };
}

function labelFor(type) {
  const n = { rectangle: 'Rectangle', ellipse: 'Ellipse', triangle: 'Triangle', diamond: 'Diamond',
    star: 'Star', heart: 'Heart', line: 'Line', arrow: 'Arrow', path: 'Stroke', text: 'Text',
    image: 'Image' }[type] || type;
  return n;
}

/* ---------- Bounds (axis-aligned, in object's local space) ---------- */

export function getBounds(o) {
  if (o.type === 'line' || o.type === 'arrow') {
    const x = Math.min(o.x1, o.x2), y = Math.min(o.y1, o.y2);
    return { x, y, w: Math.max(1, Math.abs(o.x2 - o.x1)), h: Math.max(1, Math.abs(o.y2 - o.y1)) };
  }
  if (o.type === 'path') {
    if (!o.points || !o.points.length) return { x: 0, y: 0, w: 1, h: 1 };
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    o.points.forEach((p) => { minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y); });
    return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
  }
  if (o.type === 'text') {
    const w = o._measuredWidth || (o.text || '').length * (o.fontSize || 24) * 0.55;
    const h = (o.fontSize || 24) * 1.2;
    return { x: o.x, y: o.y, w: Math.max(8, w), h };
  }
  // rectangle-like (rectangle, ellipse, triangle, diamond, star, heart, image)
  return { x: o.x, y: o.y, w: Math.max(1, o.w), h: Math.max(1, o.h) };
}

export function getCenter(o) {
  const b = getBounds(o);
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

/* ---------- Scale (adjust object to a new local bounds) ---------- */

export function scaleObject(o, oldB, newB) {
  const sx = oldB.w === 0 ? 1 : newB.w / oldB.w;
  const sy = oldB.h === 0 ? 1 : newB.h / oldB.h;
  const tx = (px) => newB.x + (px - oldB.x) * sx;
  const ty = (py) => newB.y + (py - oldB.y) * sy;

  if (o.type === 'path') {
    o.points.forEach((p) => { p.x = tx(p.x); p.y = ty(p.y); });
  } else if (o.type === 'line' || o.type === 'arrow') {
    const x1 = tx(o.x1), x2 = tx(o.x2), y1 = ty(o.y1), y2 = ty(o.y2);
    o.x1 = x1; o.x2 = x2; o.y1 = y1; o.y2 = y2;
  } else if (o.type === 'text') {
    o.x = newB.x; o.y = newB.y;
    o.fontSize = Math.max(6, (o.fontSize || 24) * Math.max(0.05, Math.min(Math.abs(sx), Math.abs(sy))));
  } else {
    o.x = newB.x; o.y = newB.y; o.w = Math.max(1, newB.w); o.h = Math.max(1, newB.h);
  }
  o.updatedAt = Date.now();
}

export function translateObject(o, dx, dy) {
  if (o.type === 'path') { o.points.forEach((p) => { p.x += dx; p.y += dy; }); }
  else if (o.type === 'line' || o.type === 'arrow') { o.x1 += dx; o.x2 += dx; o.y1 += dy; o.y2 += dy; }
  else { o.x += dx; o.y += dy; }
  o.updatedAt = Date.now();
}

/* ---------- Draw ---------- */

export function drawShape(ctx, o) {
  if (!o.visible) return;
  ctx.save();
  ctx.globalAlpha = o.opacity ?? 1;
  ctx.strokeStyle = o.stroke;
  ctx.fillStyle = o.fill && o.fill !== 'transparent' ? o.fill : 'transparent';
  ctx.lineWidth = o.strokeWidth ?? 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Apply rotation around center
  if (o.rotation) {
    const c = getCenter(o);
    ctx.translate(c.x, c.y);
    ctx.rotate(o.rotation);
    ctx.translate(-c.x, -c.y);
  }

  switch (o.type) {
    case 'rectangle': strokeAndFillRect(ctx, o); break;
    case 'ellipse': drawEllipse(ctx, o); break;
    case 'triangle': drawTriangle(ctx, o); break;
    case 'diamond': drawDiamond(ctx, o); break;
    case 'star': drawStar(ctx, o, 5); break;
    case 'heart': drawHeart(ctx, o); break;
    case 'line': drawLine(ctx, o); break;
    case 'arrow': drawArrow(ctx, o); break;
    case 'path': drawPath(ctx, o); break;
    case 'text': drawText(ctx, o); break;
    case 'image': drawImage(ctx, o); break;
  }
  ctx.restore();
}

function strokeAndFillRect(ctx, o) {
  const r = Math.min(o.cornerRadius || 0, Math.min(o.w, o.h) / 2);
  ctx.beginPath();
  if (r > 0) roundedRect(ctx, o.x, o.y, o.w, o.h, r);
  else ctx.rect(o.x, o.y, o.w, o.h);
  if (o.fill && o.fill !== 'transparent') ctx.fill();
  ctx.stroke();
}
function roundedRect(ctx, x, y, w, h, r) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function drawEllipse(ctx, o) {
  ctx.beginPath();
  ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, Math.abs(o.w / 2), Math.abs(o.h / 2), 0, 0, Math.PI * 2);
  if (o.fill && o.fill !== 'transparent') ctx.fill();
  ctx.stroke();
}
function drawTriangle(ctx, o) {
  ctx.beginPath();
  ctx.moveTo(o.x + o.w / 2, o.y);
  ctx.lineTo(o.x + o.w, o.y + o.h);
  ctx.lineTo(o.x, o.y + o.h);
  ctx.closePath();
  if (o.fill && o.fill !== 'transparent') ctx.fill();
  ctx.stroke();
}
function drawDiamond(ctx, o) {
  ctx.beginPath();
  ctx.moveTo(o.x + o.w / 2, o.y);
  ctx.lineTo(o.x + o.w, o.y + o.h / 2);
  ctx.lineTo(o.x + o.w / 2, o.y + o.h);
  ctx.lineTo(o.x, o.y + o.h / 2);
  ctx.closePath();
  if (o.fill && o.fill !== 'transparent') ctx.fill();
  ctx.stroke();
}
function drawStar(ctx, o, points) {
  const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
  const rOuter = Math.min(o.w, o.h) / 2;
  const rInner = rOuter * 0.45;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? rInner : rOuter;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
  if (o.fill && o.fill !== 'transparent') ctx.fill();
  ctx.stroke();
}
function drawHeart(ctx, o) {
  const x = o.x, y = o.y, w = o.w, h = o.h;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + h);
  ctx.bezierCurveTo(x - w * 0.1, y + h * 0.6, x + w * 0.1, y - h * 0.1, x + w / 2, y + h * 0.3);
  ctx.bezierCurveTo(x + w * 0.9, y - h * 0.1, x + w * 1.1, y + h * 0.6, x + w / 2, y + h);
  ctx.closePath();
  if (o.fill && o.fill !== 'transparent') ctx.fill();
  ctx.stroke();
}
function drawLine(ctx, o) {
  ctx.beginPath(); ctx.moveTo(o.x1, o.y1); ctx.lineTo(o.x2, o.y2); ctx.stroke();
}
function drawArrow(ctx, o) {
  drawLine(ctx, o);
  const angle = Math.atan2(o.y2 - o.y1, o.x2 - o.x1);
  const size = Math.max(10, (o.strokeWidth || 2) * 4);
  ctx.beginPath();
  ctx.moveTo(o.x2, o.y2);
  ctx.lineTo(o.x2 - size * Math.cos(angle - Math.PI / 6), o.y2 - size * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(o.x2 - size * Math.cos(angle + Math.PI / 6), o.y2 - size * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fillStyle = o.stroke; ctx.fill();
}
function drawPath(ctx, o) {
  if (!o.points || o.points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(o.points[0].x, o.points[0].y);
  for (let i = 1; i < o.points.length - 1; i++) {
    const midX = (o.points[i].x + o.points[i + 1].x) / 2;
    const midY = (o.points[i].y + o.points[i + 1].y) / 2;
    ctx.quadraticCurveTo(o.points[i].x, o.points[i].y, midX, midY);
  }
  const last = o.points[o.points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}
function drawText(ctx, o) {
  ctx.font = `${o.fontWeight || 500} ${o.fontSize || 24}px ${o.fontFamily || 'Inter, sans-serif'}`;
  ctx.textBaseline = 'top';
  ctx.fillStyle = o.stroke;
  const text = o.text || '';
  const lines = text.split('\n');
  const lh = (o.fontSize || 24) * 1.2;
  let maxW = 0;
  lines.forEach((ln, i) => { ctx.fillText(ln, o.x, o.y + i * lh); maxW = Math.max(maxW, ctx.measureText(ln).width); });
  o._measuredWidth = maxW;
  o._measuredHeight = lines.length * lh;
}
function drawImage(ctx, o) {
  if (!o._img) {
    if (o.src) {
      const img = new Image();
      img.onload = () => { o._img = img; document.dispatchEvent(new CustomEvent('render-request')); };
      img.src = o.src;
    }
    return;
  }
  ctx.drawImage(o._img, o.x, o.y, o.w, o.h);
}

/* ---------- Hit test (in world coordinates, accounts for rotation) ---------- */

export function hitTest(o, px, py) {
  if (!o.visible || o.locked) return false;
  // Rotate the point back into object's unrotated frame.
  const c = getCenter(o);
  const cos = Math.cos(-o.rotation || 0), sin = Math.sin(-o.rotation || 0);
  const lx = cos * (px - c.x) - sin * (py - c.y) + c.x;
  const ly = sin * (px - c.x) + cos * (py - c.y) + c.y;

  if (o.type === 'line' || o.type === 'arrow') return distToSegment(lx, ly, o.x1, o.y1, o.x2, o.y2) <= Math.max(6, (o.strokeWidth || 2) + 4);
  if (o.type === 'path') {
    const tol = Math.max(6, (o.strokeWidth || 2) + 4);
    for (let i = 1; i < o.points.length; i++) {
      if (distToSegment(lx, ly, o.points[i - 1].x, o.points[i - 1].y, o.points[i].x, o.points[i].y) <= tol) return true;
    }
    return false;
  }
  const b = getBounds(o);
  if (o.type === 'ellipse') {
    const rx = b.w / 2, ry = b.h / 2, cx = b.x + rx, cy = b.y + ry;
    return ((lx - cx) ** 2) / (rx * rx) + ((ly - cy) ** 2) / (ry * ry) <= 1;
  }
  return lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h;
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const A = px - x1, B = py - y1, C = x2 - x1, D = y2 - y1;
  const dot = A * C + B * D, lenSq = C * C + D * D;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, dot / lenSq)) : 0;
  const xx = x1 + t * C, yy = y1 + t * D;
  return Math.hypot(px - xx, py - yy);
}
