// How the player and a listening agent (`oompah wait`) find each other: two small files in <project>/.oompah/.
// Files, not a connection: agents often run commands in a sandbox that can write in the folder but has no network.
//   agent.json  { state: "listening" | "working", until, pid, took }   written by the CLI; ignored once `until` is past
//   sent.json   { at }                                                  written by the server when the singer presses Send
import fs from 'node:fs';
import path from 'node:path';
import { readFeedback, latestVersion } from './project.js';

const DIR = '.oompah';
const MIN = 60000;
const at = (dir, f) => path.join(dir, DIR, f);
const read = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
// written aside then renamed, so the other side never reads half a file
const write = (dir, f, data) => {
  fs.mkdirSync(path.join(dir, DIR), { recursive: true });
  const tmp = at(dir, `${f}.${process.pid}.tmp`);
  fs.writeFileSync(tmp, JSON.stringify(data) + '\n'); fs.renameSync(tmp, at(dir, f));
};
const setAgent = (dir, state, ms, more = {}) => write(dir, 'agent.json', { state, until: Date.now() + ms, pid: process.pid, ...more });

export function readAgent(dir) { const a = read(at(dir, 'agent.json')); return a && a.until > Date.now() ? a : null; }
export function clearAgent(dir) { fs.rmSync(at(dir, 'agent.json'), { force: true }); }
export function sendToAgent(dir) { write(dir, 'sent.json', { at: new Date().toISOString() }); }

/** What the working agent was given, so that filing it leaves alone whatever the singer added since. */
export function takenFeedback(dir) { const a = readAgent(dir); return a && a.state === 'working' ? a.took : null; }

/**
 * The version to build on: the newest, unless the singer went back to an older one and gave their feedback there.
 * As soon as a version newer than those they knew is saved, that one counts again. Returns a file name, or null.
 */
export function versionToEdit(dir) {
  const newest = latestVersion(dir)?.file || null, fb = takenFeedback(dir) || readFeedback(dir);
  const open = fb && ['marks', 'edits', 'lyrics'].some((k) => fb[k]?.length);
  return open && fb.version && fb.newest === newest && fs.existsSync(path.join(dir, path.basename(fb.version))) ? path.basename(fb.version) : newest;
}

/** Resolves with the feedback when the singer presses Send, 'timeout' after `minutes`, or 'replaced' if another agent listens. */
export function waitForFeedback(dir, { minutes = 25, every = 400 } = {}) {
  const end = Date.now() + minutes * MIN;
  let beat = 0;
  const listening = (ms = 15000) => setAgent(dir, 'listening', ms);
  const mine = () => { const a = readAgent(dir); return !a || a.pid === process.pid; };
  listening();
  return new Promise((resolve) => {
    const step = () => {
      if (!mine()) return resolve('replaced');
      if (fs.existsSync(at(dir, 'sent.json'))) {
        fs.rmSync(at(dir, 'sent.json'), { force: true });
        const fb = readFeedback(dir);
        if (fb && ['marks', 'edits', 'lyrics'].some((k) => fb[k]?.length)) { setAgent(dir, 'working', 45 * MIN, { took: fb }); return resolve(fb); }
      }
      // the agent needs a moment to start listening again: what is sent meanwhile waits for it
      if (Date.now() >= end) { listening(2 * MIN); return resolve('timeout'); }
      if (Date.now() - beat > 4000) { beat = Date.now(); listening(); }
      return setTimeout(step, every);
    };
    step();
  });
}
