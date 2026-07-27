/**
 * Right-click context menu.
 */

import { state, setSelection, removeObjects, moveInStack, record } from './store.js';
import { duplicateSelectionInPlace } from './input.js';
import { copySelection, pasteClipboard } from './clipboard.js';
import { render } from './canvas.js';

const items = [
  { label: 'Copy',            fn: () => copySelection(),                 sel: true },
  { label: 'Paste',           fn: () => pasteClipboard(),                sel: false },
  { label: 'Duplicate',       fn: () => duplicateSelectionInPlace(),     sel: true },
  { label: 'Delete',          fn: () => removeObjects([...state.selection]), sel: true, divide: true },
  { label: 'Bring to Front',  fn: () => forEachSel((id) => moveInStack(id, 'front')),    sel: true },
  { label: 'Bring Forward',   fn: () => forEachSel((id) => moveInStack(id, 'forward')),  sel: true },
  { label: 'Send Backward',   fn: () => forEachSel((id) => moveInStack(id, 'backward')), sel: true },
  { label: 'Send to Back',    fn: () => forEachSel((id) => moveInStack(id, 'back')),     sel: true, divide: true },
  { label: 'Lock / Unlock',   fn: () => toggleLock(), sel: true },
  { label: 'Hide / Show',     fn: () => toggleVis(),  sel: true },
  { label: 'Rename…',         fn: () => renameSel(),  sel: true },
];

function forEachSel(fn) { [...state.selection].forEach(fn); }
function toggleLock() { state.objects.forEach((o) => { if (state.selection.has(o.id)) o.locked = !o.locked; }); record('Lock'); }
function toggleVis()  { state.objects.forEach((o) => { if (state.selection.has(o.id)) o.visible = !o.visible; }); record('Visibility'); render(); }
function renameSel() {
  const first = state.objects.find((o) => state.selection.has(o.id));
  if (!first) return;
  const n = prompt('Rename:', first.name || first.type);
  if (n !== null) { first.name = n.trim() || first.type; record('Rename'); }
}

export function showContextMenu(x, y) {
  const menu = document.getElementById('context-menu');
  const hasSel = state.selection.size > 0;
  menu.innerHTML = '';
  items.forEach((it) => {
    if (it.sel && !hasSel) return;
    const b = document.createElement('button');
    b.textContent = it.label;
    b.onclick = () => { it.fn(); hideContextMenu(); };
    menu.appendChild(b);
    if (it.divide) { const d = document.createElement('div'); d.className = 'divider'; menu.appendChild(d); }
  });
  menu.style.left = x + 'px';
  menu.style.top = y + 'px';
  menu.hidden = false;
}

export function hideContextMenu() {
  document.getElementById('context-menu').hidden = true;
}

// Global dismissers: Escape key, outside mousedown, scroll/resize/blur.
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideContextMenu(); }, true);
  window.addEventListener('mousedown', (e) => {
    const menu = document.getElementById('context-menu');
    if (menu && !menu.hidden && !menu.contains(e.target)) hideContextMenu();
  }, true);
  window.addEventListener('blur', () => hideContextMenu());
  window.addEventListener('resize', () => hideContextMenu());
  window.addEventListener('wheel', () => hideContextMenu(), true);
}
