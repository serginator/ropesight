import test from 'node:test';
import assert from 'node:assert/strict';
import { METHODS, EXTENT, parseNotation, parseChange, course, truth, show, touch, factorial, plan } from '../src/changes.js';

const get = (id) => METHODS.find((m) => m.id === id);
const changes = (id) => parseNotation(get(id).notation, get(id).bells);
const text = (id) => changes(id).map((c) => c.join('') || '-').join(' ');
const leadHead = (id) => show(course(changes(id), get(id).bells)[changes(id).length]);

// These strings are the full leads in the Central Council method tables (methods.cccbr.org.uk/text).
const PUBLISHED = {
  bob5: '5 1 5 1 5 1 5 1 5 125',
  grandsire5: '3 1 5 1 5 1 5 1 5 1',
  bob6: '- 16 - 16 - 16 - 16 - 16 - 12',
  kent6: '34 - 34 16 - 12 - 16 - 12 - 16 - 12 - 16 - 12 - 16 34 - 34 16',
  cambridge6: '- 36 - 14 - 12 - 36 - 14 - 56 - 14 - 36 - 12 - 14 - 36 - 12',
};
for (const [id, want] of Object.entries(PUBLISHED)) test(`${get(id).name} matches the published lead`, () => assert.equal(text(id), want));

test('lead heads are the known ones', () => {
  assert.equal(leadHead('bob6'), '135264');
  assert.equal(leadHead('cambridge6'), '156342');
  assert.equal(leadHead('stedman5'), '53412'); // complib.org/method/27834
});

test('each plain course has the right length and is true', () => {
  const want = { hunt: 12, bob5: 40, grandsire5: 30, bob6: 60, stedman5: 60, kent6: 120, cambridge6: 120, bob8: 112 };
  for (const [id, n] of Object.entries(want)) {
    const rows = course(changes(id), get(id).bells);
    assert.equal(rows.length - 1, n, id);
    assert.equal(truth(rows).true, true, id);
  }
});

test('no bell ever moves more than one place', () => {
  for (const m of METHODS) { const { rows, bells } = plan(m); for (let r = 1; r < rows.length; r++) for (let b = 1; b <= bells; b++) assert.ok(Math.abs(rows[r].indexOf(b) - rows[r - 1].indexOf(b)) <= 1); }
});

test('the 720 has every order of six bells once', () => {
  const { rows, calls } = touch(changes('bob6'), 6, EXTENT);
  assert.equal(rows.length - 1, factorial(6));
  assert.equal(new Set(rows.slice(1).map(show)).size, 720);
  assert.equal(show(rows.at(-1)), '123456');
  assert.ok(calls.length > 0);
  for (const c of calls) { assert.equal(c.row % 2, 0, 'row 0 is a backstroke'); assert.equal(rows[c.row][1], 1, 'treble in 2nds'); assert.equal(rows[c.row + 1][0], 1); }
});

test('a wrong calling is caught', () => {
  const { rows } = touch(changes('bob6'), 6, EXTENT.replace(/s/g, 'b'));
  assert.equal(truth(rows).true, false);
});

test('a false method is caught', () => {
  const t = truth(course(parseNotation('x16x16x16x16x16x16x16x12', 6), 6));
  assert.equal(t.true, false);
});

test('outside places may be left out, and bad notation is refused', () => {
  assert.deepEqual(parseChange('4', 6), [1, 4]);
  assert.deepEqual(parseChange('3', 6), [3, 6]);
  assert.deepEqual(parseChange('2', 5), [1, 2, 5]);
  for (const [t, n] of [['x', 5], ['13', 6], ['7', 6], ['1a', 6], ['11', 6]]) assert.throws(() => parseChange(t, n), t);
  for (const t of ['', ',', 'x,', 'x,1,1']) assert.throws(() => parseNotation(t, 6), t);
});
