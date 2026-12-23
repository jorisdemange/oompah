// The music library on small tunes built here, so each rule is tested away from the example song.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Midi, grid, findVoice, tempoAt, noteName, parseNote, voices } from '../lib/music.js';
import { applyOps } from '../lib/apply.js';
import { check } from '../lib/check.js';
import { diff } from '../lib/diff.js';

const Q = 480;
/** song({ Lead: 'C4 D4 - E4' }): one beat per note, "-" is a rest. meters: [[tick, num, den]] */
function song(parts, { meters = [[0, 4, 4]], bpm = 120 } = {}) {
  const m = new Midi();
  m.header.setTempo(bpm);
  m.header.timeSignatures = meters.map(([ticks, a, b]) => ({ ticks, timeSignature: [a, b] }));
  m.header.update();
  Object.entries(parts).forEach(([name, line]) => {
    const t = m.addTrack(); t.name = name;
    line.split(' ').forEach((n, i) => { if (n !== '-') t.addNote({ midi: parseNote(n), ticks: i * Q, durationTicks: Q }); });
  });
  return new Midi(m.toArray());
}
const line = (m, voice) => { const g = grid(m); return findVoice(m, voice).track.notes.map((n) => `${g.pos(n.ticks)} ${noteName(n.midi)}`).join(', '); };
const rules = (m, proj, level) => check(m, proj).filter((i) => !level || i.level === level).map((i) => `${i.rule}${i.pos ? ' ' + i.pos : ''}`);

test('notes: negative octaves and spellings across C; nonsense is refused', () => {
  assert.equal(parseNote('C-1'), 0);
  assert.equal(noteName(0), 'C-1');
  assert.equal(parseNote('Cb4'), 59);
  assert.equal(parseNote('B#3'), 60);
  for (const bad of ['H4', 'C', '', 'C##4']) assert.throws(() => parseNote(bad), /Not a note name/);
  for (let p = 0; p < 128; p++) assert.equal(parseNote(noteName(p)), p);
});

test('grid: metre changes, 6/8 counted in eighths, and bad positions', () => {
  // two bars of 4/4, two of 3/4, then 6/8
  const m = song({ A: Array(20).fill('C4').join(' ') }, { meters: [[0, 4, 4], [8 * Q, 3, 4], [14 * Q, 6, 8]] });
  const g = grid(m);
  assert.equal(g.pos(8 * Q), '3.1');
  assert.equal(g.pos(11 * Q), '4.1');
  assert.equal(g.pos(14 * Q), '5.1');
  assert.equal(g.pos(15 * Q), '5.3');
  assert.equal(g.ticks('6.1'), 17 * Q);
  assert.equal(g.bars, 6);
  for (const p of ['1.4', '3.3', '4.2.5', '5.6', '6.1']) assert.equal(g.pos(g.ticks(p)), p);
  assert.equal(g.ticks('4'), g.ticks('4.1'));
  for (const bad of ['x', '1.', '-1.2', '1.2.3.4']) assert.throws(() => g.ticks(bad), /Not a position/);
});

test('voices: found by number, name or part of it; drums are not a voice', () => {
  const m = song({ '1. Lead': 'C4', '2. Bass': 'C3', Drums: 'C2' });
  m.tracks[2].channel = 9;
  assert.deepEqual(voices(m).map((v) => v.name), ['1. Lead', '2. Bass']);
  for (const key of [2, '2', 'bass', '2. Bass', 'bas']) assert.equal(findVoice(m, key).name, '2. Bass');
  assert.equal(findVoice(m, 'tenor'), null);
});

test('apply: every op does what it says', () => {
  const after = (op, voice = 'Lead') => { const m = song({ Lead: 'C4 D4 E4 F4 G4', Alto: 'A3 - B3 -' }); applyOps(m, [op]); return line(new Midi(m.toArray()), voice); };
  assert.equal(after({ op: 'set', voice: 'Lead', at: '1.2', from: 'D4', to: 'Eb4' }), '1.1 C4, 1.2 Eb4, 1.3 E4, 1.4 F4, 2.1 G4');
  assert.equal(after({ op: 'delete', voice: 'Lead', at: '1.1' }), '1.2 D4, 1.3 E4, 1.4 F4, 2.1 G4');
  assert.equal(after({ op: 'add', voice: 'Alto', at: '1.2.5', pitch: 'C4', beats: 0.5 }, 'Alto'), '1.1 A3, 1.2.5 C4, 1.3 B3');
  assert.equal(after({ op: 'move', voice: 'Alto', at: '1.3', toAt: '2.1', toPitch: 'D4' }, 'Alto'), '1.1 A3, 2.1 D4');
  // spans include both ends and nothing after
  assert.equal(after({ op: 'transpose', voice: 'Lead', from: '1.2', to: '1.4', semitones: -12 }), '1.1 C4, 1.2 D3, 1.3 E3, 1.4 F3, 2.1 G4');
  assert.equal(after({ op: 'clear', voice: 'Lead', from: '1.2', to: '1.4' }), '1.1 C4, 2.1 G4');
  assert.equal(after({ op: 'copy', voice: 'Alto', fromVoice: 'Lead', from: '1.2', to: '1.3', semitones: -5 }, 'Alto'), '1.1 A3, 1.2 A3, 1.3 B3');
});

test('apply: length and tempo survive saving', () => {
  const m = song({ Lead: 'C4 - - D4' });
  applyOps(m, [{ op: 'length', voice: 1, at: '1.1', beats: 2.5 }, { op: 'tempo', at: '1.3', bpm: 90 }]);
  const saved = new Midi(m.toArray());
  assert.equal(saved.tracks.find((t) => t.notes.length).notes[0].durationTicks, 2.5 * Q);
  assert.equal(tempoAt(saved, 0), 120);
  assert.equal(tempoAt(saved, 3 * Q), 90);
});

test('apply: refuses unknown ops, unknown voices, and two notes with no pitch given', () => {
  const m = song({ Lead: 'C4 D4' });
  assert.throws(() => applyOps(m, [{ op: 'sing', voice: 1 }]), /Unknown op "sing"/);
  assert.throws(() => applyOps(m, [{ op: 'set', voice: 'Tenor', at: '1.1', to: 'C4' }]), /no voice "Tenor"/);
  applyOps(m, [{ op: 'add', voice: 1, at: '1.1', pitch: 'E4' }]);
  assert.throws(() => applyOps(m, [{ op: 'delete', voice: 1, at: '1.1' }]), /give "pitch"/);
  applyOps(m, [{ op: 'delete', voice: 1, at: '1.1', pitch: 'E4' }]);
  assert.equal(line(m, 1), '1.1 C4, 1.2 D4');
});

test('check: range, overlap, leap, keepBelow, and spans to skip', () => {
  const tune = () => song({ High: 'C4 D4 E4 F4', Low: 'C3 D3 G4 F3' });
  assert.deepEqual(rules(tune(), { constraints: { maxLeap: 24 } }, 'error'), []);
  assert.deepEqual(rules(tune(), { constraints: { maxLeap: 24, highest: 'E4' } }, 'error').sort(), ['highest 1.3', 'highest 1.4']);
  assert.deepEqual(rules(tune(), { constraints: { maxLeap: 24 }, voices: [{ name: 'Low', range: ['D3', 'G4'] }] }, 'error'), ['range 1.1']);
  assert.deepEqual(rules(tune(), {}, 'warning'), ['leap 1.3', 'leap 1.4']);
  const below = { maxLeap: 24, keepBelow: [['Low', 'High']] };
  assert.deepEqual(rules(tune(), { constraints: below }, 'error'), ['keepBelow 1.3']);
  assert.deepEqual(rules(tune(), { constraints: { ...below, skip: [{ from: '1.3', to: '1.3' }] } }, 'error'), []);
  assert.deepEqual(rules(tune(), { constraints: { maxLeap: 24, keepBelow: [['Low', 'Nobody']] } }, 'warning'), ['config']);
  const held = tune(); applyOps(held, [{ op: 'length', voice: 'High', at: '1.1', beats: 1.5 }]);
  assert.deepEqual(rules(held, { constraints: { maxLeap: 24 } }, 'error'), ['overlap 1.2']);
  assert.deepEqual(rules(held, { constraints: { maxLeap: 24, monophonic: false } }, 'error'), []);
});

test('diff: nothing for the same file; added, removed and longer notes are each reported once', () => {
  const a = song({ Lead: 'C4 D4 E4 -' });
  const changed = (ops) => { const b = new Midi(a.toArray()); applyOps(b, ops); return JSON.stringify(diff(a, new Midi(b.toArray()))); };
  const none = changed([]);
  const seen = new Set([none]);
  for (const op of [{ op: 'add', at: '1.4', pitch: 'F4' }, { op: 'delete', at: '1.2' }, { op: 'length', at: '1.3', beats: 2 }]) {
    const d = changed([{ voice: 'Lead', ...op }]);
    assert.ok(!seen.has(d), `${op.op} is reported`); seen.add(d);
    assert.ok(d.includes(op.at), `${op.op} names its place: ${d}`);
  }
});
