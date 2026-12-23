import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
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

test('diff compares by beat: a tempo change is not a note change, a moved note is one change', () => {
  const m = loadMidi(V29);
  applyOps(m, [
    { op: 'tempo', at: '5.1', bpm: 160 },
    { op: 'move', voice: 'Oom bass', at: '13.1', toAt: '13.2' },
    { op: 'delete', voice: 'Pah low', at: '12.3' },
    { op: 'length', voice: 'Oom bass', at: '14.1', beats: 2 },
  ]);
  const d = diff(loadMidi(V29), new Midi(m.toArray()));
  assert.deepEqual(d.map((c) => [c.kind, c.voice, c.pos, c.toPos]), [
    ['removed', '5. Pah low', '12.3', undefined],
    ['moved', '6. Oom bass', '13.1', '13.2'],
    ['length', '6. Oom bass', '14.1', undefined],
  ]);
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

const BIN = new URL('../bin/oompah.js', import.meta.url).pathname;

test('demo copies the example, reopens it later, and leaves other folders alone', async (t) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-demo-'));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  const demo = () => new Promise((resolve, reject) => {
    const c = spawn(process.execPath, [BIN, 'demo', '--no-open', '--port', '0'], { cwd: d });
    let out = '';
    c.stdout.on('data', (x) => { out += x; if (/localhost:\d+/.test(out)) c.kill(); });
    c.stderr.on('data', (x) => { out += x; });
    c.on('error', reject); c.on('close', () => resolve(out));
  });
  assert.match(await demo(), /Example copied to .*oompah-demo/);
  const mine = path.join(d, 'oompah-demo', 'Symphonie en Jean majeur v30.mid');
  fs.copyFileSync(V29, mine);
  assert.match(await demo(), /existing copy/);
  assert.ok(fs.existsSync(mine));

  fs.mkdirSync(path.join(d, 'other')); fs.writeFileSync(path.join(d, 'other', 'notes.txt'), 'x');
  const r = spawnSync(process.execPath, [BIN, 'demo', 'other', '--no-open'], { cwd: d, encoding: 'utf8', timeout: 5000 });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /already has other files/);
  assert.deepEqual(fs.readdirSync(path.join(d, 'other')), ['notes.txt']);
});
