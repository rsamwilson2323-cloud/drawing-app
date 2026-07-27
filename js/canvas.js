/**
 * Canvas rendering. Three layers:
 *   #canvas-bg      — background & grid
 *   #canvas-main    — objects
 *   #canvas-overlay — selection UI, preview strokes
 */

import { state, on } from './store.js';
import { drawShape, getBounds, getCenter } from './shapes.js';

let bg, main, over, bgCtx, ctx, oCtx;

export function initCanvas() {
  bg = document.getElementById('canvas-bg');
  main = document.getElementById('canvas-main');
  over = document.getElementById('canvas-overlay');
  bgCtx = bg.getContext('2d');
  ctx = main.getContext('2d');
  oCtx = over.getContext('2d');
  resize();
  window.addEventListener('resize', resize);
  on('render', render);
  document.addEventListener('render-request', render);
}

function resize() {
  const wrap = document.getElementById('canvas-wrap');
  const dpr = window.devicePixelRatio || 1;
  [bg, main, over].forEach((c) => {
    c.width = wrap.clientWidth * dpr;
    c.height = wrap.clientHeight * dpr;
  });
  render();
}

export function getContexts() { return { bg, main, over, bgCtx, ctx, oCtx }; }

export function toWorld(clientX, clientY) {
  const rect = over.getBoundingClientRect();
  const cx = clientX - rect.left, cy = clientY - rect.top;
  return {
    x: (cx - state.camera.x) / state.camera.scale,
    y: (cy - state.camera.y) / state.camera.scale,
    screen: { x: cx, y: cy },
  };
}

export function toScreen(wx, wy) {
  return { x: wx * state.camera.scale + state.camera.x, y: wy * state.camera.scale + state.camera.y };
}

export function render() {
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  const wrap = document.getElementById('canvas-wrap');
  const W = wrap.clientWidth, H = wrap.clientHeight;

  // Background
  bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  bgCtx.clearRect(0, 0, W, H);
  bgCtx.fillStyle = getComputedStyle(document.body).getPropertyValue('--canvas-bg').trim() || '#fff';
  bgCtx.fillRect(0, 0, W, H);
  drawGrid(W, H);

  // Objects
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.translate(state.camera.x, state.camera.y);
  ctx.scale(state.camera.scale, state.camera.scale);
  state.objects.forEach((o) => drawShape(ctx, o));
  ctx.restore();

  // Overlay (selection + drawing preview)
  oCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  oCtx.clearRect(0, 0, W, H);
  oCtx.save();
  oCtx.translate(state.camera.x, state.camera.y);
  oCtx.scale(state.camera.scale, state.camera.scale);
  drawDraft();
  drawSelection();
  oCtx.restore();
  drawMarquee();

  updateZoomLabel();
}

function drawGrid(W, H) {
  const s = state.camera.scale;
  const step = 24 * s;
  if (step < 6) return;
  const offX = state.camera.x % step, offY = state.camera.y % step;
  bgCtx.strokeStyle = 'rgba(120,120,140,0.15)';
  bgCtx.lineWidth = 1;
  bgCtx.beginPath();
  for (let x = offX; x < W; x += step) { bgCtx.moveTo(x, 0); bgCtx.lineTo(x, H); }
  for (let y = offY; y < H; y += step) { bgCtx.moveTo(0, y); bgCtx.lineTo(W, y); }
  bgCtx.stroke();
}

function drawDraft() {
  const it = state.interaction;
  if (it?.type === 'draw' && it.draft) drawShape(oCtx, it.draft);
}

/* ---------- Selection overlay ---------- */

const HANDLE_SIZE = 9;
const ROT_OFFSET = 24;

export function getSelectionHandles(o) {
  const b = getBounds(o);
  const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  // Corner/edge handles in unrotated frame, then rotated around center.
  const raw = [
    { n: 'nw', x: b.x,       y: b.y,       cur: 'nwse-resize' },
    { n: 'n',  x: c.x,       y: b.y,       cur: 'ns-resize' },
    { n: 'ne', x: b.x + b.w, y: b.y,       cur: 'nesw-resize' },
    { n: 'e',  x: b.x + b.w, y: c.y,       cur: 'ew-resize' },
    { n: 'se', x: b.x + b.w, y: b.y + b.h, cur: 'nwse-resize' },
    { n: 's',  x: c.x,       y: b.y + b.h, cur: 'ns-resize' },
    { n: 'sw', x: b.x,       y: b.y + b.h, cur: 'nesw-resize' },
    { n: 'w',  x: b.x,       y: c.y,       cur: 'ew-resize' },
  ];
  const rot = { n: 'rot', x: c.x, y: b.y - ROT_OFFSET / state.camera.scale, cur: 'grab' };
  const endpoint = [];
  if (o.type === 'line' || o.type === 'arrow') {
    endpoint.push({ n: 'p1', x: o.x1, y: o.y1, cur: 'crosshair' });
    endpoint.push({ n: 'p2', x: o.x2, y: o.y2, cur: 'crosshair' });
  }
  const rotate = (p) => {
    if (!o.rotation) return p;
    const cos = Math.cos(o.rotation), sin = Math.sin(o.rotation);
    return { ...p,
      x: cos * (p.x - c.x) - sin * (p.y - c.y) + c.x,
      y: sin * (p.x - c.x) + cos * (p.y - c.y) + c.y };
  };
  return { bounds: b, center: c, handles: raw.map(rotate), rotate: rotate(rot), endpoints: endpoint };
}

function drawSelection() {
  const sel = state.objects.filter((o) => state.selection.has(o.id));
  if (!sel.length) return;
  const sc = state.camera.scale;
  oCtx.save();
  oCtx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--selection').trim() || '#3b82f6';
  oCtx.lineWidth = 1.5 / sc;

  sel.forEach((o) => {
    const info = getSelectionHandles(o);
    const b = info.bounds;
    // Bounding box (rotated)
    oCtx.save();
    const c = info.center;
    if (o.rotation) { oCtx.translate(c.x, c.y); oCtx.rotate(o.rotation); oCtx.translate(-c.x, -c.y); }
    oCtx.setLineDash([6 / sc, 4 / sc]);
    oCtx.strokeRect(b.x, b.y, b.w, b.h);
    oCtx.setLineDash([]);
    oCtx.restore();

    // Line from top-center to rotation handle
    oCtx.beginPath();
    oCtx.moveTo(info.rotate.x, info.rotate.y);
    const topMid = info.handles[1];
    oCtx.lineTo(topMid.x, topMid.y);
    oCtx.stroke();

    // Handles
    const size = HANDLE_SIZE / sc;
    info.handles.forEach((h) => drawHandle(h.x, h.y, size, false));
    drawHandle(info.rotate.x, info.rotate.y, size * 1.15, true);
    info.endpoints.forEach((h) => drawHandle(h.x, h.y, size, false, '#22d3ee'));
  });
  oCtx.restore();
}

function drawHandle(x, y, size, round, color) {
  const c = color || getComputedStyle(document.body).getPropertyValue('--selection').trim() || '#3b82f6';
  oCtx.save();
  oCtx.fillStyle = '#fff';
  oCtx.strokeStyle = c;
  oCtx.lineWidth = 1.5 / state.camera.scale;
  oCtx.beginPath();
  if (round) oCtx.arc(x, y, size / 1.6, 0, Math.PI * 2);
  else oCtx.rect(x - size / 2, y - size / 2, size, size);
  oCtx.fill(); oCtx.stroke();
  oCtx.restore();
}

/* Marquee is in screen space */
function drawMarquee() {
  const it = state.interaction;
  if (it?.type !== 'marquee') return;
  const dpr = window.devicePixelRatio || 1;
  oCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const x1 = Math.min(it.start.x, it.end.x), y1 = Math.min(it.start.y, it.end.y);
  const w = Math.abs(it.end.x - it.start.x), h = Math.abs(it.end.y - it.start.y);
  oCtx.save();
  oCtx.fillStyle = 'rgba(59,130,246,0.12)';
  oCtx.strokeStyle = 'rgba(59,130,246,0.9)';
  oCtx.setLineDash([4, 3]);
  oCtx.fillRect(x1, y1, w, h);
  oCtx.strokeRect(x1, y1, w, h);
  oCtx.restore();
}

function updateZoomLabel() {
  const el = document.getElementById('zoom-label');
  if (el) el.textContent = `${Math.round(state.camera.scale * 100)}%`;
}

export function setHud(text) {
  const hud = document.getElementById('hud');
  if (!hud) return;
  if (!text) { hud.classList.remove('show'); return; }
  hud.textContent = text; hud.classList.add('show');
}
