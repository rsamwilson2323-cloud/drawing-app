/**
 * Selection helpers: hit test handles + apply resize / rotate.
 */

import { state } from './store.js';
import { getBounds, getCenter, scaleObject } from './shapes.js';
import { getSelectionHandles } from './canvas.js';

export function hitHandle(o, wx, wy) {
  const tol = 10 / state.camera.scale;
  const info = getSelectionHandles(o);
  for (const h of info.endpoints) if (Math.hypot(h.x - wx, h.y - wy) <= tol) return { kind: 'endpoint', name: h.n };
  if (Math.hypot(info.rotate.x - wx, info.rotate.y - wy) <= tol) return { kind: 'rotate', name: 'rot' };
  for (const h of info.handles) if (Math.hypot(h.x - wx, h.y - wy) <= tol) return { kind: 'resize', name: h.n };
  return null;
}

/** Apply resize based on an anchor handle. Handles rotated objects via
 *  transforming pointer into unrotated frame. */
export function applyResize(o, handleName, wx, wy, startBB, keepAspect) {
  const cx = startBB.x + startBB.w / 2, cy = startBB.y + startBB.h / 2;
  const cos = Math.cos(-o.rotation || 0), sin = Math.sin(-o.rotation || 0);
  const lx = cos * (wx - cx) - sin * (wy - cy) + cx;
  const ly = sin * (wx - cx) + cos * (wy - cy) + cy;

  let { x, y, w, h } = startBB;
  let nx = x, ny = y, nw = w, nh = h;
  if (handleName.includes('e')) nw = Math.max(1, lx - x);
  if (handleName.includes('s')) nh = Math.max(1, ly - y);
  if (handleName.includes('w')) { nw = Math.max(1, x + w - lx); nx = lx; }
  if (handleName.includes('n')) { nh = Math.max(1, y + h - ly); ny = ly; }
  if (handleName === 'n' || handleName === 's') { nx = x; nw = w; }
  if (handleName === 'e' || handleName === 'w') { ny = y; nh = h; }
  if (keepAspect) {
    const ratio = startBB.w / startBB.h;
    if (Math.abs(nw / nh) > ratio) nw = nh * ratio;
    else nh = nw / ratio;
    if (handleName.includes('w')) nx = x + w - nw;
    if (handleName.includes('n')) ny = y + h - nh;
  }
  scaleObject(o, startBB, { x: nx, y: ny, w: nw, h: nh });
}

export function applyEndpoint(o, name, wx, wy) {
  if (name === 'p1') { o.x1 = wx; o.y1 = wy; }
  else if (name === 'p2') { o.x2 = wx; o.y2 = wy; }
  o.updatedAt = Date.now();
}

export function applyRotate(o, wx, wy, startRotation, snap) {
  const c = getCenter(o);
  const angle = Math.atan2(wy - c.y, wx - c.x) + Math.PI / 2;
  let a = angle;
  if (snap) {
    const step = Math.PI / 12; // 15°
    a = Math.round(a / step) * step;
  }
  o.rotation = a;
  o.updatedAt = Date.now();
}
