/**
 * Inline text editing.
 */

import { state, record, setSelection } from './store.js';
import { makeObject } from './shapes.js';
import { toScreen, render } from './canvas.js';
import { currentDefaults } from './input.js';

export function createTextAt(pt) {
  const d = currentDefaults();
  const obj = makeObject('text', {
    stroke: d.stroke, fill: 'transparent', strokeWidth: 1,
    x: pt.x, y: pt.y, text: '', fontSize: 24, fontFamily: 'Inter, sans-serif',
  });
  state.objects.push(obj);
  setSelection([obj.id]);
  openTextEditor(obj, true);
}

export function openTextEditor(obj, isNew = false) {
  const ta = document.getElementById('text-editor');
  const s = toScreen(obj.x, obj.y);
  ta.style.left = s.x + 'px';
  ta.style.top = s.y + 'px';
  ta.style.fontSize = (obj.fontSize * state.camera.scale) + 'px';
  ta.style.fontFamily = obj.fontFamily || 'Inter, sans-serif';
  ta.style.color = obj.stroke;
  ta.style.minWidth = '80px';
  ta.style.height = 'auto';
  ta.value = obj.text || '';
  ta.hidden = false;
  ta.focus();
  ta.select();

  const commit = () => {
    obj.text = ta.value;
    ta.hidden = true;
    ta.removeEventListener('blur', commit);
    ta.removeEventListener('keydown', onKey);
    if (isNew && !obj.text) {
      state.objects = state.objects.filter((o) => o.id !== obj.id);
    }
    record(isNew ? 'Create text' : 'Edit text');
    render();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') { ta.value = obj.text || ''; commit(); }
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); commit(); }
  };
  ta.addEventListener('blur', commit);
  ta.addEventListener('keydown', onKey);
}
