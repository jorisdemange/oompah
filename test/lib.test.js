import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { parseNote, noteName, loadMidi, grid, Midi } from '../lib/music.js';
import { check } from '../lib/check.js';
import { diff } from '../lib/diff.js';
import { applyOps } from '../lib/apply.js';
import { sendToAgent, readAgent } from '../lib/agent.js';
import { installSkill } from '../lib/skill.js';
import { listVersions, nextVersionName, readProject, versionNumber } from '../lib/project.js';

process.env.OOMPAH_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-home-')); // not the singer's own list of songs

const EX = new URL('../examples/symphonie-en-jean-majeur/', import.meta.url).pathname;
const LAST = path.join(EX, 'Symphonie en Jean majeur v5.mid');

test('note names round-trip', () => {
  assert.equal(parseNote('C4'), 60);
  assert.equal(parseNote('Eb4'), 63);
  assert.equal(parseNote('E♭4'), 63);
  assert.equal(parseNote('D#3'), 51);
  assert.equal(noteName(55), 'G3');
});

test('bar.beat grid round-trips on the example', () => {
  const g = grid(loadMidi(LAST));
  assert.equal(g.bars, 159);
  for (const p of ['1.1', '35.2', '35.2.5', '159.3']) assert.equal(g.pos(g.ticks(p)), p);
});

test('the example passes the checks with no errors', () => {
  const issues = check(loadMidi(LAST), readProject(EX));
  assert.equal(issues.filter((i) => i.level === 'error').length, 0);
});

test('a voice below the floor is an error', () => {
  const m = loadMidi(LAST);
  applyOps(m, [{ op: 'set', voice: 'Oom bass', at: '2.1', to: 'C3' }]);
  const issues = check(new Midi(m.toArray()), readProject(EX));
  assert.ok(issues.some((i) => i.level === 'error' && i.rule === 'lowest' && i.pos === '2.1'));
});

const issuesAfter = (ops, change = () => {}) => {
  const m = loadMidi(LAST), proj = readProject(EX);
  applyOps(m, ops); change(proj);
  return check(new Midi(m.toArray()), proj);
};
const lyricIssues = (...a) => issuesAfter(...a).filter((i) => i.rule === 'lyrics').map((i) => `${i.pos} ${i.msg}`);

test("the example's lyrics line up with its notes", () => assert.deepEqual(lyricIssues([]), []));

test('lyrics: a word nobody sings, a missing breath, too few notes, a wrong word or place', () => {
  const five = ['Melody 1', 'Melody 2', 'Melody 3', 'Pah high', 'Pah low'];
  assert.match(lyricIssues(five.map((voice) => ({ op: 'clear', voice, from: '36.3', to: '36.3' }))).join(), /^36\.3 "Yves" \(36\.3\) has no note/);
  const [breath, ...rest] = lyricIssues([{ op: 'add', voice: 'Pah high', at: '36.2', pitch: 'F4', beats: 0.9 }]);
  assert.match(breath, /^36\.3 no breath before "Yves" \(36\.3\) in 4\. Pah high:/);
  assert.equal(rest.length, 0);
  const span = (token, from, to) => (p) => p.lyrics.spans.push({ token, from, to });
  assert.match(lyricIssues([], span('E', '36.3', '36.3')).join(), /3 syllables but no voice has more than 1 note/);
  assert.match(lyricIssues([], span('Z', '5.1', '5.3')).join(), /"Z" is not in lyrics\.tokens/);
  assert.match(lyricIssues([], span('E', '5.4', '6.1')).join(), /no beat 5\.4/);
  assert.match(lyricIssues([], span('E', '400.1', '400.3')).join(), /no beat 400\.1/);
  assert.match(lyricIssues([], span('E', '6.1', '5.1')).join(), /ends before it starts/);
});

test('check reports errors and what is new, not what was there already', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-check-')); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.cpSync(EX, dir, { recursive: true });
  for (const n of [1, 2, 3, 4]) fs.rmSync(path.join(dir, `Symphonie en Jean majeur v${n}.mid`));
  const cli = (...a) => spawnSync(process.execPath, [BIN, ...a], { encoding: 'utf8' });
  const apply = (...ops) => { const f = path.join(dir, 'ops.json'); fs.writeFileSync(f, JSON.stringify(ops)); return cli('apply', f, dir).stdout; };
  const first = cli('check', dir).stdout; // nothing to compare with: everything counts, the long list is cut
  assert.match(first, /v5\.mid: 0 errors, 2 warnings, \d+ notes\n/); assert.match(first, /and \d+ more notes/); assert.ok(first.split('\n').length < 20);

  // a change that adds nothing: two lines. The example has two known leaps
  const quiet = apply({ op: 'delete', voice: 'Oom bass', at: '2.1' });
  assert.match(quiet, /Check: 0 errors; new since v5: nothing\n  Already in v5: 2 warnings, \d+ notes/); assert.doesNotMatch(quiet, /leap/);
  // a new second and an error show; the error keeps showing in the next version
  const bad = apply({ op: 'add', voice: 'Melody 1', at: '5.2', pitch: 'F4', beats: 0.5 }, { op: 'set', voice: 'Oom bass', at: '3.1', to: 'C3' });
  assert.match(bad, /1 error; new since v6: 1 error, \d+ notes?/); assert.match(bad, /NOTE +5\.2 +1\. Melody 1 \(lead\): F4 is a second away from 4\. Pah high \(G4\)/);
  assert.match(apply({ op: 'delete', voice: 'Melody 1', at: '5.2' }), /1 error; new since v7: nothing\n  ERROR +3\.1[^]*Solved since v7: \d+ note/);
  const again = cli('check', dir); assert.equal(again.status, 1); assert.match(again.stdout, /new since v7: nothing/);
  assert.match(cli('check', dir, '--all').stdout, /leap of 10/);
  assert.ok(cli('check', dir, '--all').stdout.split('\n').length > 150);
});

test('the example: five versions, each with a note, getting better', () => {
  const files = [1, 2, 3, 4, 5].map((n) => `Symphonie en Jean majeur v${n}.mid`), errors = files.map((f) => check(loadMidi(path.join(EX, f)), readProject(EX)).filter((i) => i.level === 'error').length);
  assert.deepEqual(readProject(EX).changelog.map((c) => c.version), files); assert.ok(readProject(EX).changelog.every((c) => c.note));
  assert.ok(errors[0] > 0 && errors[1] > 0); assert.deepEqual(errors.slice(2), [0, 0, 0]); // v1 and v2 are too low on purpose
  files.slice(1).forEach((f, i) => assert.ok(diff(loadMidi(path.join(EX, files[i])), loadMidi(path.join(EX, f))).length > 20, f));
});

test('apply + diff report exactly the change', () => {
  const m = loadMidi(LAST);
  const log = applyOps(m, [{ op: 'set', voice: 'Melody 3', at: '129.1', from: 'B4', to: 'C5' }]);
  assert.equal(log.length, 1);
  const d = diff(loadMidi(LAST), new Midi(m.toArray()));
  assert.deepEqual(d, [{ voice: '3. Melody 3', kind: 'changed', pos: '129.1', from: 'B4', to: 'C5' }]);
});

test('diff compares by beat: a tempo change is not a note change, a moved note is one change', () => {
  const m = loadMidi(LAST);
  applyOps(m, [
    { op: 'tempo', at: '5.1', bpm: 160 },
    { op: 'move', voice: 'Oom bass', at: '13.1', toAt: '13.2' },
    { op: 'delete', voice: 'Pah low', at: '12.3' },
    { op: 'length', voice: 'Oom bass', at: '14.1', beats: 2 },
  ]);
  const d = diff(loadMidi(LAST), new Midi(m.toArray()));
  assert.deepEqual(d.map((c) => [c.kind, c.voice, c.pos, c.toPos]), [
    ['removed', '5. Pah low', '12.3', undefined],
    ['moved', '6. Oom bass', '13.1', '13.2'],
    ['length', '6. Oom bass', '14.1', undefined],
  ]);
});

test('apply refuses an op that does not match', () => {
  const m = loadMidi(LAST);
  assert.throws(() => applyOps(m, [{ op: 'set', voice: 'Melody 3', at: '129.1', from: 'G4', to: 'C5' }]), /no note G4/);
});

test('versions sort by number and the next name follows', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-'));
  for (const f of ['Song v2.mid', 'Song v10.mid', 'Song v9.mid']) fs.copyFileSync(LAST, path.join(d, f));
  assert.deepEqual(listVersions(d).map((v) => v.file), ['Song v2.mid', 'Song v9.mid', 'Song v10.mid']);
  assert.equal(nextVersionName(d), 'Song v11.mid');
  assert.equal(versionNumber('Symphonie en Jean majeur v5.mid'), 5);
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
  const mine = path.join(d, 'oompah-demo', 'Symphonie en Jean majeur v6.mid');
  fs.copyFileSync(LAST, mine);
  assert.match(await demo(), /existing copy/);
  assert.ok(fs.existsSync(mine));

  fs.mkdirSync(path.join(d, 'other')); fs.writeFileSync(path.join(d, 'other', 'notes.txt'), 'x');
  const r = spawnSync(process.execPath, [BIN, 'demo', 'other', '--no-open'], { cwd: d, encoding: 'utf8', timeout: 5000 });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /already has other files/);
  assert.deepEqual(fs.readdirSync(path.join(d, 'other')), ['notes.txt']);
});

test('skill --install: installs, updates an untouched copy, never overwrites an edited one', (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-skill-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const env = { ...process.env, HOME: home, USERPROFILE: home, OOMPAH_HOME: path.join(home, '.oompah') };
  delete env.CLAUDE_CONFIG_DIR; delete env.CODEX_HOME;
  const run = (...a) => { const r = spawnSync(process.execPath, [BIN, 'skill', ...a], { env, encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };
  const claude = path.join(home, '.claude', 'skills', 'oompah'), codex = path.join(home, '.agents', 'skills', 'oompah');

  assert.match(run('--install').out, /Found neither/);
  assert.match(run('--install', 'cursor').out, /Unknown agent "cursor"/);
  fs.mkdirSync(path.join(home, '.claude'));
  assert.match(run('--install').out, /Claude Code: skill installed/);
  assert.ok(!fs.existsSync(codex)); // only the agents found
  fs.mkdirSync(path.join(home, '.codex'));
  assert.match(run('--install').out, /Claude Code: already up to date[^]*Codex: skill installed/);
  assert.ok(fs.existsSync(path.join(codex, 'references', 'edit-ops.md')));

  // a rewritten skill: the untouched copy follows it, files that are gone included
  const next = path.join(home, 'next', 'oompah');
  fs.cpSync(new URL('../skill/oompah', import.meta.url).pathname, next, { recursive: true });
  fs.writeFileSync(path.join(next, 'SKILL.md'), 'rewritten'); fs.rmSync(path.join(next, 'references', 'edit-ops.md'));
  assert.equal(installSkill(next, path.join(home, '.agents'), { version: '9' }).status, 'updated');
  assert.equal(fs.readFileSync(path.join(codex, 'SKILL.md'), 'utf8'), 'rewritten');
  assert.ok(!fs.existsSync(path.join(codex, 'references', 'edit-ops.md')));

  // the user's own edits are kept, unless --force, which backs them up outside skills/
  fs.appendFileSync(path.join(claude, 'SKILL.md'), 'my own rule');
  const kept = run('--install', 'claude');
  assert.equal(kept.code, 1); assert.match(kept.out, /has been edited/);
  assert.match(fs.readFileSync(path.join(claude, 'SKILL.md'), 'utf8'), /my own rule/);
  assert.match(run('--install', 'claude', '--force').out, /skill updated[^]*Your edited copy/);
  assert.doesNotMatch(fs.readFileSync(path.join(claude, 'SKILL.md'), 'utf8'), /my own rule/);
  const backup = fs.readdirSync(path.join(home, '.claude')).find((f) => f.startsWith('oompah-skill-backup'));
  assert.match(fs.readFileSync(path.join(home, '.claude', backup, 'SKILL.md'), 'utf8'), /my own rule/);
  assert.deepEqual(fs.readdirSync(path.join(home, '.claude', 'skills')), ['oompah']);

  // a link (someone working on the skill itself) is never touched
  fs.rmSync(claude, { recursive: true }); fs.symlinkSync(next, claude, 'junction');
  assert.match(run('--install', 'claude', '--force').out, /link to another folder/);
  assert.equal(fs.readFileSync(path.join(next, 'SKILL.md'), 'utf8'), 'rewritten');
});

test('wait: listens, hands over the feedback on Send, and filing it keeps marks added since', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-wait-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.cpSync(EX, dir, { recursive: true });
  const mark = (n, comment) => ({ n, text: `v5, bar ${n}`, comment });
  const save = (...marks) => fs.writeFileSync(path.join(dir, 'feedback.json'), JSON.stringify({ version: 'Symphonie en Jean majeur v5.mid', marks, edits: [], lyrics: [], ops: [] }));
  const cli = (...a) => spawnSync(process.execPath, [BIN, ...a], { encoding: 'utf8' }).stdout;
  const wait = (...a) => { const c = spawn(process.execPath, [BIN, 'wait', dir, ...a]); let out = ''; c.stdout.on('data', (d) => { out += d; }); return { c, done: new Promise((r) => c.on('exit', (code) => r({ code, out }))) }; };
  const state = async (want) => { for (let i = 0; i < 100; i++) { if ((readAgent(dir)?.state || null) === want) return; await new Promise((r) => setTimeout(r, 50)); } assert.fail(`agent never became ${want}`); };

  save(mark(1, 'higher'));
  const first = wait(); await state('listening');
  sendToAgent(dir);
  const { code, out } = await first.done;
  assert.equal(code, 0); assert.match(out, /Comment: higher[^]*oompah wait/);
  await state('working');

  // while it works, the singer adds a mark and sends again
  save(mark(1, 'higher'), mark(2, 'softer')); sendToAgent(dir);
  assert.match(cli('feedback', dir, '--done', 'ok'), /1 mark\(s\) added since stay open/);
  assert.equal(readAgent(dir), null);
  const left = JSON.parse(fs.readFileSync(path.join(dir, 'feedback.json'), 'utf8'));
  assert.deepEqual(left.marks.map((m) => m.comment), ['softer']);
  const second = (await wait().done).out; // it was already sent: no waiting
  assert.match(second, /softer/); assert.doesNotMatch(second, /higher/);
  assert.match(cli('feedback', dir, '--done', 'ok'), /no open feedback/);

  // nothing sent: it ends by itself; stopped: the player stops showing an agent; a second agent takes over
  assert.match((await wait('--minutes', '0.01').done).out, /Nothing sent in 0\.01 minutes/);
  assert.equal(readAgent(dir).state, 'listening');
  const a = wait(); await new Promise((r) => a.c.stdout.once('data', r));
  const b = wait(); assert.match((await a.done).out, /Another agent is listening/);
  await state('listening'); b.c.kill('SIGTERM'); await b.done;
  assert.equal(readAgent(dir), null);
});

test('--version says the version and --help the help, without opening the player', () => {
  const run = (a) => execFileSync(process.execPath, [BIN, a], { encoding: 'utf8', timeout: 10000 }), { version } = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  for (const a of ['--version', '-v']) assert.equal(run(a).trim(), version);
  for (const a of ['--help', '-h']) assert.match(run(a), /^oompah: a rehearsal player/);
});
