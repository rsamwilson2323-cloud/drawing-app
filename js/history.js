/**
 * Snapshot-based history: each entry stores a deep copy of the objects array.
 * Supports undo, redo, jump-to, delete, rename.
 */

import { state, invalidate, _bindHistoryRecorder, emit } from './store.js';

export const history = { entries: [], current: -1 };

function snapshot(label) {
  const objs = state.objects.map((o) => {
    const { _img, _measuredWidth, _measuredHeight, ...rest } = o;
    return JSON.parse(JSON.stringify(rest));
  });
  return { id: crypto.randomUUID?.() || Math.random().toString(36).slice(2), label, time: Date.now(), objs };
}

function apply(entry) {
  // Preserve loaded image cache when possible
  const cache = new Map(state.objects.map((o) => [o.id, o._img]));
  state.objects = entry.objs.map((o) => ({ ...o, _img: cache.get(o.id) }));
  state.selection.clear();
  invalidate();
}

export function record(label) {
  // Drop any redoable future
  history.entries = history.entries.slice(0, history.current + 1);
  history.entries.push(snapshot(label));
  history.current = history.entries.length - 1;
  try { localStorage.setItem('lumen-draw-autosave', JSON.stringify(history.entries[history.current].objs)); } catch {}
  emit('panels');
}

export function undo() {
  if (history.current <= 0) return;
  history.current--;
  apply(history.entries[history.current]);
}

export function redo() {
  if (history.current >= history.entries.length - 1) return;
  history.current++;
  apply(history.entries[history.current]);
}

export function jumpTo(idx) {
  if (idx < 0 || idx >= history.entries.length) return;
  history.current = idx;
  apply(history.entries[idx]);
}

export function deleteEntry(idx) {
  if (idx <= 0 || idx >= history.entries.length) return; // keep init
  history.entries.splice(idx, 1);
  if (history.current >= history.entries.length) history.current = history.entries.length - 1;
  apply(history.entries[history.current]);
}

export function renameEntry(idx, label) {
  if (!history.entries[idx]) return;
  history.entries[idx].label = label;
  emit('panels');
}

export function clearHistory() {
  history.entries = [snapshot('Cleared')];
  history.current = 0;
  emit('panels');
}

export function initHistory() {
  _bindHistoryRecorder(record);
  // Restore from autosave if present
  try {
    const raw = localStorage.getItem('lumen-draw-autosave');
    if (raw) {
      const objs = JSON.parse(raw);
      if (Array.isArray(objs) && objs.length) state.objects = objs;
    }
  } catch {}
  history.entries = [snapshot('Start')];
  history.current = 0;
  invalidate();
}
