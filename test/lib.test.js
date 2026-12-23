import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseNote, noteName, loadMidi, grid, Midi } from '../lib/music.js';
import { check } from '../lib/check.js';
import { diff } from '../lib/diff.js';
import { applyOps } from '../lib/apply.js';
import { listVersions, nextVersionName, readProject, versionNumber } from '../lib/project.js';

const EX = new URL('../examples/symphonie-en-jean-majeur/', import.meta.url).pathname;
const V29 = path.join(EX, 'Symphonie en Jean majeur v29.mid');

test('note names round-trip', () => {
  assert.equal(parseNote('C4'), 60);
  assert.equal(parseNote('Eb4'), 63);
  assert.equal(parseNote('E♭4'), 63);
  assert.equal(parseNote('D#3'), 51);
  assert.equal(noteName(55), 'G3');
});

test('bar.beat grid round-trips on the example', () => {
  const g = grid(loadMidi(V29));
  assert.equal(g.bars, 159);
  for (const p of ['1.1', '35.2', '35.2.5', '159.3']) assert.equal(g.pos(g.ticks(p)), p);
});

test('the example passes the checks with no errors', () => {
  const issues = check(loadMidi(V29), readProject(EX));
  assert.equal(issues.filter((i) => i.level === 'error').length, 0);
});

test('a voice below the floor is an error', () => {
  const m = loadMidi(V29);
  applyOps(m, [{ op: 'set', voice: 'Oom bass', at: '2.1', to: 'C3' }]);
  const issues = check(new Midi(m.toArray()), readProject(EX));
  assert.ok(issues.some((i) => i.level === 'error' && i.rule === 'lowest' && i.pos === '2.1'));
});

test('apply + diff report exactly the change', () => {
  const m = loadMidi(V29);
  const log = applyOps(m, [{ op: 'set', voice: 'Melody 3', at: '129.1', from: 'B4', to: 'C5' }]);
  assert.equal(log.length, 1);
  const d = diff(loadMidi(V29), new Midi(m.toArray()));
  assert.deepEqual(d, [{ voice: '3. Melody 3', kind: 'changed', pos: '129.1', from: 'B4', to: 'C5' }]);
});

test('apply refuses an op that does not match', () => {
  const m = loadMidi(V29);
  assert.throws(() => applyOps(m, [{ op: 'set', voice: 'Melody 3', at: '129.1', from: 'G4', to: 'C5' }]), /no note G4/);
});

test('versions sort by number and the next name follows', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-'));
  for (const f of ['Song v2.mid', 'Song v10.mid', 'Song v9.mid']) fs.copyFileSync(V29, path.join(d, f));
  assert.deepEqual(listVersions(d).map((v) => v.file), ['Song v2.mid', 'Song v9.mid', 'Song v10.mid']);
  assert.equal(nextVersionName(d), 'Song v11.mid');
  assert.equal(versionNumber('Symphonie en Jean majeur v29.mid'), 29);
});
