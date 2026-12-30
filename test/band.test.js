import test from 'node:test';
import assert from 'node:assert/strict';
import { METHODS, show } from '../src/changes.js';
import { piece, due, follow, rowAt, rowStart, Ringer, report, isHand } from '../src/band.js';
import { render, pitch } from '../src/bells.js';

const get = (id) => METHODS.find((m) => m.id === id);

test('the method starts at handstroke, and the piece ends at backstroke', () => {
  for (const m of METHODS) {
    const pc = piece(m, 0.3), go = pc.calls.find((c) => c.say.startsWith('Go'));
    assert.equal(pc.rows.length % 2, 0, m.id);
    assert.equal(show(pc.rows.at(-1)), show([...pc.rows.at(-1)].sort((a, b) => a - b)));
    if (go) { assert.ok(isHand(go.row)); assert.notEqual(show(pc.rows[go.row + 2]), show(pc.rows[0]), m.id); }
  }
});

test('a method with an odd course still ends well', () => {
  const pc = piece({ name: 'Odd', bells: 3, notation: '3.1.3.1.3.1.3.1.3' }, 0.3);
  assert.equal(pc.rows.length % 2, 0);
});

test('there is a gap of one blow before each handstroke, and none before a backstroke', () => {
  const pc = piece(get('bob6'), 0.5);
  assert.equal(due(pc, 1, 1) - due(pc, 0, 6), 0.5);
  assert.equal(due(pc, 2, 1) - due(pc, 1, 6), 1);
  assert.ok(Math.abs(rowAt(pc, rowStart(pc, 9)) - 9) < 1e-6);
});

test('you follow the bell in front, and lead after the last bell', () => {
  const pc = piece(get('rounds'), 0.3);
  assert.equal(follow(pc, 0, 3), 2);
  assert.equal(follow(pc, 1, 1), 6);
  assert.equal(follow(pc, 0, 1), null);
});

test('perfect, late, missing and double pulls', () => {
  const pc = piece(get('bob6'), 0.32), good = new Ringer(pc, 3);
  for (const b of good.blows) { assert.ok(good.strike(b.due)); assert.equal(good.strike(b.due + 0.1), null, 'a bell cannot sound twice in one swing'); }
  assert.deepEqual([report(good.blows).right, report(good.blows).missed, report(good.blows).off], [pc.rows.length, 0, 0]);

  const late = new Ringer(pc, 3);
  for (const b of late.blows) late.strike(b.due + 0.32);
  assert.equal(report(late.blows).right, 0);
  assert.ok(Math.abs(report(late.blows).hand - 320) < 1e-6);

  const lazy = new Ringer(pc, 3);
  lazy.blows.forEach((b, i) => { if (i % 4) lazy.strike(b.due); });
  lazy.settle(1e9);
  assert.equal(report(lazy.blows).missed, lazy.blows.filter((_, i) => i % 4 === 0).length);
});

test('a bell sounds at its own pitch', () => {
  const rate = 16000, f = pitch(6, 6), wave = render(f, rate, 1);
  const power = (hz) => { let a = 0, b = 0; for (let i = 0; i < wave.length; i++) { a += wave[i] * Math.cos(2 * Math.PI * hz * i / rate); b += wave[i] * Math.sin(2 * Math.PI * hz * i / rate); } return a * a + b * b; };
  for (const r of [0.5, 1, 1.2, 2]) assert.ok(power(f * r) > 20 * power(f * r * 1.07), `partial ${r}`);
  assert.ok(Math.abs(pitch(1, 8) / pitch(8, 8) - 2) < 1e-9);
});
