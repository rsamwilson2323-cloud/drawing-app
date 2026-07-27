/**
 * Keyboard shortcuts.
 */

import { state, setSelection, removeObjects, record } from './store.js';
import { undo, redo } from './history.js';
import { copySelection, cutSelection, pasteClipboard } from './clipboard.js';
import { duplicateSelectionInPlace } from './input.js';
import { setTool } from './tools.js';

const map = {
  v: () => setTool('select'),
  h: () => setTool('hand'),
  p: () => setTool('pencil'),
  b: () => setTool('brush'),
  e: () => setTool('eraser'),
  l: () => setTool('line'),
  a: () => setTool('arrow'),
  r: () => setTool('rectangle'),
  o: () => setTool('ellipse'),
  t: () => setTool('text'),
};

export function initShortcuts() {
  window.addEventListener('keydown', (e) => {
    const ae = document.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return;
    const mod = e.ctrlKey || e.metaKey;

    if (mod && e.key.toLowerCase() === 'z' && e.shiftKey) { e.preventDefault(); redo(); return; }
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
    if (mod && e.key.toLowerCase() === 'c') { e.preventDefault(); copySelection(); return; }
    if (mod && e.key.toLowerCase() === 'x') { e.preventDefault(); cutSelection(); return; }
    if (mod && e.key.toLowerCase() === 'v') { e.preventDefault(); pasteClipboard(); return; }
    if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicateSelectionInPlace(); return; }
    if (mod && e.key.toLowerCase() === 'a') {
      e.preventDefault(); setSelection(state.objects.map((o) => o.id)); return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (state.selection.size) { e.preventDefault(); removeObjects([...state.selection]); } return;
    }
    if (e.key === 'Escape') { setSelection([]); return; }
    if (!mod && map[e.key.toLowerCase()]) { map[e.key.toLowerCase()](); }
  });
}
