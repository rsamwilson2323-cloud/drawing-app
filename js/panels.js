/**
 * Layers panel + History panel + Properties panel renderers.
 */

import { state, on, invalidate, setSelection, removeObjects, moveInStack, record } from './store.js';
import { getBounds, getCenter, translateObject } from './shapes.js';
import { history, undo, redo, jumpTo, deleteEntry, renameEntry } from './history.js';
import { render } from './canvas.js';
import { setDefault } from './input.js';

export function initPanels() {
  on('panels', renderAll);
  on('render', renderAll);
  document.getElementById('layers-list').addEventListener('dragover', (e) => e.preventDefault());
  renderAll();
}

function renderAll() {
  renderLayers();
  renderHistory();
  renderProperties();
}

/* ---------- Layers (each object = one layer) ---------- */

function renderLayers() {
  const list = document.getElementById('layers-list');
  list.innerHTML = '';
  // Top-most first
  for (let i = state.objects.length - 1; i >= 0; i--) {
    const o = state.objects[i];
    const li = document.createElement('li');
    li.draggable = true;
    li.dataset.id = o.id;
    if (state.selection.has(o.id)) li.classList.add('active');
    li.innerHTML = `
      <button class="icon-btn" data-a="vis" title="Show/Hide">${o.visible ? '👁' : '🚫'}</button>
      <button class="icon-btn" data-a="lock" title="Lock">${o.locked ? '🔒' : '🔓'}</button>
      <span class="name" title="Double-click to rename">${escapeHtml(o.name || o.type)}</span>
      <button class="icon-btn" data-a="dup" title="Duplicate">⎘</button>
      <button class="icon-btn" data-a="del" title="Delete">✕</button>
    `;
    li.addEventListener('click', (e) => {
      if (e.target.dataset.a) return;
      setSelection(e.shiftKey ? [...state.selection, o.id] : [o.id]);
    });
    li.querySelector('.name').addEventListener('dblclick', (e) => {
      e.stopPropagation();
      const n = prompt('Rename object:', o.name || o.type);
      if (n !== null) { o.name = n.trim() || o.type; record('Rename'); invalidate(); }
    });
    li.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', o.id); });
    li.addEventListener('drop', (e) => {
      e.preventDefault();
      const draggedId = e.dataTransfer.getData('text/plain');
      const from = state.objects.findIndex((x) => x.id === draggedId);
      const to = state.objects.findIndex((x) => x.id === o.id);
      if (from < 0 || to < 0 || from === to) return;
      const [it] = state.objects.splice(from, 1);
      state.objects.splice(to, 0, it);
      record('Reorder');
      invalidate();
    });
    li.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const a = b.dataset.a;
        if (a === 'vis') { o.visible = !o.visible; record('Toggle visibility'); invalidate(); }
        if (a === 'lock') { o.locked = !o.locked; record('Toggle lock'); invalidate(); }
        if (a === 'del') { removeObjects([o.id]); }
        if (a === 'dup') { duplicateOne(o); }
      });
    });
    list.appendChild(li);
  }
}

function duplicateOne(o) {
  const clone = JSON.parse(JSON.stringify({ ...o, _img: undefined }));
  clone.id = crypto.randomUUID?.() || Math.random().toString(36).slice(2);
  translateObject(clone, 12, 12);
  state.objects.push(clone);
  setSelection([clone.id]);
  record('Duplicate');
}

/* ---------- History ---------- */

function renderHistory() {
  const list = document.getElementById('history-list');
  list.innerHTML = '';
  for (let i = history.entries.length - 1; i >= 0; i--) {
    const h = history.entries[i];
    const li = document.createElement('li');
    if (i === history.current) li.classList.add('active');
    const t = new Date(h.time);
    li.innerHTML = `
      <span class="name">${escapeHtml(h.label)} <span class="muted">${t.toLocaleTimeString()}</span></span>
      <button class="icon-btn" data-a="rename" title="Rename">✎</button>
      <button class="icon-btn" data-a="del" title="Delete step">✕</button>
    `;
    li.addEventListener('click', (e) => { if (!e.target.dataset.a) jumpTo(i); });
    li.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (b.dataset.a === 'rename') {
          const n = prompt('Label:', h.label); if (n !== null) renameEntry(i, n.trim() || h.label);
        }
        if (b.dataset.a === 'del') deleteEntry(i);
      });
    });
    list.appendChild(li);
  }
}

/* ---------- Properties ---------- */

function renderProperties() {
  const panel = document.getElementById('properties');
  const count = document.getElementById('prop-count');
  const sel = state.objects.filter((o) => state.selection.has(o.id));
  count.textContent = sel.length ? `${sel.length} selected` : '';
  panel.innerHTML = '';

  if (sel.length === 0) {
    panel.innerHTML = `
      <div class="row full">
        <label>Stroke</label>
        <input type="color" data-def="stroke" value="#111827" />
      </div>
      <div class="row full">
        <label>Fill</label>
        <input type="color" data-def="fill" value="#4f8cff" />
      </div>
      <div class="row full">
        <label>Stroke Width</label>
        <input type="range" min="1" max="40" step="1" data-def="strokeWidth" value="2" />
      </div>
      <div class="placeholder">Select an object to edit its properties</div>
    `;
    panel.querySelectorAll('[data-def]').forEach((input) => {
      input.addEventListener('input', (e) => {
        let v = e.target.value;
        if (e.target.type === 'range') v = parseFloat(v);
        setDefault(input.dataset.def, v);
      });
    });
    return;
  }

  const o = sel[0];
  const b = getBounds(o);
  const rows = [];
  rows.push(row('Name', `<input type="text" data-prop="name" value="${escapeAttr(o.name || o.type)}" />`, true));
  rows.push(row('X', `<input type="number" data-geom="x" value="${Math.round(b.x)}" />`));
  rows.push(row('Y', `<input type="number" data-geom="y" value="${Math.round(b.y)}" />`));
  rows.push(row('W', `<input type="number" data-geom="w" value="${Math.round(b.w)}" min="1" />`));
  rows.push(row('H', `<input type="number" data-geom="h" value="${Math.round(b.h)}" min="1" />`));
  rows.push(row('Rotation°', `<input type="number" data-prop="rotation" step="1" value="${Math.round((o.rotation || 0) * 180 / Math.PI)}" />`));
  rows.push(row('Opacity', `<input type="range" min="0" max="1" step="0.01" data-prop="opacity" value="${o.opacity ?? 1}" />`));
  rows.push(row('Stroke', `<input type="color" data-prop="stroke" value="${toHex(o.stroke)}" />`));
  if (['rectangle', 'ellipse', 'triangle', 'diamond', 'star', 'heart'].includes(o.type))
    rows.push(row('Fill', `<input type="color" data-prop="fill" value="${toHex(o.fill === 'transparent' ? '#ffffff' : o.fill)}" />`));
  rows.push(row('Stroke Width', `<input type="range" min="1" max="40" step="1" data-prop="strokeWidth" value="${o.strokeWidth || 2}" />`));
  if (o.type === 'rectangle')
    rows.push(row('Corner Radius', `<input type="number" min="0" max="200" data-prop="cornerRadius" value="${o.cornerRadius || 0}" />`));
  if (o.type === 'text') {
    rows.push(row('Text', `<input type="text" data-prop="text" value="${escapeAttr(o.text || '')}" />`, true));
    rows.push(row('Font Size', `<input type="number" min="6" data-prop="fontSize" value="${o.fontSize || 24}" />`));
  }
  panel.innerHTML = rows.join('');

  panel.querySelectorAll('[data-prop]').forEach((input) => {
    input.addEventListener('input', (e) => {
      const key = input.dataset.prop;
      let v = e.target.value;
      if (input.type === 'number' || input.type === 'range') v = parseFloat(v) || 0;
      if (key === 'rotation') v = (parseFloat(v) || 0) * Math.PI / 180;
      o[key] = v; o.updatedAt = Date.now();
      render();
    });
    input.addEventListener('change', () => record('Edit property'));
  });
  panel.querySelectorAll('[data-geom]').forEach((input) => {
    input.addEventListener('change', () => {
      const key = input.dataset.geom;
      const cur = getBounds(o);
      const target = { ...cur, [key]: parseFloat(input.value) || 0 };
      import('./shapes.js').then((m) => { m.scaleObject(o, cur, target); record('Edit geometry'); render(); });
    });
  });
}

function row(label, control, full = false) {
  return `<div class="row${full ? ' full' : ''}"><label>${label}</label>${control}</div>`;
}

function toHex(c) {
  if (!c || c === 'transparent') return '#000000';
  if (c.startsWith('#')) return c;
  return '#000000';
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function escapeAttr(s) { return escapeHtml(s); }
