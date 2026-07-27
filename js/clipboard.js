/**
 * Copy / Cut / Paste for selected objects.
 */

import { state, setSelection, record } from './store.js';
import { translateObject } from './shapes.js';

let clipboard = [];

export function copySelection() {
  clipboard = state.objects
    .filter((o) => state.selection.has(o.id))
    .map((o) => { const { _img, ...rest } = o; return JSON.parse(JSON.stringify(rest)); });
}

export function cutSelection() {
  copySelection();
  state.objects = state.objects.filter((o) => !state.selection.has(o.id));
  setSelection([]);
  record('Cut');
}

export function pasteClipboard() {
  if (!clipboard.length) return;
  const pasted = clipboard.map((o) => {
    const c = JSON.parse(JSON.stringify(o));
    c.id = crypto.randomUUID?.() || Math.random().toString(36).slice(2);
    translateObject(c, 16, 16);
    return c;
  });
  state.objects.push(...pasted);
  setSelection(pasted.map((p) => p.id));
  record('Paste');
}
