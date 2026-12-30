// The rows on the board, and the long picture of a whole course.
import { SYMBOLS } from './changes.js';
const FONT = 'Cabin, "Gill Sans", "Trebuchet MS", sans-serif';
export const MINE = '#7db4ff', TREBLE = '#ff7a66', CHALK = '#f3efe2', DIM = '#8d988f';

export function fit(canvas) {
  const b = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(b.width * d) || canvas.height !== Math.round(b.height * d)) { canvas.width = Math.round(b.width * d); canvas.height = Math.round(b.height * d); }
  const g = canvas.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, b.width, b.height);
  return [g, b.width, b.height];
}

// Rows go down the board. The bar runs along the row that sounds now. Press when it reaches your number.
export function drawRows(canvas, { rows, bells, me, pos, blows, calls = [] }) {
  const [g, w, h] = fit(canvas), rh = Math.max(26, Math.min(36, h / 13)), col = Math.min(46, (w - 70) / bells), x0 = (w - col * bells) / 2 + col / 2, now = Math.floor(pos), frac = pos - now;
  const ease = frac < 0.85 ? 0 : ((frac - 0.85) / 0.15) ** 2 * (3 - 2 * (frac - 0.85) / 0.15);
  const y = (r) => h * 0.34 + (r - now - (pos < 0 ? 0 : ease)) * rh, x = (p) => x0 + (p - 1) * col;
  const from = Math.max(0, now - Math.ceil(h * 0.34 / rh) - 1), to = Math.min(rows.length - 1, now + Math.ceil(h * 0.66 / rh) + 1);
  const trail = (bell, color, wide) => { g.strokeStyle = color; g.lineWidth = wide; g.lineJoin = 'round'; g.beginPath(); for (let r = from; r <= to; r++) g.lineTo(x(rows[r].indexOf(bell) + 1), y(r)); g.stroke(); };
  g.fillStyle = 'rgba(243,239,226,.1)'; if (pos >= 0) g.fillRect(0, y(now) - rh / 2, w, rh);
  if (me !== 1) trail(1, 'rgba(255,122,102,.6)', 2);
  trail(me, MINE, 4);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let r = from; r <= to; r++) {
    g.globalAlpha = r < now ? 0.55 : 1;
    rows[r].forEach((b, i) => {
      const mine = b === me;
      if (mine) { g.fillStyle = MINE; g.beginPath(); g.arc(x(i + 1), y(r), rh * 0.42, 0, 7); g.fill(); }
      g.fillStyle = mine ? '#0b1a33' : b === 1 ? TREBLE : CHALK; g.font = `${mine ? 700 : 500} ${rh * 0.6}px ${FONT}`; g.fillText(SYMBOLS[b - 1], x(i + 1), y(r) + 1);
    });
    g.textAlign = 'right'; g.font = `500 13px ${FONT}`; g.fillStyle = DIM; if (r % 2 === 0) g.fillText('hand', x0 - col * 0.62, y(r) + 1); g.textAlign = 'center';
    const b = blows?.[r];
    if (b?.at != null) { const off = Math.max(-1.6, Math.min(1.6, b.error / (blows.unit || 0.3))); g.fillStyle = Math.abs(off) < 0.5 ? '#fff' : '#ffd23e'; g.fillRect(x(b.place + off) - 1.5, y(r) - rh * 0.48, 3, rh * 0.96); }
    else if (b?.missed) { g.strokeStyle = '#ffd23e'; g.lineWidth = 2; g.beginPath(); g.arc(x(b.place), y(r), rh * 0.48, 0, 7); g.stroke(); }
  }
  g.globalAlpha = 1;
  for (const c of calls) if (c.row >= now && c.row <= to && /!/.test(c.say)) { g.textAlign = 'left'; g.font = `700 14px ${FONT}`; g.fillStyle = '#ffd23e'; g.fillText(c.say, x0 + col * (bells - 0.4), y(c.row)); }
  if (now < 2 && blows) { g.globalAlpha = 1; g.fillStyle = CHALK; g.font = `500 16px ${FONT}`; g.textAlign = 'center'; ['The white bar shows who rings now.', 'Press when it reaches your blue number.'].forEach((s, i) => g.fillText(s, w / 2, Math.max(12, h * 0.1) + i * 22)); }
  if (pos >= 0 && pos < rows.length) { const bx = x(1 + frac * bells); g.fillStyle = '#fff'; g.fillRect(Math.min(bx, x(bells) + col * 0.6) - 1, y(now) - rh * 0.62, 2, rh * 1.24); }
}

// A whole course from left to right: your bell thick, the treble thin, the others faint.
export function drawCourse(canvas, rows, bells, me, bad = null) {
  const [g, w, h] = fit(canvas), px = 14, n = rows.length - 1, x = (r) => px + (w - 2 * px) * r / n, y = (p) => 14 + (h - 28) * p / (bells - 1);
  const css = getComputedStyle(canvas), ink = css.color;
  if (bad) for (const r of [bad.first, bad.again]) { g.fillStyle = 'rgba(194,47,42,.85)'; g.fillRect(x(r) - 2, 0, 4, h); }
  const path = (b, color, wide, alpha) => { g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = wide; g.lineJoin = 'round'; g.beginPath(); rows.forEach((row, r) => g.lineTo(x(r), y(row.indexOf(b)))); g.stroke(); g.globalAlpha = 1; };
  const slim = n > 400 ? 0.5 : 1;
  for (let b = 1; b <= bells; b++) if (b !== me && b !== 1) path(b, ink, 1 * slim, 0.28);
  if (me !== 1) path(1, '#a92520', 2 * slim, 1);
  path(me, '#143f97', 4.5 * slim, 1);
}

// How far each of your blows was from its moment. Above the line is early, below is late.
export function drawStrikes(canvas, blows, unit) {
  const [g, w, h] = fit(canvas), mid = h / 2, x = (i) => 8 + (w - 16) * (i + 0.5) / blows.length, s = (h / 2 - 8) / (1.5 * unit), r = Math.max(1.5, Math.min(4, w / blows.length / 2.4));
  g.fillStyle = 'rgba(243,239,226,.12)'; g.fillRect(0, mid - unit / 2 * s, w, unit * s);
  g.fillStyle = DIM; g.fillRect(0, mid - 0.5, w, 1);
  blows.forEach((b, i) => {
    if (b.at === null) { g.strokeStyle = '#ffd23e'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x(i) - 3, h - 9); g.lineTo(x(i) + 3, h - 3); g.moveTo(x(i) + 3, h - 9); g.lineTo(x(i) - 3, h - 3); g.stroke(); return; }
    g.fillStyle = Math.abs(b.error) < unit / 2 ? MINE : '#ffd23e'; g.beginPath(); g.arc(x(i), mid + Math.max(-1.5 * unit, Math.min(1.5 * unit, b.error)) * s, r, 0, 7); g.fill();
  });
}
