// The ringing room, drawn from where you stand. Units are metres. x is right, y is away from you, z is up.
const EYE = { x: 0.3, z: 1.45 }, RING = 1.75, BACK = 2.4, CEIL = 4.3, WALL = 2.5, SIDE = 2.9;
const INK = '#17201c', WALLC = '#e8b23f', SHADE = '#c98d25', DADO = '#1f5a50', FLOOR = '#6b3f2a', RED = '#c22f2a', BLUE = '#2456b8', WOOL = '#f6f1e6';
const FONT = 'Cabin, "Gill Sans", "Trebuchet MS", sans-serif';

// A bell swings a full circle. It rests mouth up, falls, and rises to rest again.
// This is the exact motion of a pendulum let go at the top, cut to one swing of 2 x HALF seconds.
export const HALF = 0.48;
const W = 5.4, gd = (x) => 4 * Math.atan(Math.exp(x)) - Math.PI;
export const swing = (since) => { const x = Math.max(0, Math.min(2 * HALF, since)); return Math.PI * gd(W * (x - HALF)) / gd(W * HALF); };
// Height of the middle of the sally. The rope leaves the wheel, then winds round it, so the sally dips and then climbs.
export const sallyHeight = (angle) => { const a = angle + 2.35; return 0.95 + 0.26 * Math.sqrt(a * a + 0.03); };

export class Chamber {
  constructor(canvas) { this.canvas = canvas; this.g = canvas.getContext('2d'); this.wool = this.knit(false); this.mine = this.knit(true); this.boards = 0; }

  knit(mine) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 72; c.height = 480;
    const bands = mine ? [WOOL, RED] : [RED, WOOL, BLUE];
    let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 5200; i++) {
      const y = 8 + rnd() * 464, end = Math.min(1, (y - 4) / 26, (476 - y) / 26), half = 25 * Math.sqrt(Math.max(0.05, end)), x = 36 + (rnd() * 2 - 1) * half;
      g.strokeStyle = bands[Math.floor((y + (x - 36) * 0.55 + 600) / 40) % bands.length]; g.lineWidth = 3; g.globalAlpha = 0.9;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x - 36) * 0.22 + (rnd() - 0.5) * 5, y + 7 + rnd() * 5); g.stroke();
    }
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 1;
    const s = g.createLinearGradient(0, 0, 72, 0); s.addColorStop(0, 'rgba(255,240,200,.28)'); s.addColorStop(0.45, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(25,10,20,.5)');
    g.fillStyle = s; g.fillRect(0, 0, 72, 480);
    return c;
  }

  size() {
    const box = this.canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    this.w = box.width; this.h = box.height; this.canvas.width = Math.round(this.w * d); this.canvas.height = Math.round(this.h * d); this.d = d;
    // Every rope must be in the picture, because you may have to follow any of them.
    this.f = Math.min(this.h * 1.08, (this.w / 2 - Math.min(50, this.w * 0.075)) / 0.56); this.cx = this.w * 0.5; this.cy = this.h * 0.52;
    this.room = null;
  }
  at(x, y, z) { const depth = y + RING + BACK, k = this.f / depth; return { x: this.cx + (x - EYE.x) * k, y: this.cy - (z - EYE.z) * k, k }; }

  // Clockwise from above, so the next bell stands on your left.
  spot(bell, me, bells) { const a = 2 * Math.PI * ((bell - me + bells) % bells) / bells; return { x: -Math.sin(a) * RING, y: -Math.cos(a) * RING }; }

  poly(g, fill, pts) { g.fillStyle = fill; g.beginPath(); pts.forEach((p, i) => { const q = this.at(...p); i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); }); g.closePath(); g.fill(); }

  paint() {
    const c = this.room = document.createElement('canvas'); c.width = this.canvas.width; c.height = this.canvas.height;
    const g = c.getContext('2d'); g.scale(this.d, this.d);
    const N = -RING - BACK + 0.35, B = WALL, S = SIDE, D = 1.15;
    g.fillStyle = SHADE; g.fillRect(0, 0, this.w, this.h);
    this.poly(g, '#4a2a1d', [[-S, N, CEIL], [S, N, CEIL], [S, B, CEIL], [-S, B, CEIL]]);
    for (let y = -3; y < B; y += 0.95) this.poly(g, '#33190f', [[-S, y, CEIL], [S, y, CEIL], [S, y + 0.28, CEIL], [-S, y + 0.28, CEIL]]);
    this.poly(g, SHADE, [[-S, N, 0], [-S, B, 0], [-S, B, CEIL], [-S, N, CEIL]]);
    this.poly(g, '#dda535', [[S, N, 0], [S, B, 0], [S, B, CEIL], [S, N, CEIL]]);
    this.poly(g, WALLC, [[-S, B, 0], [S, B, 0], [S, B, CEIL], [-S, B, CEIL]]);
    // Evening light through the window on the left, across the far wall
    this.poly(g, '#f7cf6b', [[0.75, B, 1.75], [1.75, B, 1.5], [2.25, B, 3.35], [1.75, B, 3.95], [1.2, B, 3.6]]);
    // Painted boards round the lower wall
    this.poly(g, '#174840', [[-S, N, 0], [-S, B, 0], [-S, B, D], [-S, N, D]]);
    this.poly(g, '#25695d', [[S, N, 0], [S, B, 0], [S, B, D], [S, N, D]]);
    this.poly(g, DADO, [[-S, B, 0], [S, B, 0], [S, B, D], [-S, B, D]]);
    for (let x = -S; x < S; x += 0.35) this.poly(g, '#194d44', [[x, B, 0], [x + 0.025, B, 0], [x + 0.025, B, D], [x, B, D]]);
    this.poly(g, '#e9dcc0', [[-S, B, D], [S, B, D], [S, B, D + 0.06], [-S, B, D + 0.06]]);
    this.poly(g, '#b9a988', [[-S, N, D], [-S, B, D], [-S, B, D + 0.06], [-S, N, D + 0.06]]);
    this.poly(g, '#d8caa9', [[S, N, D], [S, B, D], [S, B, D + 0.06], [S, N, D + 0.06]]);
    // Window: a pointed arch in the left wall
    const arch = (grow, cut) => { const p = [], y0 = -0.35 - grow, y1 = 0.75 + grow, m = 0.2; p.push([-S + cut, y0, 1.7 - grow]); for (let i = 0; i <= 8; i++) { const u = i / 8; p.push([-S + cut, y0 + (m - y0) * (1 - Math.cos(u * 1.57)), 2.75 + (0.75 + grow) * Math.sin(u * 1.57)]); } for (let i = 8; i >= 0; i--) { const u = i / 8; p.push([-S + cut, y1 + (m - y1) * (1 - Math.cos(u * 1.57)), 2.75 + (0.75 + grow) * Math.sin(u * 1.57)]); } p.push([-S + cut, y1, 1.7 - grow]); return p; };
    this.poly(g, '#f0c661', arch(0.12, 0)); this.poly(g, '#fff3cf', arch(0, 0));
    this.poly(g, '#8a6a2c', [[-S, 0.17, 1.7], [-S, 0.23, 1.7], [-S, 0.23, 3.48], [-S, 0.17, 3.48]]);
    for (const z of [2.2, 2.7]) this.poly(g, '#8a6a2c', [[-S, -0.35, z], [-S, 0.75, z], [-S, 0.75, z + 0.05], [-S, -0.35, z + 0.05]]);
    // Floor boards, then the round mat
    this.poly(g, FLOOR, [[-S, N, 0], [S, N, 0], [S, B, 0], [-S, B, 0]]);
    for (let x = -S; x < S; x += 0.5) this.poly(g, '#55301f', [[x, N, 0], [x + 0.03, N, 0], [x + 0.03, B, 0], [x, B, 0]]);
    const ring = (r) => Array.from({ length: 60 }, (_, i) => [Math.cos(i / 60 * 2 * Math.PI) * r, Math.max(N, Math.sin(i / 60 * 2 * Math.PI) * r), 0]);
    this.poly(g, '#8f221f', ring(2.25)); this.poly(g, RED, ring(2.12)); this.poly(g, '#d5483d', ring(1.2)); this.poly(g, RED, ring(1.12));
    // One board on the wall for each method you have rung well. An empty wall keeps its hooks.
    for (let i = 0; i < 10; i++) {
      const col = i % 5, row = Math.floor(i / 5), x = -2.62 + col * 1.08, z = 3.42 - row * 1.02, w = 0.86, h = 0.8;
      if (i >= this.boards) { this.poly(g, '#8a6a2c', [[x + w / 2 - 0.02, B, z + 0.02], [x + w / 2 + 0.02, B, z + 0.02], [x + w / 2 + 0.02, B, z - 0.05], [x + w / 2 - 0.02, B, z - 0.05]]); continue; }
      this.poly(g, 'rgba(90,50,0,.35)', [[x + 0.05, B, z - 0.05], [x + w + 0.05, B, z - 0.05], [x + w + 0.05, B, z - h - 0.05], [x + 0.05, B, z - h - 0.05]]);
      this.poly(g, '#0f1613', [[x, B, z], [x + w, B, z], [x + w, B, z - h], [x, B, z - h]]);
      [0.5, 0.7, 0.6, 0.66, 0.5, 0.6].forEach((l, k) => this.poly(g, k ? '#b9b6a6' : '#f3efe2', [[x + (w - w * l) / 2, B, z - 0.12 - k * 0.1], [x + (w + w * l) / 2, B, z - 0.12 - k * 0.1], [x + (w + w * l) / 2, B, z - 0.15 - k * 0.1 - (k ? 0 : 0.03)], [x + (w - w * l) / 2, B, z - 0.15 - k * 0.1 - (k ? 0 : 0.03)]]));
    }
  }

  // `angles[b]` is the swing of bell b. `follow` is the bell to watch, or null.
  draw({ bells, me, angles, follow = null, glow = {} }) {
    if (!this.w) return;
    if (!this.room) this.paint();
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.room, 0, 0); g.scale(this.d, this.d);
    const order = Array.from({ length: bells }, (_, i) => i + 1).map((b) => ({ b, ...this.spot(b, me, bells) })).sort((a, c) => c.y - a.y);
    for (const { b, x, y } of order) if (b !== me) this.stand(g, b, x, y, b === follow);
    for (const { b, x, y } of order) this.rope(g, x, y, angles[b] ?? -Math.PI, b === me, b === follow, glow[b] || 0, b);
  }

  stand(g, b, x, y, on) {
    const p = this.at(x, y + 0.1, 0), q = (dx, dy, dz) => [x + dx, y + dy, dz];
    this.poly(g, 'rgba(40,0,0,.35)', [q(-0.25, 0, 0), q(0.42, 0.05, 0), q(0.42, 0.4, 0), q(-0.25, 0.4, 0)]);
    this.poly(g, on ? '#fff' : '#cfa267', [q(-0.25, 0, 0.27), q(0.25, 0, 0.27), q(0.25, 0.35, 0.27), q(-0.25, 0.35, 0.27)]);
    this.poly(g, on ? WOOL : '#8f6335', [q(-0.25, 0, 0), q(0.25, 0, 0), q(0.25, 0, 0.27), q(-0.25, 0, 0.27)]);
    const c = this.at(x - 0.12, y, 0.13); g.fillStyle = on ? RED : '#fff6e0'; g.font = `700 ${Math.max(13, c.k * 0.23)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b, c.x, c.y + 1);
  }

  rope(g, x, y, angle, mine, watch, glow, b) {
    const mid = sallyHeight(angle), long = 0.72, top = this.at(x, y, CEIL), a = this.at(x, y, mid + long / 2), z = this.at(x, y, mid - long / 2), k = a.k, w = 0.115 * k;
    const line = (color, wide) => { g.strokeStyle = color; g.lineWidth = wide; };
    const low = mid - long / 2, end = 1.3, loop = Math.max(0.06, (low + end - 2.05) / 2), bottom = this.at(x, y, loop), hand = this.at(x + 0.1, y, end);
    g.lineCap = 'round';
    if (watch) { g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(a.x, (a.y + z.y) / 2, w * 0.95, (z.y - a.y) * 0.56, 0, 0, 7); g.fill(); }
    for (const [color, wide] of [['#5d4a30', 0.034 * k], ['#e6d6b0', 0.02 * k]]) {
      line(color, wide); g.beginPath(); g.moveTo(top.x, Math.min(top.y, a.y)); g.lineTo(a.x, a.y); g.moveTo(z.x, z.y);
      if (low - end > 2) g.lineTo(z.x, bottom.y);
      else g.bezierCurveTo(z.x, bottom.y + (bottom.y - z.y) * 0.12, hand.x, bottom.y + (bottom.y - hand.y) * 0.12, hand.x, Math.min(hand.y, bottom.y));
      g.stroke();
    }
    g.drawImage(mine ? this.mine : this.wool, a.x - w / 2 * 1.44, a.y, w * 1.44, z.y - a.y);
    if (glow > 0) { g.globalAlpha = glow; g.strokeStyle = '#fff'; g.lineWidth = 0.02 * k; g.beginPath(); g.ellipse(a.x, (a.y + z.y) / 2, w * (1.6 - glow * 0.6), (z.y - a.y) * (0.78 - glow * 0.2), 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (mine || watch) {
      const s = mine ? `Yours, ${b}` : `Follow ${b}`, fs = mine ? 17 : 15; g.font = `700 ${fs}px ${FONT}`; const tw = g.measureText(s).width + 18;
      const bx = Math.max(4, Math.min(this.w - tw - 4, a.x - tw / 2)), by = mine ? this.h - 38 : this.at(x, y, 0.62).y;
      g.fillStyle = mine ? '#fff' : INK; g.beginPath(); g.roundRect(bx, by, tw, 28, 4); g.fill(); g.fillStyle = mine ? INK : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, bx + tw / 2, by + 15);
    }
  }
}
