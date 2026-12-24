#!/usr/bin/env node
// oompah: rehearsal player + agent tools for multi-voice a cappella arrangements.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { loadMidi, voices, noteName, Midi } from '../lib/music.js';
import { dump, summary } from '../lib/dump.js';
import { check, formatIssues } from '../lib/check.js';
import { diff, formatDiff } from '../lib/diff.js';
import { applyOps } from '../lib/apply.js';
import { waitForFeedback, clearAgent, takenFeedback, versionToEdit } from '../lib/agent.js';
import { agents, installSkill } from '../lib/skill.js';
import {
  resolveTarget, logVersion, madeFrom, readProject, writeProject, listVersions, nextVersionName, readFeedback, archiveFeedback, versionNumber, baseName,
} from '../lib/project.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, '..');
const EXAMPLE = path.join(ROOT, 'examples', 'symphonie-en-jean-majeur');

const HELP = `oompah: a rehearsal player for a cappella arrangements, built to work with your AI agent.

  oompah [folder]                    open the player on a project folder (default: current folder)
  oompah demo [folder]               try it: copy the example song (default: ./oompah-demo) and open it
  oompah init [folder] --from file.mid [--title "Name"] [--lowest G3] [--highest D5]
                                     make a project folder from a MIDI file
  oompah info [file|folder]          voices, ranges, sections
  oompah dump [file|folder] [--bars 30-40] [--voices 1,3]
                                     the arrangement as text: bar by bar, voice by voice
  oompah check [file|folder] [--all] singability checks against project.json (exit code 1 on errors);
                                     lists errors and what is new since the version it was made from; --all: everything
  oompah diff <a.mid> <b.mid>        what changed between two versions (or: diff [folder] for the last two)
  oompah apply <ops.json> [folder] [--note "what changed"]
                                     apply note edits and save them as the next version
  oompah feedback [folder] [--done "what you did"]
                                     show the singer's marks and edits; --done files them away
  oompah wait [folder] [--minutes 25]
                                     for agents: listen until the singer presses "Send", then show the feedback
  oompah next [folder]               the file name the next version should have
  oompah skill --install [claude|codex] [--force]
                                     teach your agent Oompah: install or update its skill (default: every agent found)
  oompah skill                       where the agent skill lives

Options for the player: --port 4321, --no-open`;

function parseArgs(argv) {
  const pos = [], opt = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (v !== undefined) opt[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith('--')) opt[k] = argv[++i];
      else opt[k] = true;
    } else pos.push(a);
  }
  return { pos, opt };
}

// a folder means its newest version, or the older one the singer gave their feedback on
function target(arg) {
  const r = resolveTarget(arg);
  if (arg && fs.statSync(path.resolve(arg)).isFile()) return r;
  return { ...r, file: path.join(r.dir, versionToEdit(r.dir)) };
}

function printFeedback(fb) {
  if (!fb || (!fb.marks?.length && !fb.edits?.length && !fb.lyrics?.length)) { console.log('No open feedback.'); return; }
  console.log(`Feedback on ${fb.version || '?'} (updated ${fb.updated || '?'})`);
  if (fb.newest && fb.version && fb.newest !== fb.version) console.log(`The singer went back to this version: build on it, not on the newest (${fb.newest}).\n"oompah info", "dump" and "apply" use it by themselves until the next version is saved.`);
  if (fb.marks?.length) { console.log(`\nMarks (${fb.marks.length}):`); fb.marks.forEach((m, i) => console.log(`#${i + 1} ${m.text}${m.comment ? '\n  Comment: ' + m.comment : ''}`)); }
  if (fb.edits?.length) { console.log(`\nEdits made in the player (${fb.edits.length}), already heard by the singer; bake them in exactly:`); fb.edits.forEach((e) => console.log('  ' + e.text)); }
  if (fb.lyrics?.length) { console.log(`\nLyrics changes:`); fb.lyrics.forEach((e) => console.log('  ' + e.text)); }
  if (fb.ops?.length) console.log(`\nThe edits as ops for "oompah apply" are in feedback.json under "ops".`);
}

const short = (file) => (versionNumber(file) !== null ? `v${versionNumber(file)}` : path.basename(file));
const range = (s) => { const [a, b] = String(s).split(/[-–]/).map(Number); return [a || 1, b || a || Infinity]; };

async function main() {
  const [cmd0, ...rest] = process.argv.slice(2);
  const known = ['demo', 'init', 'info', 'dump', 'check', 'diff', 'apply', 'feedback', 'wait', 'next', 'skill', 'serve', 'help'];
  const cmd = known.includes(cmd0) ? cmd0 : 'serve';
  const { pos, opt } = parseArgs(known.includes(cmd0) ? rest : process.argv.slice(2));
  if (opt.help || cmd === 'help' || opt.h) { console.log(HELP); return; }

  if (cmd === 'demo') {
    pos[0] = pos[0] || 'oompah-demo';
    const dir = path.resolve(pos[0]);
    const started = fs.existsSync(dir) && fs.readdirSync(dir).length > 0;
    if (started && !(readProject(dir) && listVersions(dir).length)) throw new Error(`${dir} already has other files in it. Give another folder: oompah demo my-demo`);
    if (started) console.log(`Opening your existing copy in ${dir}`);
    else { fs.cpSync(EXAMPLE, dir, { recursive: true }); console.log(`Example copied to ${dir}. It's yours to change.`); }
  }

  if (cmd === 'serve' || cmd === 'demo') {
    const dir = path.resolve(pos[0] || '.');
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new Error(`Not a folder: ${dir}`);
    if (!listVersions(dir).length) console.log(`No .mid file in ${dir} yet. Drop one in the player, or run: oompah init ${pos[0] || '.'} --from your-file.mid`);
    const { startServer } = await import('../server/server.js');
    const { url } = await startServer({ dir, port: +(opt.port || 4321) });
    console.log(`Oompah is playing ${path.basename(dir)} at ${url}\nNew versions saved in this folder appear in the player by themselves. Ctrl+C to stop.`);
    if (opt.open !== false && !opt['no-open']) {
      const opener = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start' : 'xdg-open';
      try { spawn(opener, [url], { stdio: 'ignore', detached: true, shell: process.platform === 'win32' }).unref(); } catch { /* no browser: the URL is printed */ }
    }
    return;
  }

  if (cmd === 'init') {
    const dir = path.resolve(pos[0] || '.');
    fs.mkdirSync(dir, { recursive: true });
    if (!opt.from) throw new Error('init needs --from your-file.mid');
    const src = path.resolve(opt.from);
    const midi = loadMidi(src);
    const title = opt.title || baseName(src);
    const name = versionNumber(src) !== null ? path.basename(src) : `${title} v1.mid`;
    fs.copyFileSync(src, path.join(dir, name));
    const proj = readProject(dir) || {
      title,
      versionPrefix: title,
      voices: voices(midi).map((v) => { const ps = v.track.notes.map((n) => n.midi); return { name: v.name, range: [noteName(Math.min(...ps)), noteName(Math.max(...ps))] }; }),
      constraints: { lowest: opt.lowest || null, highest: opt.highest || null, maxLeap: 9, monophonic: true, keepBelow: [] },
      sections: [],
      lyrics: null,
      notes: 'Anything the agent should know about this arrangement: style, singers, what to avoid.',
    };
    writeProject(dir, proj);
    for (const f of ['AGENTS.md', 'CLAUDE.md']) {
      const to = path.join(dir, f);
      if (!fs.existsSync(to)) fs.copyFileSync(path.join(ROOT, 'templates', 'AGENTS.md'), to);
    }
    console.log(`Project ready in ${dir}\n  ${name}\n  project.json (set the singers' ranges and rules here)\n  AGENTS.md, CLAUDE.md (instructions for Codex and Claude Code)\nOpen it: oompah ${pos[0] || '.'}`);
    return;
  }

  if (cmd === 'skill') {
    const source = path.join(ROOT, 'skill', 'oompah');
    if (!opt.install) { console.log(source); return; }
    const all = agents();
    const wanted = opt.install === true ? Object.keys(all).filter((k) => all[k].found) : String(opt.install).toLowerCase().split(',');
    const unknown = wanted.find((k) => !Object.hasOwn(all, k));
    if (unknown !== undefined) throw new Error(`Unknown agent "${unknown}". Use: oompah skill --install claude, or codex`);
    if (!wanted.length) throw new Error('Found neither Claude Code nor Codex on this computer. Name one to install anyway: oompah skill --install claude (or codex)');
    const { version } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    let changed = false;
    wanted.forEach((k) => {
      const { status, to, backup } = installSkill(source, all[k].home, { version, force: !!opt.force });
      const say = {
        installed: 'skill installed', updated: 'skill updated', current: 'already up to date',
        linked: 'left alone: it is a link to another folder',
        edited: 'left alone: this copy has been edited. To replace it (yours is kept as a backup), add --force',
      }[status];
      console.log(`${all[k].name}: ${say}\n  ${to}${backup ? `\n  Your edited copy: ${backup}` : ''}`);
      if (status === 'edited') process.exitCode = 1;
      if (status === 'installed' || status === 'updated') changed = true;
    });
    if (changed) console.log('Start a new session in your agent, in your song\'s folder, and say: "Apply my feedback."');
    return;
  }

  if (cmd === 'next') { console.log(nextVersionName(path.resolve(pos[0] || '.'))); return; }

  if (cmd === 'info' || cmd === 'dump' || cmd === 'check') {
    const { dir, file } = target(pos[0]);
    const midi = loadMidi(file), proj = readProject(dir) || {};
    if (cmd === 'info') { console.log(summary(midi, { file, proj })); return; }
    if (cmd === 'dump') {
      const [from, to] = opt.bars ? range(opt.bars) : [1, Infinity];
      const only = opt.voices ? String(opt.voices).split(',').map((x) => (/^\d+$/.test(x) ? +x : x)) : null;
      console.log(dump(midi, { file, proj, from, to, only })); return;
    }
    const issues = check(midi, proj), from = madeFrom(dir, file);
    console.log(`${path.basename(file)}: ${formatIssues(issues, { all: !!opt.all, ...(from ? { before: check(loadMidi(path.join(dir, from)), proj), since: short(from) } : {}) })}`);
    if (issues.some((i) => i.level === 'error')) process.exitCode = 1;
    return;
  }

  if (cmd === 'diff') {
    let a, b;
    if (pos.length >= 2) { a = path.resolve(pos[0]); b = path.resolve(pos[1]); }
    else {
      const dir = path.resolve(pos[0] || '.'); const v = listVersions(dir), last = v[v.length - 1];
      if (v.length < 2) throw new Error('Need two versions to compare');
      a = path.join(dir, madeFrom(dir, last.file)); b = path.join(dir, last.file);
    }
    console.log(`${path.basename(a)} → ${path.basename(b)}\n${formatDiff(diff(loadMidi(a), loadMidi(b)))}`);
    return;
  }

  if (cmd === 'apply') {
    if (!pos[0]) throw new Error('apply needs a JSON file of ops (see skill/oompah/references/edit-ops.md)');
    const ops = JSON.parse(fs.readFileSync(path.resolve(pos[0]), 'utf8'));
    const { dir, file } = target(pos[1]);
    const midi = loadMidi(file);
    const log = applyOps(midi, Array.isArray(ops) ? ops : ops.ops);
    const out = path.join(dir, opt.out || nextVersionName(dir));
    logVersion(dir, { version: path.basename(out), from: path.basename(file), note: opt.note });
    fs.writeFileSync(out, Buffer.from(midi.toArray()));
    console.log(`${path.basename(file)} → ${path.basename(out)}\n${log.map((l) => '  ' + l).join('\n')}`);
    const proj = readProject(dir) || {};
    console.log(`Check: ${formatIssues(check(loadMidi(out), proj), { before: check(loadMidi(file), proj), since: short(file) })}`);
    return;
  }

  if (cmd === 'wait') {
    const dir = path.resolve(pos[0] || '.');
    if (!fs.existsSync(dir) || !(readProject(dir) || listVersions(dir).length)) throw new Error(`Not a song folder: ${dir}`);
    const minutes = +(opt.minutes || 25);
    if (!(minutes > 0)) throw new Error('--minutes needs a number, e.g. --minutes 25');
    for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { clearAgent(dir); process.exit(130); });
    console.log(`Listening for the singer in ${dir}. This ends when they press "Send" in the player.`);
    const got = await waitForFeedback(dir, { minutes });
    if (got === 'timeout') { console.log(`Nothing sent in ${minutes} minutes. Run "oompah wait" again to keep listening.`); return; }
    if (got === 'replaced') { console.log('Another agent is listening to this song now, so this one stopped.'); return; }
    printFeedback(got);
    console.log(`\nNext: make the change (oompah apply … --note "…"), then oompah feedback --done "…", tell the singer briefly what changed,\nand run "oompah wait" again for the next round.`);
    return;
  }

  if (cmd === 'feedback') {
    const dir = path.resolve(pos[0] || '.');
    if (opt.done) {
      const f = archiveFeedback(dir, opt.done === true ? '' : opt.done, takenFeedback(dir)); clearAgent(dir);
      const more = readFeedback(dir)?.marks?.length;
      console.log(!f ? 'No feedback to file.' : `Filed in ${f}; ${more ? `${more} mark(s) added since stay open.` : 'the player now shows no open feedback.'}`);
      return;
    }
    printFeedback(readFeedback(dir));
    return;
  }
}

main().catch((e) => { console.error(`oompah: ${e.message}`); process.exit(1); });
