// Time. When each bell should sound, whom to follow, and how well you struck.
import { rounds, plan } from './changes.js';

const OPEN = 6; // rows of rounds before "Go": three whole pulls

// One piece of ringing from "Look to" to "Stand". `unit` is the gap between two bells, in seconds.
export function piece(method, unit) {
  const p = plan(method), n = p.bells, plain = rounds(n);
  let rows, calls;
  if (method.rounds) { rows = p.rows.slice(1); calls = []; }
  else {
    rows = [...Array.from({ length: OPEN }, () => plain), ...p.rows.slice(1)];
    const home = rows.length - 1;
    if (rows.length % 2) rows.push(plain);
    rows.push(plain, plain);
    calls = [{ row: OPEN - 2, say: `Go ${method.name}` }, ...p.calls.map((c) => ({ row: c.row + OPEN - 1, say: c.say })), { row: home, say: 'That’s all' }];
  }
  calls.push({ row: rows.length - 2, say: 'Stand' });
  return { ...p, rows, calls, unit, changes: p.rows.length - 1, name: method.name };
}

// Rows are counted from 0, and row 0 is a handstroke. After each backstroke there is a gap of one blow,
// so a whole pull on six bells lasts 13 gaps and not 12.
export const isHand = (row) => row % 2 === 0;
export const rowStart = (pc, row) => (Math.floor(row / 2) * (2 * pc.bells + 1) + (row % 2) * pc.bells) * pc.unit;
export const due = (pc, row, place) => rowStart(pc, row) + (place - 1) * pc.unit;
export const placeOf = (pc, row, bell) => pc.rows[row].indexOf(bell) + 1;
export const length = (pc) => due(pc, pc.rows.length - 1, pc.bells);

// The bell that sounds just before yours. If you lead, that is the last bell of the row before.
export function follow(pc, row, bell) {
  const p = placeOf(pc, row, bell);
  return p > 1 ? pc.rows[row][p - 2] : row ? pc.rows[row - 1].at(-1) : null;
}

// Row at a time, as a number with a fraction. The fraction does not run during the handstroke gap.
export function rowAt(pc, t) {
  const pull = (2 * pc.bells + 1) * pc.unit, k = Math.floor(t / pull), rest = t - k * pull, half = pc.bells * pc.unit;
  return 2 * k + (rest < half ? rest / half : 1 + Math.min((rest - half) / half, 0.999));
}

export class Ringer {
  constructor(pc, bell) {
    this.pc = pc; this.bell = bell;
    this.blows = pc.rows.map((_, row) => { const place = placeOf(pc, row, bell); return { row, place, due: due(pc, row, place), at: null, missed: false }; });
    this.next = 0;
    this.reach = (pc.bells - 1) / 2 * pc.unit;
  }
  // Give up blows whose time has passed. A bell that nobody pulls does not sound.
  settle(t) {
    const gone = [];
    while (this.next < this.blows.length && t > this.blows[this.next].due + this.reach) { const b = this.blows[this.next++]; if (b.at === null) { b.missed = true; gone.push(b); } }
    return gone;
  }
  // Your bell sounds at time t. Returns the blow, or null when the bell is still swinging from the last one.
  strike(t) {
    this.settle(t);
    const b = this.blows[this.next];
    if (!b || t < b.due - this.reach) return null;
    b.at = t; b.error = t - b.due;
    b.rung = Math.round((t - rowStart(this.pc, b.row)) / this.pc.unit) + 1;
    this.next++;
    return b;
  }
}

const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
export function report(blows) {
  const struck = blows.filter((b) => b.at !== null), err = struck.map((b) => b.error * 1000);
  const side = (f) => mean(struck.filter((b) => isHand(b.row) === f).map((b) => b.error * 1000));
  return {
    total: blows.length, struck: struck.length, missed: blows.length - struck.length,
    right: struck.filter((b) => b.rung === b.place).length,
    off: mean(err.map(Math.abs)), hand: side(true), back: side(false),
  };
}
