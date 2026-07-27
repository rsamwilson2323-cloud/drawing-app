/**
 * App bootstrap: wire toolbar, top actions, initialize modules.
 */

import { state, invalidate } from './store.js';
import { initCanvas, render } from './canvas.js';
import { initInput } from './input.js';
import { initPanels } from './panels.js';
import { initHistory, undo, redo, clearHistory } from './history.js';
import { initShortcuts } from './shortcuts.js';
import { setTool } from './tools.js';
import { exportPNG, exportSVG, exportJSON, importJSON, importImage } from './export.js';

function boot() {
  initCanvas();
  initInput();
  initPanels();
  initShortcuts();
  initHistory();

  // Tool buttons
  document.querySelectorAll('.tool').forEach((btn) => {
    btn.addEventListener('click', () => setTool(btn.dataset.tool));
  });

  // Top-bar actions
  document.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => handleAction(btn.dataset.action));
  });

  document.getElementById('file-input').addEventListener('change', (e) => {
    if (e.target.files[0]) importImage(e.target.files[0]);
    e.target.value = '';
  });
  document.getElementById('json-input').addEventListener('change', (e) => {
    if (e.target.files[0]) importJSON(e.target.files[0]);
    e.target.value = '';
  });

  render();
}

function handleAction(a) {
  switch (a) {
    case 'undo': return undo();
    case 'redo': return redo();
    case 'clear-history': return clearHistory();
    case 'zoom-in': return zoomBy(1.2);
    case 'zoom-out': return zoomBy(1 / 1.2);
    case 'zoom-fit': return resetView();
    case 'toggle-theme': {
      const cur = document.body.dataset.theme || 'dark';
      document.body.dataset.theme = cur === 'dark' ? 'light' : 'dark';
      render();
      return;
    }
    case 'import-image': return document.getElementById('file-input').click();
    case 'import-json': return document.getElementById('json-input').click();
    case 'export-png': return exportPNG();
    case 'export-svg': return exportSVG();
    case 'export-json': return exportJSON();
  }
}

function zoomBy(factor) {
  const wrap = document.getElementById('canvas-wrap');
  const cx = wrap.clientWidth / 2, cy = wrap.clientHeight / 2;
  const oldScale = state.camera.scale;
  const newScale = Math.max(0.1, Math.min(8, oldScale * factor));
  state.camera.x = cx - (cx - state.camera.x) * (newScale / oldScale);
  state.camera.y = cy - (cy - state.camera.y) * (newScale / oldScale);
  state.camera.scale = newScale;
  render();
}
function resetView() {
  state.camera.x = 0; state.camera.y = 0; state.camera.scale = 1; render();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
