/**
 * PNG / SVG / JSON export & JSON import & image import.
 */

import { state, invalidate, record, setSelection } from './store.js';
import { drawShape, makeObject, getBounds } from './shapes.js';

export function exportPNG() {
  const wrap = document.getElementById('canvas-wrap');
  const W = wrap.clientWidth, H = wrap.clientHeight;
  const c = document.createElement('canvas');
  c.width = W * 2; c.height = H * 2;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--canvas-bg').trim() || '#fff';
  ctx.fillRect(0, 0, W, H);
  ctx.translate(state.camera.x, state.camera.y);
  ctx.scale(state.camera.scale, state.camera.scale);
  state.objects.forEach((o) => drawShape(ctx, o));
  download(c.toDataURL('image/png'), 'lumen-draw.png');
}

export function exportSVG() {
  // Compute bounds of all objects
  if (!state.objects.length) return;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  state.objects.forEach((o) => {
    const b = getBounds(o);
    minX = Math.min(minX, b.x); minY = Math.min(minY, b.y);
    maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h);
  });
  const pad = 20;
  const w = maxX - minX + pad * 2, h = maxY - minY + pad * 2;
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${minX - pad} ${minY - pad} ${w} ${h}">`];
  state.objects.forEach((o) => parts.push(shapeToSVG(o)));
  parts.push('</svg>');
  download('data:image/svg+xml;utf8,' + encodeURIComponent(parts.join('')), 'lumen-draw.svg');
}

function shapeToSVG(o) {
  const st = `stroke="${o.stroke}" fill="${o.fill && o.fill !== 'transparent' ? o.fill : 'none'}" stroke-width="${o.strokeWidth || 2}" opacity="${o.opacity ?? 1}"`;
  const b = getBounds(o);
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const transform = o.rotation ? ` transform="rotate(${o.rotation * 180 / Math.PI} ${cx} ${cy})"` : '';
  switch (o.type) {
    case 'rectangle': return `<rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="${o.cornerRadius || 0}" ${st}${transform}/>`;
    case 'ellipse': return `<ellipse cx="${o.x + o.w / 2}" cy="${o.y + o.h / 2}" rx="${Math.abs(o.w / 2)}" ry="${Math.abs(o.h / 2)}" ${st}${transform}/>`;
    case 'line': return `<line x1="${o.x1}" y1="${o.y1}" x2="${o.x2}" y2="${o.y2}" ${st}/>`;
    case 'arrow': return `<line x1="${o.x1}" y1="${o.y1}" x2="${o.x2}" y2="${o.y2}" ${st}/>`;
    case 'triangle': return `<polygon points="${o.x + o.w / 2},${o.y} ${o.x + o.w},${o.y + o.h} ${o.x},${o.y + o.h}" ${st}${transform}/>`;
    case 'diamond': return `<polygon points="${o.x + o.w / 2},${o.y} ${o.x + o.w},${o.y + o.h / 2} ${o.x + o.w / 2},${o.y + o.h} ${o.x},${o.y + o.h / 2}" ${st}${transform}/>`;
    case 'path':
      if (!o.points?.length) return '';
      return `<polyline points="${o.points.map((p) => p.x + ',' + p.y).join(' ')}" fill="none" stroke="${o.stroke}" stroke-width="${o.strokeWidth || 2}" opacity="${o.opacity ?? 1}"/>`;
    case 'text': return `<text x="${o.x}" y="${o.y + (o.fontSize || 24)}" font-family="${o.fontFamily}" font-size="${o.fontSize || 24}" fill="${o.stroke}"${transform}>${escapeXml(o.text || '')}</text>`;
    case 'image': return `<image x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" href="${o.src}"${transform}/>`;
    default: return '';
  }
}
function escapeXml(s) { return String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c])); }

export function exportJSON() {
  const objs = state.objects.map((o) => { const { _img, ...rest } = o; return rest; });
  download('data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({ version: 1, objects: objs }, null, 2)), 'lumen-draw.json');
}

export function importJSON(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!Array.isArray(data.objects)) throw new Error('Invalid file');
      state.objects = data.objects;
      setSelection([]);
      record('Load JSON');
      invalidate();
    } catch (e) { alert('Could not load file: ' + e.message); }
  };
  reader.readAsText(file);
}

export function importImage(file) {
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const wrap = document.getElementById('canvas-wrap');
      const cx = (wrap.clientWidth / 2 - state.camera.x) / state.camera.scale;
      const cy = (wrap.clientHeight / 2 - state.camera.y) / state.camera.scale;
      const maxSide = 400;
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const w = img.width * scale, h = img.height * scale;
      const obj = makeObject('image', {
        x: cx - w / 2, y: cy - h / 2, w, h, src: reader.result,
        stroke: 'transparent', fill: 'transparent', strokeWidth: 0,
      });
      obj._img = img;
      state.objects.push(obj);
      setSelection([obj.id]);
      record('Import image');
      invalidate();
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function download(url, name) {
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
}
