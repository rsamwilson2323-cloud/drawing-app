/**
 * Tool state + factory for new objects during draw.
 */

import { state, invalidate } from './store.js';
import { makeObject } from './shapes.js';

export function setTool(name) {
  state.tool = name;
  document.querySelectorAll('.tool').forEach((el) => el.classList.toggle('active', el.dataset.tool === name));
  document.body.style.cursor = { hand: 'grab', select: 'default', text: 'text' }[name] || 'crosshair';
  invalidate();
}

/** Return a fresh draft object for the currently active drawing tool. */
export function beginDraft(tool, pt, defaults) {
  const base = { stroke: defaults.stroke, fill: defaults.fill, strokeWidth: defaults.strokeWidth, opacity: 1 };
  switch (tool) {
    case 'pencil':
    case 'brush':
    case 'eraser': return makeObject('path', {
      ...base,
      stroke: tool === 'eraser' ? getComputedStyle(document.body).getPropertyValue('--canvas-bg').trim() || '#fff' : base.stroke,
      strokeWidth: tool === 'brush' ? base.strokeWidth * 3 : tool === 'eraser' ? base.strokeWidth * 6 : base.strokeWidth,
      points: [{ x: pt.x, y: pt.y }],
      brush: tool,
    });
    case 'line':
    case 'arrow': return makeObject(tool, { ...base, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
    case 'rectangle':
    case 'ellipse':
    case 'triangle':
    case 'diamond':
    case 'star':
    case 'heart': return makeObject(tool, { ...base, x: pt.x, y: pt.y, w: 1, h: 1 });
    case 'text': return makeObject('text', {
      ...base, stroke: base.stroke, fill: 'transparent',
      x: pt.x, y: pt.y, text: 'Text', fontSize: 24, fontFamily: 'Inter, sans-serif',
    });
    default: return null;
  }
}

export function updateDraft(draft, pt, shift) {
  if (!draft) return;
  if (draft.type === 'path') { draft.points.push({ x: pt.x, y: pt.y }); return; }
  if (draft.type === 'line' || draft.type === 'arrow') {
    draft.x2 = pt.x; draft.y2 = pt.y;
    if (shift) {
      const dx = draft.x2 - draft.x1, dy = draft.y2 - draft.y1;
      if (Math.abs(dx) > Math.abs(dy)) draft.y2 = draft.y1;
      else draft.x2 = draft.x1;
    }
    return;
  }
  // rect-like
  let w = pt.x - draft.x, h = pt.y - draft.y;
  if (shift) {
    const s = Math.max(Math.abs(w), Math.abs(h));
    w = (w < 0 ? -s : s); h = (h < 0 ? -s : s);
  }
  draft.w = w; draft.h = h;
  // normalize negative sizes so bounds stay sane while dragging preview
}

/** Normalize draft so w/h are positive after drawing. */
export function finalizeDraft(draft) {
  if (!draft) return draft;
  if ('w' in draft && 'h' in draft) {
    if (draft.w < 0) { draft.x += draft.w; draft.w = -draft.w; }
    if (draft.h < 0) { draft.y += draft.h; draft.h = -draft.h; }
    if (draft.w < 2 && draft.h < 2) return null;
  }
  return draft;
}
