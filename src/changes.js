// Rows, changes and methods. A row is an array of bell numbers, in the order they sound.
// A change is the set of places that stay still. Every other pair of neighbours swaps.
export const SYMBOLS = '1234567890ET';
export const show = (row) => row.map((b) => SYMBOLS[b - 1]).join('');
export const rounds = (n) => Array.from({ length: n }, (_, i) => i + 1);

export function applyChange(row, places) {
  const next = row.slice();
  for (let i = 0; i < row.length - 1; i++) {
    if (places.includes(i + 1)) continue;
    next[i] = row[i + 1]; next[i + 1] = row[i]; i++;
  }
  return next;
}

// One change as people write it, such as "x", "16" or "3". Outside places may be left out: "4" on six bells means "14".
export function parseChange(text, n) {
  if (/^[x-]$/i.test(text)) {
    if (n % 2) throw new Error(`"x" swaps every pair, so it needs an even number of bells. This method has ${n}.`);
    return [];
  }
  const places = [...text.toUpperCase()].map((c) => {
    const p = SYMBOLS.indexOf(c) + 1;
    if (!p) throw new Error(`"${c}" is not a place.`);
    if (p > n) throw new Error(`Place ${c} does not exist on ${n} bells.`);
    return p;
  }).sort((a, b) => a - b);
  if (new Set(places).size < places.length) throw new Error(`"${text}" has the same place twice.`);
  if (places[0] % 2 === 0) places.unshift(1);
  if ((n - places.at(-1)) % 2) places.push(n);
  for (let i = 1; i < places.length; i++) if ((places[i] - places[i - 1]) % 2 === 0) throw new Error(`"${text}" leaves one bell between ${SYMBOLS[places[i - 1] - 1]} and ${SYMBOLS[places[i] - 1]} with no partner to swap with.`);
  return places;
}

// "x16x16x16,12": a part before or after a comma is read forwards, then backwards without its last change.
export function parseNotation(text, n) {
  const clean = text.replace(/\s+/g, '').replace(/[–—]/g, '-');
  if (!clean) throw new Error('Write at least one change, such as x16x16x16,12.');
  const parts = clean.split(',');
  if (parts.length > 2) throw new Error('Use one comma at most.');
  const lists = parts.map((part) => {
    const words = part.match(/[x-]|[^x.-]+/gi) || [];
    if (!words.length) throw new Error('There is nothing on one side of the comma.');
    return words.map((w) => parseChange(w, n));
  });
  if (lists.length === 1) return lists[0];
  return lists.flatMap((l) => [...l, ...l.slice(0, -1).reverse()]);
}

// Rows of a plain course. The first is rounds, and the last is rounds again.
export function course(changes, n, limit = 6000) {
  const start = show(rounds(n)), rows = [rounds(n)];
  do for (const c of changes) rows.push(applyChange(rows.at(-1), c));
  while (show(rows.at(-1)) !== start && rows.length < limit);
  return rows;
}

// True means that no row comes twice. The closing rounds do not count.
export function truth(rows) {
  const seen = new Map();
  for (let i = 0; i < rows.length - 1; i++) {
    const k = show(rows[i]);
    if (seen.has(k)) return { true: false, row: k, first: seen.get(k), again: i };
    seen.set(k, i);
  }
  return { true: true };
}

export const factorial = (n) => (n < 2 ? 1 : n * factorial(n - 1));

export const METHODS = [
  { id: 'rounds', name: 'Rounds', bells: 6, rounds: 24, hint: 'The same order each time. Learn to keep an even gap.' },
  { id: 'hunt', name: 'Plain hunt', bells: 6, notation: 'x16', hint: 'Walk to the back, wait one blow, then walk to the front.' },
  { id: 'bob5', name: 'Plain Bob Doubles', bells: 5, notation: '5.1.5.1.5,125', hint: 'Plain hunt, with one wobble each time the treble leads.' },
  { id: 'grandsire5', name: 'Grandsire Doubles', bells: 5, notation: '3,1.5.1.5.1', hint: 'Bell 2 hunts too. You make thirds as you start.' },
  { id: 'bob6', name: 'Plain Bob Minor', bells: 6, notation: 'x16x16x16,12', hint: 'Six bells, and dodges in 3-4 and 5-6.' },
  { id: 'stedman5', name: 'Stedman Doubles', bells: 5, notation: '3.1.5.3.1.3,1', hint: 'No bell has an easy path. The front three turn one way, then the other.' },
  { id: 'kent6', name: 'Kent Treble Bob Minor', bells: 6, notation: '34x34.16x12x16x12x16,16', hint: 'The treble dodges in every pair of places.' },
  { id: 'cambridge6', name: 'Cambridge Surprise Minor', bells: 6, notation: 'x36x14x12x36x14x56,12', hint: 'Five leads, and you ring each one differently.' },
  { id: 'bob8', name: 'Plain Bob Major', bells: 8, notation: 'x18x18x18x18,12', hint: 'Eight bells. The gaps are smaller.' },
  { id: 'extent6', name: 'Plain Bob Minor, all 720', bells: 6, notation: 'x16x16x16,12', calls: true, hint: 'Every order of six bells, once each. Listen for the calls.' },
];

// The 720. Each letter is the end of one lead: plain, bob or single.
export const CALLS = { p: null, b: { places: [1, 4], say: 'Bob!' }, s: { places: [1, 2, 3, 4], say: 'Single!' } };

// One true 720, found by search (test/ checks it). Two equal halves, and each half ends its bobs with a single.
export const EXTENT = 'bbpppbppppbbpppbppppbbpppspppp'.repeat(2);

// Build a touch from a method and a string of calls. The conductor calls when the treble is in 2nds place
// at backstroke, so the band has one full row of warning.
export function touch(changes, n, calling) {
  const rows = [rounds(n)], calls = [];
  for (const c of calling) {
    changes.forEach((places, i) => {
      const call = i === changes.length - 1 ? CALLS[c] : null;
      if (call) calls.push({ row: rows.length - 2, say: call.say });
      rows.push(applyChange(rows.at(-1), call ? call.places : places));
    });
  }
  return { rows, calls };
}

// Full plan for one method: every row, and what the conductor says before which row.
// Odd methods get a tenor that always rings last, as in a real tower.
export function plan(method) {
  const n = method.bells;
  let rows, calls = [];
  if (method.rounds) rows = Array.from({ length: method.rounds + 1 }, () => rounds(n));
  else {
    const changes = parseNotation(method.notation, n);
    if (method.calls) ({ rows, calls } = touch(changes, n, EXTENT));
    else rows = course(changes, n);
  }
  const cover = n % 2 === 1;
  if (cover) rows = rows.map((r) => [...r, n + 1]);
  return { rows, calls, bells: cover ? n + 1 : n, cover, stage: n };
}

