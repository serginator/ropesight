import { METHODS, parseNotation, course, truth, show, factorial, plan } from './changes.js';
import { piece, Ringer, report, follow, rowAt, length, due, rowStart } from './band.js';
import { Tower } from './bells.js';
import { Chamber, swing, HALF } from './chamber.js';
import { drawRows, drawCourse, drawStrikes } from './line.js';

const $ = (id) => document.getElementById(id);
const store = { get(k, or) { try { return JSON.parse(localStorage.getItem(`ropesight-${k}`)) ?? or; } catch { return or; } }, set(k, v) { try { localStorage.setItem(`ropesight-${k}`, JSON.stringify(v)); } catch { /* The page works without it. */ } } };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const chamber = new Chamber($('chamber'));
const rung = store.get('rung', {});
let tower = null, run = null, own = null, last = null;
const pick = { method: 'rounds', bell: 3, pace: '0.4', help: '2', lag: '0', ...store.get('pick', {}) };

const methodOf = (id) => (id === 'own' && own ? own : METHODS.find((m) => m.id === id) || METHODS[0]);
const unitOf = (m) => Number(pick.pace) * (m.bells > 6 ? 0.8 : 1);
const clock = (s) => (s < 90 ? `${Math.round(s)} seconds` : `${Math.round(s / 60)} minutes`);
const signed = (ms) => (Math.abs(ms) < 1 ? 'exactly on time' : `${Math.abs(Math.round(ms))} ms ${ms < 0 ? 'early' : 'late'}`);

// The board: choose what to ring
function list() {
  const all = own ? [...METHODS, own] : METHODS, box = $('methods'); box.textContent = '';
  for (const m of all) {
    const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('small');
    i.type = 'radio'; i.name = 'method'; i.value = m.id; i.id = `m-${m.id}`; i.checked = m.id === pick.method;
    s.textContent = rung[m.id] ? `best ${rung[m.id]} ms` : `${plan(m).rows.length - 1} rows`;
    l.append(i, m.name, s); box.append(l);
  }
  chamber.boards = METHODS.filter((m) => rung[m.id]).length; chamber.room = null;
  details();
}
function details() {
  const m = methodOf(pick.method), p = plan(m), sel = $('bell'), pc = piece(m, unitOf(m));
  sel.textContent = '';
  for (let b = 1; b <= p.bells; b++) sel.add(new Option(b === 1 ? '1, the treble' : b === p.bells ? `${b}, the tenor` : b, b));
  pick.bell = Math.min(Number(pick.bell) || 1, p.bells); sel.value = pick.bell;
  for (const k of ['pace', 'help', 'lag']) { $(k).value = pick[k]; if (!$(k).value) { $(k).selectedIndex = 0; pick[k] = $(k).value; } }
  $('hint').textContent = m.hint + (p.cover ? ` Bell ${p.bells} always rings last.` : '');
  $('long').textContent = clock(length(pc));
}
$('choose').addEventListener('change', (e) => {
  if (e.target.name === 'method') pick.method = e.target.value; else pick[e.target.id] = e.target.value;
  if (pick.method !== 'own') store.set('pick', pick);
  details();
});
const face = (id) => { for (const f of ['choose', 'live', 'done']) $(f).hidden = f !== id; document.body.classList.toggle('ringing', id === 'live'); chamber.size(); };

// Ringing
const LEAD = 3.4;
function start(listen) {
  try { tower ??= new Tower(); } catch { $('hint').textContent = 'This browser cannot play sound, so the bells cannot ring.'; return; }
  tower.ctx.resume();
  const m = methodOf(pick.method), pc = piece(m, unitOf(m)), me = Number(pick.bell);
  tower.hang(pc.bells);
  run = { m, pc, me, listen, help: listen ? 2 : Number(pick.help), lag: Number(pick.lag), t0: tower.ctx.currentTime + LEAD, queue: 0, ringer: new Ringer(pc, me), press: [], times: strikes(pc, me, listen), said: null };
  run.ringer.blows.unit = pc.unit;
  $('nowname').textContent = m.name;
  $('rows').hidden = run.help < 2; $('blind').hidden = run.help === 2;
  $('blind').textContent = run.help ? 'The rows are hidden. Watch the rope that has the light round it.' : 'The rows are hidden, and nobody points at a rope. Good luck.';
  $('count').textContent = '';
  $('tell').innerHTML = `<span>${listen ? 'Watch bell ' + me + ' and listen' : matchMedia('(pointer:coarse)').matches ? 'Tap anywhere here to ring your bell' : 'Press the space bar, or click here, to ring your bell'}</span>`;
  face('live'); $('room').focus({ preventScroll: true }); scrollTo(0, 0);
  run.timer = setInterval(feed, 25); feed();
}
// The moments when each of the other bells sounds, as one list in order.
function strikes(pc, me, listen) {
  const all = [];
  pc.rows.forEach((row, r) => row.forEach((b, i) => { if (listen || b !== me) all.push({ b, r, t: due(pc, r, i + 1) }); }));
  return all;
}
const pan = (b) => { const s = chamber.spot(b, run.me, run.pc.bells); return s.x / 3; };
const heard = () => tower.ctx.currentTime - tower.lag() - run.t0;
function feed() {
  if (!run) return;
  const now = tower.ctx.currentTime - run.t0;
  while (run.queue < run.times.length && run.times[run.queue].t < now + 0.25) { const s = run.times[run.queue++]; tower.ring(s.b, run.t0 + s.t, { pan: pan(s.b), loud: 0.8 }); }
  const t = heard();
  if (!run.listen) run.ringer.settle(t - run.lag);
  if (t > length(run.pc) + 1.2) finish(true);
}
function pull(stamp) {
  if (!run || run.listen) return;
  // The browser may tell us late, so go back to the moment of the press.
  const wait = Math.max(0, Math.min(0.15, (performance.now() - stamp) / 1000)), pressed = heard() - wait, t = pressed + run.lag, blow = run.ringer.strike(t);
  if (!blow) return;
  blow.pull = pressed;
  tower.ring(run.me, run.lag ? run.t0 + t : tower.ctx.currentTime, { pan: 0, loud: 1 });
}
function finish(whole) {
  if (!run) return;
  clearInterval(run.timer); tower.hush();
  const r = run; run = null; $('call').textContent = ''; $('tell').textContent = '';
  if (!whole || r.listen) { list(); face('choose'); $(r.listen ? 'listen' : 'start').focus({ preventScroll: true }); return; }
  const s = report(r.ringer.blows), good = s.right / s.total >= 0.9;
  last = r;
  $('donename').textContent = r.m.name;
  $('when').textContent = `${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}, on bell ${r.me} of ${r.pc.bells}`;
  $('big').textContent = `${s.right} of ${s.total}`;
  $('bigsay').textContent = 'blows in the right place';
  $('crosses').textContent = s.missed ? 'A cross is a missed blow' : '';
  const facts = [['Average distance from the right moment', s.struck ? `${Math.round(s.off)} ms` : 'none'], ['Handstrokes', s.struck ? signed(s.hand) : 'none'], ['Backstrokes', s.struck ? signed(s.back) : 'none'], ['Blows that you missed', s.missed]];
  $('facts').textContent = '';
  for (const [k, v] of facts) { const d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; d.append(a, b); $('facts').append(d); }
  let first = false;
  if (good && r.m.id !== 'own') { first = !rung[r.m.id]; rung[r.m.id] = Math.min(rung[r.m.id] || 1e9, Math.max(1, Math.round(s.off))); store.set('rung', rung); }
  $('advice').textContent = advise(s, r.pc.unit * 1000, good, first);
  list(); face('done'); drawStrikes($('strikes'), r.ringer.blows, r.pc.unit); $('again').focus({ preventScroll: true });
}
function advise(s, gap, good, first) {
  const lean = Math.abs(s.hand - s.back);
  if (s.struck < s.total / 4) return 'You rang very few blows. Try “Only listen” first and count your place with the bells.';
  if (first) return 'There is a new board on the far wall for this.';
  if (!good && s.missed > s.total / 6) return 'If you lose your place, do not stop. Look for the next row and join again.';
  if (lean > gap * 0.2) return s.hand > s.back ? 'Your handstrokes come later than your backstrokes. There is an extra gap before the handstroke row, but it is only one blow long.' : 'Your handstrokes come earlier than your backstrokes. Leave a gap of one blow before each handstroke row.';
  if (Math.abs((s.hand + s.back) / 2) > gap * 0.6) return s.hand + s.back > 0 ? 'You ring about one place late. Press when the white bar touches your number, not after it.' : 'You ring about one place early. Wait until the white bar touches your number.';
  if (Math.abs((s.hand + s.back) / 2) > gap * 0.2) return s.hand + s.back > 0 ? 'You are a little late all the time. Start your pull when the rope before yours starts to move.' : 'You are a little early all the time. Wait for the bell before yours.';
  return good ? 'That was steady ringing. Try it with less help.' : 'Choose a slower speed, or stay with this one and follow the rope.';
}

// Each frame
function angles(t) {
  const { pc, me, ringer, listen, lag } = run, out = {}, glow = {};
  for (let b = 1; b <= pc.bells; b++) {
    // Find the pull that this rope is doing now. A pull starts `lag` before the sound.
    let k = -1, since = 0;
    if (b === me && !listen) for (let r = Math.min(ringer.next, ringer.blows.length) - 1; r >= 0; r--) { if (ringer.blows[r].pull !== undefined) { k = r; since = t - ringer.blows[r].pull; break; } if (ringer.blows[r].missed && r < ringer.next - 6) break; }
    else for (let r = Math.max(0, Math.floor(rowAt(pc, t + lag)) - 1); r < pc.rows.length; r++) { const s = t + lag - due(pc, r, pc.rows[r].indexOf(b) + 1); if (s < 0) break; k = r; since = s; }
    if (k < 0) { const r = b === me && !listen ? ringer.next : 0; out[b] = r % 2 ? Math.PI : -Math.PI; continue; }
    out[b] = (k % 2 ? -1 : 1) * swing(since);
    // After a missed blow the rope is set to the right stroke again, so the next pull looks right.
    if (b === me && !listen && since > 2 * HALF && ringer.next - 1 > k) out[b] = ringer.next % 2 ? Math.PI : -Math.PI;
    glow[b] = Math.max(0, 1 - Math.max(0, since - lag) / 0.3) * (since >= lag ? 1 : 0);
  }
  return { out, glow };
}
function frame() {
  requestAnimationFrame(frame);
  if (!run) {
    // Before you start, the ropes ring rounds with no sound.
    const bells = plan(methodOf(pick.method)).bells, me = Number(pick.bell), pc = idle(bells), t = calm.matches ? 0 : (performance.now() / 1000) % (pc.unit * (2 * bells + 1)), out = {};
    for (let b = 1; b <= bells; b++) { const a = t - due(pc, 0, b), c = t - due(pc, 1, b); out[b] = c >= 0 ? -swing(c) : a >= 0 ? swing(a) : -Math.PI; }
    if (visible) chamber.draw({ bells, me, angles: out });
    return;
  }
  const t = heard(), { pc, me } = run, { out, glow } = angles(t), pos = t < 0 ? -1 : Math.min(rowAt(pc, t), pc.rows.length - 0.001);
  const next = run.listen ? pc.rows.findIndex((_, r) => due(pc, r, pc.rows[r].indexOf(me) + 1) > t) : run.ringer.next;
  chamber.draw({ bells: pc.bells, me, angles: out, glow, follow: run.help && next >= 0 && next < pc.rows.length && t > -0.8 ? follow(pc, next, me) : null });
  if (run.help === 2) drawRows($('rows'), { rows: pc.rows, bells: pc.bells, me, pos, blows: run.listen ? null : run.ringer.blows, calls: pc.calls });
  const row = Math.max(0, Math.floor(pos)), call = t < -1.9 ? 'Look to' : t < -0.7 ? 'Treble’s going' : t < 0 ? 'She’s gone' : pc.calls.findLast((c) => t >= rowStart(pc, c.row) && t < rowStart(pc, c.row) + 1.9)?.say || '';
  if (call !== run.said) { run.said = call; $('call').textContent = ''; if (call) { const s = document.createElement('span'); s.textContent = call; $('call').append(s); } }
  if (row >= 4 && $('tell').textContent) $('tell').textContent = '';
  $('count').textContent = pos < 0 ? '' : `Row ${row + 1} of ${pc.rows.length}`;
}
const idles = {}; const idle = (n) => (idles[n] ??= { bells: n, unit: 0.34, rows: [] });
let visible = true; const seen = new IntersectionObserver((e) => { visible = e[0].isIntersecting; }); seen.observe($('room'));

$('choose').addEventListener('submit', (e) => { e.preventDefault(); start(false); });
$('listen').addEventListener('click', () => start(true));
$('again').addEventListener('click', () => { if (last) start(false); });
$('back').addEventListener('click', () => { face('choose'); $('start').focus({ preventScroll: true }); });
$('stop').addEventListener('click', () => finish(false));
$('room').addEventListener('pointerdown', (e) => { if (run) { e.preventDefault(); pull(e.timeStamp); } });
$('rows').addEventListener('pointerdown', (e) => { e.preventDefault(); pull(e.timeStamp); });
addEventListener('keydown', (e) => {
  if (!run || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') { finish(false); return; }
  if (e.code !== 'Space' && !/^[a-z]$/i.test(e.key)) return;
  if (e.code === 'Space' && e.target === $('stop')) return;
  e.preventDefault(); if (!e.repeat) pull(e.timeStamp);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && run) { finish(false); $('hint').textContent = 'The ringing stopped because you left the page.'; } });

// Your own method
function same(changes, n) { const key = JSON.stringify(changes); return METHODS.find((m) => m.notation && m.bells === n && JSON.stringify(parseNotation(m.notation, n)) === key); }
let draft = null;
function judge() {
  const n = Number($('stage').value);
  try {
    const changes = parseNotation($('notation').value, n), rows = course(changes, n), t = truth(rows), count = rows.length - 1, known = same(changes, n);
    draft = { id: 'own', name: known?.name || $('title').value.trim() || 'Untitled method', bells: n, notation: $('notation').value, hint: `You wrote this one. ${count} rows.`, rows, bad: t.true ? null : t };
    $('truth').textContent = t.true
      ? `${known ? `This is ${known.name}. ` : ''}True. It rings ${count} rows and never repeats one.${count === factorial(n) ? ` That is every order of ${n} bells.` : ''}`
      : `False. Row ${t.row} comes twice, at ${t.first} and again at ${t.again}. You can ring it, but ringers would not count it.`;
    $('ringown').disabled = false;
  } catch (e) { draft = null; $('truth').textContent = e.message; $('ringown').disabled = true; }
  paintCourse();
}
function paintCourse() { const c = $('course'); if (draft) drawCourse(c, draft.rows, draft.bells, 2, draft.bad); else c.getContext('2d').clearRect(0, 0, c.width, c.height); }
$('from').add(new Option('My own changes', ''));
for (const m of METHODS) if (m.notation && !m.calls) $('from').add(new Option(m.name, m.id));
$('from').addEventListener('change', () => { const m = METHODS.find((x) => x.id === $('from').value); if (m) { $('stage').value = m.bells; $('notation').value = m.notation; } keep(); });
for (const id of ['stage', 'notation', 'title']) $(id).addEventListener('input', () => { if (id !== 'title') $('from').value = ''; keep(); });
const FIELDS = ['stage', 'notation', 'title'];
function keep() { judge(); store.set('own', FIELDS.map((f) => $(f).value)); window.claude?.hot?.snapshot(() => ({ own: FIELDS.map((f) => $(f).value) })); }
$('ringown').addEventListener('click', () => { if (!draft) return; own = draft; pick.method = 'own'; list(); face('choose'); start(false); });

const resize = new ResizeObserver(() => { chamber.size(); paintCourse(); if (last && !$('done').hidden) drawStrikes($('strikes'), last.ringer.blows, last.pc.unit); });
function boot(state) {
  const saved = state?.own || store.get('own', null);
  if (Array.isArray(saved)) FIELDS.forEach((f, i) => { if (typeof saved[i] === 'string' && (f !== 'stage' || /^[4-8]$/.test(saved[i]))) $(f).value = saved[i]; });
  list(); judge(); chamber.size(); resize.observe($('room')); resize.observe($('course')); requestAnimationFrame(frame);
  document.fonts?.ready.then(() => { chamber.room = null; paintCourse(); });
}
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
