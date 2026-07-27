/**
 * Central store: objects, selection, camera, tool, theme.
 * All mutations emit events subscribed to by canvas + panels.
 */

const listeners = new Map(); // event -> Set<fn>

export const state = {
  objects: [],          // bottom-first; last = front-most
  selection: new Set(), // object ids
  camera: { x: 0, y: 0, scale: 1 },
  tool: 'select',
  theme: 'dark',
  cursor: { x: 0, y: 0 },
  gridSnap: false,
  interaction: null,    // { type: 'draw'|'move'|'resize'|'rotate'|'pan'|'marquee', ... }
};

export function on(evt, fn) {
  if (!listeners.has(evt)) listeners.set(evt, new Set());
  listeners.get(evt).add(fn);
  return () => listeners.get(evt).delete(fn);
}
export function emit(evt, payload) {
  const set = listeners.get(evt);
  if (set) set.forEach((fn) => fn(payload));
}

/** Fire a canvas redraw + panel refresh. */
export function invalidate() {
  emit('render');
  emit('panels');
}

/* ---- Object helpers ---- */

export function addObject(obj, { record = true } = {}) {
  state.objects.push(obj);
  if (record) recordHistory(`Create ${obj.type}`);
  invalidate();
  return obj;
}

export function removeObjects(ids, { record = true } = {}) {
  state.objects = state.objects.filter((o) => !ids.includes(o.id));
  ids.forEach((id) => state.selection.delete(id));
  if (record) recordHistory('Delete');
  invalidate();
}

export function findObject(id) {
  return state.objects.find((o) => o.id === id);
}

export function selectionArray() {
  return state.objects.filter((o) => state.selection.has(o.id));
}

export function setSelection(ids) {
  state.selection = new Set(ids);
  invalidate();
}

export function moveInStack(id, direction) {
  const idx = state.objects.findIndex((o) => o.id === id);
  if (idx < 0) return;
  const arr = state.objects;
  if (direction === 'front') { arr.push(arr.splice(idx, 1)[0]); }
  else if (direction === 'back') { arr.unshift(arr.splice(idx, 1)[0]); }
  else if (direction === 'forward' && idx < arr.length - 1) {
    [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
  } else if (direction === 'backward' && idx > 0) {
    [arr[idx], arr[idx - 1]] = [arr[idx - 1], arr[idx]];
  }
  invalidate();
}

/* history hook injected by history.js to avoid circular import */
let recordHistory = () => {};
export function _bindHistoryRecorder(fn) { recordHistory = fn; }
export function record(label) { recordHistory(label); }
