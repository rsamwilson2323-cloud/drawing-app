/**
 * Mouse + keyboard input glue. Coordinates tool state, selection, drawing, panning.
 */

import { state, invalidate, record, setSelection } from './store.js';
import { toWorld, render, setHud } from './canvas.js';
import { hitTest, getBounds, translateObject } from './shapes.js';
import { beginDraft, updateDraft, finalizeDraft, setTool } from './tools.js';
import { hitHandle, applyResize, applyEndpoint, applyRotate } from './selection.js';
import { openTextEditor } from './textEditor.js';
import { showContextMenu, hideContextMenu } from './contextMenu.js';

const DEFAULTS = { stroke: '#111827', fill: 'transparent', strokeWidth: 2 };

export function currentDefaults() { return DEFAULTS; }
export function setDefault(k, v) { DEFAULTS[k] = v; }

let spaceHeld = false;
let altHeld = false;

export function initInput() {
  const el = document.getElementById('canvas-overlay');

  el.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  el.addEventListener('contextmenu', onContextMenu);
  el.addEventListener('dblclick', onDblClick);
  el.addEventListener('wheel', onWheel, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !isEditingText()) { spaceHeld = true; document.body.style.cursor = 'grab'; }
    if (e.altKey) altHeld = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') { spaceHeld = false; document.body.style.cursor = ''; }
    if (!e.altKey) altHeld = false;
  });

  document.addEventListener('click', () => hideContextMenu());
}

function isEditingText() {
  const ae = document.activeElement;
  return ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable);
}

function findTopHit(pt) {
  for (let i = state.objects.length - 1; i >= 0; i--) {
    const o = state.objects[i];
    if (hitTest(o, pt.x, pt.y)) return o;
  }
  return null;
}

function onDown(e) {
  if (e.button === 2) return; // right handled elsewhere
  hideContextMenu();
  const pt = toWorld(e.clientX, e.clientY);
  state.cursor = pt;

  // Middle mouse OR space OR hand tool → pan
  if (e.button === 1 || spaceHeld || state.tool === 'hand') {
    state.interaction = { type: 'pan', start: { x: e.clientX, y: e.clientY }, cam: { ...state.camera } };
    document.body.style.cursor = 'grabbing';
    e.preventDefault();
    return;
  }

  // 1) Handle hit on current selection?
  if (state.selection.size) {
    for (const o of state.objects) {
      if (!state.selection.has(o.id)) continue;
      const h = hitHandle(o, pt.x, pt.y);
      if (h) {
        if (h.kind === 'resize') {
          state.interaction = { type: 'resize', id: o.id, handle: h.name, startBB: getBounds(o) };
        } else if (h.kind === 'rotate') {
          state.interaction = { type: 'rotate', id: o.id, startRotation: o.rotation || 0 };
        } else if (h.kind === 'endpoint') {
          state.interaction = { type: 'endpoint', id: o.id, name: h.name };
        }
        return;
      }
    }
  }

  const tool = state.tool;

  // 2) Left-click on an object → select + move (in select/hand or any non-drawing draw tool if clicking an existing object)
  const hit = findTopHit(pt);
  if (hit && (tool === 'select' || tool === 'hand')) {
    if (!state.selection.has(hit.id)) setSelection(e.shiftKey ? [...state.selection, hit.id] : [hit.id]);
    // Alt = duplicate before dragging
    if (altHeld) duplicateSelectionInPlace();
    state.interaction = { type: 'move', last: { x: pt.x, y: pt.y }, moved: false };
    return;
  }

  // 3) Empty select → marquee
  if (tool === 'select') {
    setSelection([]);
    state.interaction = { type: 'marquee', start: pt.screen, end: pt.screen, world: { x: pt.x, y: pt.y } };
    return;
  }

  // 4) Text tool → open editor at point
  if (tool === 'text') {
    import('./textEditor.js').then((m) => m.createTextAt(pt));
    return;
  }

  // 5) Otherwise start drawing
  const draft = beginDraft(tool, pt, DEFAULTS);
  if (draft) {
    state.interaction = { type: 'draw', draft };
    render();
  }
}

function onMove(e) {
  const pt = toWorld(e.clientX, e.clientY);
  state.cursor = pt;
  document.getElementById('status-pos').textContent = `x: ${Math.round(pt.x)}, y: ${Math.round(pt.y)}`;

  const it = state.interaction;
  if (!it) return;

  if (it.type === 'pan') {
    state.camera.x = it.cam.x + (e.clientX - it.start.x);
    state.camera.y = it.cam.y + (e.clientY - it.start.y);
    render();
    return;
  }

  if (it.type === 'draw') {
    updateDraft(it.draft, pt, e.shiftKey);
    render();
    return;
  }

  if (it.type === 'move') {
    const dx = pt.x - it.last.x, dy = pt.y - it.last.y;
    it.last = { x: pt.x, y: pt.y };
    it.moved = true;
    state.objects.forEach((o) => { if (state.selection.has(o.id) && !o.locked) translateObject(o, dx, dy); });
    render();
    return;
  }

  if (it.type === 'resize') {
    const o = state.objects.find((x) => x.id === it.id);
    if (o) { applyResize(o, it.handle, pt.x, pt.y, it.startBB, e.shiftKey); render(); }
    return;
  }

  if (it.type === 'endpoint') {
    const o = state.objects.find((x) => x.id === it.id);
    if (o) { applyEndpoint(o, it.name, pt.x, pt.y); render(); }
    return;
  }

  if (it.type === 'rotate') {
    const o = state.objects.find((x) => x.id === it.id);
    if (o) {
      applyRotate(o, pt.x, pt.y, it.startRotation, e.shiftKey);
      setHud(`${Math.round((o.rotation * 180) / Math.PI)}°`);
      render();
    }
    return;
  }

  if (it.type === 'marquee') {
    it.end = { x: e.clientX - document.getElementById('canvas-overlay').getBoundingClientRect().left,
               y: e.clientY - document.getElementById('canvas-overlay').getBoundingClientRect().top };
    render();
    return;
  }
}

function onUp() {
  const it = state.interaction;
  state.interaction = null;
  setHud('');
  document.body.style.cursor = state.tool === 'hand' ? 'grab' : '';
  if (!it) return;

  if (it.type === 'draw') {
    const draft = finalizeDraft(it.draft);
    if (draft) {
      state.objects.push(draft);
      setSelection([draft.id]);
      record(`Create ${draft.type}`);
      // Auto-switch back to select for one-shot shape tools
      if (['rectangle', 'ellipse', 'triangle', 'diamond', 'star', 'heart', 'line', 'arrow'].includes(draft.type)) {
        // stay in tool
      }
    }
    render();
    return;
  }
  if (it.type === 'move' && it.moved) record('Move');
  if (it.type === 'resize') record('Resize');
  if (it.type === 'endpoint') record('Adjust');
  if (it.type === 'rotate') record('Rotate');
  if (it.type === 'marquee') {
    const el = document.getElementById('canvas-overlay').getBoundingClientRect();
    const x1 = Math.min(it.start.x, it.end.x), y1 = Math.min(it.start.y, it.end.y);
    const x2 = Math.max(it.start.x, it.end.x), y2 = Math.max(it.start.y, it.end.y);
    const inside = state.objects.filter((o) => {
      const b = getBounds(o);
      const p1 = { x: b.x * state.camera.scale + state.camera.x, y: b.y * state.camera.scale + state.camera.y };
      const p2 = { x: (b.x + b.w) * state.camera.scale + state.camera.x, y: (b.y + b.h) * state.camera.scale + state.camera.y };
      return p1.x >= x1 && p2.x <= x2 && p1.y >= y1 && p2.y <= y2;
    }).map((o) => o.id);
    setSelection(inside);
    render();
  }
  invalidate();
}

function onDblClick(e) {
  const pt = toWorld(e.clientX, e.clientY);
  const hit = findTopHit(pt);
  if (hit && hit.type === 'text') openTextEditor(hit);
}

function onContextMenu(e) {
  e.preventDefault();
  const pt = toWorld(e.clientX, e.clientY);
  const hit = findTopHit(pt);
  if (hit && !state.selection.has(hit.id)) setSelection([hit.id]);
  showContextMenu(e.clientX, e.clientY);
}

function onWheel(e) {
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const oldScale = state.camera.scale;
    const newScale = Math.max(0.1, Math.min(8, oldScale * (1 - e.deltaY * 0.0015)));
    state.camera.x = mx - (mx - state.camera.x) * (newScale / oldScale);
    state.camera.y = my - (my - state.camera.y) * (newScale / oldScale);
    state.camera.scale = newScale;
  } else {
    state.camera.x -= e.deltaX;
    state.camera.y -= e.deltaY;
  }
  render();
}

/* ---- helpers used elsewhere ---- */

export function duplicateSelectionInPlace() {
  const clones = [];
  state.objects.forEach((o) => {
    if (!state.selection.has(o.id)) return;
    const clone = JSON.parse(JSON.stringify({ ...o, _img: undefined }));
    clone.id = crypto.randomUUID?.() || Math.random().toString(36).slice(2);
    translateObject(clone, 12, 12);
    clones.push(clone);
  });
  state.objects.push(...clones);
  setSelection(clones.map((c) => c.id));
  record('Duplicate');
}
