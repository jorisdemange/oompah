// Local server: serves the app for one project folder and keeps the app and the folder in sync.
//
//   GET  /api/project            project.json + versions + feedback
//   GET  /api/file/<name>        a MIDI version
//   POST /api/versions           body = MIDI bytes; saved as the next version (?from=<the version it was edited from>)
//   PUT  /api/feedback           body = feedback JSON from the app
//   POST /api/send               body = feedback JSON; saved, and handed to the agent running `oompah wait`
//   GET  /api/songs              the singer's songs on this computer, and where new ones go
//   POST /api/songs?name=        body = MIDI bytes; a new song folder is made for it, and opened
//   POST /api/songs/open|remove|home|demo, /api/reveal, songs/restore, songs/pick   switch, forget, undo, choose a folder
//   PUT  /api/title              body = { title } -> project.json title
//   PUT  /api/voices             body = { names: { "name in the MIDI file": "what the singer calls it" } }
//   PUT  /api/lyrics             body = { spans: [...] } -> project.json lyrics.spans
//   GET  /api/events             server-sent events: versions | project | feedback | agent
//
// No dependencies beyond Node. The folder is the source of truth: an agent writes a new version, the app shows it.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import {
  readProject, writeProject, versionsWithOrigin, logVersion, readFeedback, writeFeedback, nextVersionName, FEEDBACK_FILE, PROJECT_FILE,
} from '../lib/project.js';
import { readAgent, sendToAgent } from '../lib/agent.js';
import { remember, forget, knownSongs, demoOffer, songsHome, setHome, createSong, createDemo, isSong, tidy, readShare, writeShare } from '../lib/songs.js';
import { pickFolder, closePicker } from '../lib/pick.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const APP = path.join(here, '..', 'app');
const require = createRequire(import.meta.url);
const MIDI_LIB = require.resolve('@tonejs/midi/build/Midi.js');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.ico': 'image/x-icon', '.mid': 'audio/midi' };

/** app/where.js with the addresses from the environment, to try sharing without Cloudflare. */
export function whereJs(env = process.env) {
  let s = fs.readFileSync(path.join(APP, 'where.js'), 'utf8');
  for (const [k, v] of [['store', env.OOMPAH_STORE], ['site', env.OOMPAH_SITE]]) if (v) s = s.replace(new RegExp(`${k}: '[^']*'`), () => `${k}: ${JSON.stringify(v)}`);
  return s;
}

function showFolder(dir) {
  const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
  spawn(cmd, [dir], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

export function startServer({ dir, port = 4321, host = '127.0.0.1', quiet = false } = {}) {
  dir = path.resolve(dir); // changes when the singer opens another song
  const clients = new Set();
  // file -> its content as the app last saw it (written by us, or already announced). A change is "outside" when the
  // content differs. Not a time window: an agent may write right after the app does, and that must not be missed.
  const seen = new Map();
  const log = (...a) => { if (!quiet) console.log(...a); };
  const send = (type, data = {}) => { const msg = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`; clients.forEach((c) => c.write(msg)); };
  const content = (f) => { try { return fs.readFileSync(path.join(dir, f), 'latin1'); } catch { return null; } };
  const markSeen = (f) => seen.set(f, content(f));
  const isSeen = (f) => seen.has(f) && seen.get(f) === content(f);
  const sendFeedback = () => { markSeen(FEEDBACK_FILE); send('feedback', { feedback: readFeedback(dir) }); };
  markSeen(FEEDBACK_FILE);

  const agentState = () => readAgent(dir)?.state || null;
  const state = () => ({
    id: isSong(dir) ? dir : null, where: tidy(dir), dir, name: path.basename(dir),
    project: readProject(dir),
    versions: versionsWithOrigin(dir),
    feedback: readFeedback(dir),
    share: readShare(dir),
    next: nextVersionName(dir),
    agent: agentState(),
  });

  // is an agent listening (`oompah wait`), or working on what was sent? Asked each second, as it can also just stop
  let agent = agentState();
  const agentTimer = setInterval(() => { const a = agentState(); if (a !== agent) { agent = a; send('agent', { agent }); } }, 1000);
  agentTimer.unref();

  // watch the folder (debounced per file)
  const timers = new Map();
  let watcher = null;
  const watch = () => { try {
    watcher = fs.watch(dir, (ev, f) => {
      if (!f) return;
      clearTimeout(timers.get(f));
      timers.set(f, setTimeout(() => {
        if (!fs.existsSync(dir)) return; // the song's folder was deleted or moved: the others still open
        if (/\.midi?$/i.test(f)) { if (!isSeen(f)) log(`  new or changed: ${f}`); send('versions', { versions: versionsWithOrigin(dir), file: f }); }
        else if (f === PROJECT_FILE && !isSeen(f)) { markSeen(f); send('project', { project: readProject(dir) }); }
        else if (f === FEEDBACK_FILE && !isSeen(f)) sendFeedback();
      }, 250));
    });
  } catch (e) { log('  (could not watch the folder; reload the page to see new versions)'); } };
  watch(); if (isSong(dir)) remember(dir);
  // another song: every page showing this one starts again on it
  const openSong = (to) => {
    watcher?.close(); timers.forEach(clearTimeout); timers.clear(); seen.clear();
    dir = to; agent = agentState(); markSeen(FEEDBACK_FILE); remember(dir); watch(); log(`  opened: ${dir}`); send('song', { id: dir });
  };

  const body = (req, limit = 20e6) => new Promise((res, rej) => {
    const chunks = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > limit) { rej(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => res(Buffer.concat(chunks))); req.on('error', rej);
  });
  const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
  const safeName = (name) => { const b = path.basename(decodeURIComponent(name)); return /\.midi?$/i.test(b) ? b : null; };

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      const p = url.pathname;
      // only accept requests from this machine's pages (no other website can drive the API)
      const origin = req.headers.origin;
      // a name that points here from elsewhere (DNS rebinding) sends no Origin on reads: check the address too
      if (!/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(req.headers.host || '')) return json(res, 403, { error: 'forbidden host' });
      if (origin && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin)) return json(res, 403, { error: 'forbidden origin' });

      if (p === '/api/project' && req.method === 'GET') return json(res, 200, state());
      if (p.startsWith('/api/file/') && req.method === 'GET') {
        const f = safeName(p.slice(10)); const fp = f && path.join(dir, f);
        if (!fp || !fs.existsSync(fp)) return json(res, 404, { error: 'no such file' });
        res.writeHead(200, { 'Content-Type': 'audio/midi', 'Cache-Control': 'no-store' }); return fs.createReadStream(fp).pipe(res);
      }
      if (p === '/api/versions' && req.method === 'POST') {
        const buf = await body(req);
        if (buf.slice(0, 4).toString() !== 'MThd') return json(res, 400, { error: 'not a MIDI file' });
        const name = nextVersionName(dir), from = url.searchParams.get('from');
        if (from) logVersion(dir, { version: name, from: path.basename(from) });
        fs.writeFileSync(path.join(dir, name), buf); markSeen(name);
        log(`  saved from the app: ${name}`);
        return json(res, 200, { file: name, versions: versionsWithOrigin(dir) });
      }
      if ((p === '/api/feedback' && req.method === 'PUT') || (p === '/api/send' && req.method === 'POST')) {
        const fb = JSON.parse((await body(req, 2e6)).toString('utf8'));
        // the agent changed the file (e.g. filed the marks) and the app hasn't heard yet: the file wins
        if (!isSeen(FEEDBACK_FILE)) { sendFeedback(); return json(res, 409, { error: 'feedback changed on disk' }); }
        writeFeedback(dir, { ...fb, updated: new Date().toISOString() }); markSeen(FEEDBACK_FILE);
        if (p === '/api/send') sendToAgent(dir);
        return json(res, 200, { ok: true });
      }
      if (p === '/api/songs' && req.method === 'GET') { const home = songsHome(dir); const songs = knownSongs(); return json(res, 200, { songs, demo: songs.some((s) => s.demo) ? null : demoOffer(), home: { path: home, where: tidy(home) } }); }
      if (p === '/api/songs' && req.method === 'POST') {
        const made = createSong({ parent: songsHome(dir), bytes: await body(req), name: safeName(url.searchParams.get('name') || '') || 'Song.mid' });
        openSong(made.dir); return json(res, 200, { id: dir, where: tidy(dir) });
      }
      if (p.startsWith('/api/songs/') && req.method === 'POST') {
        const b = JSON.parse((await body(req, 1e5)).toString('utf8') || '{}'), act = p.slice(11);
        if (act === 'open') { if (!path.isAbsolute(b.id || '') || !isSong(b.id)) return json(res, 404, { error: `no song in ${b.id}` }); openSong(b.id); return json(res, 200, { id: dir }); }
        if (act === 'demo') { openSong(createDemo(songsHome(dir))); return json(res, 200, { id: dir, where: tidy(dir) }); }
        if (act === 'home') { setHome(b.path || ''); return json(res, 200, { ok: true }); }
        if (act === 'remove') return json(res, 200, { at: forget(b.id) }); // only from the list
        if (act === 'restore') { if (isSong(b.id)) remember(b.id, +b.at || 0); return json(res, 200, { ok: true }); }
        if (act === 'pick') { // the computer's own window; the page waits for the answer
          res.on('close', () => { if (!res.writableEnded) closePicker(); });
          const got = await pickFolder({ title: String(b.title || ''), button: String(b.button || 'OK'), from: songsHome(dir) });
          return got === null ? json(res, 501, { error: 'no folder window' }) : json(res, 200, { path: got, where: got && tidy(got), song: !!got && isSong(got) });
        }
      }
      if (p === '/api/share' && req.method === 'PUT') { writeShare(dir, JSON.parse((await body(req, 1e4)).toString('utf8'))); return json(res, 200, { ok: true }); }
      if (p === '/api/reveal' && req.method === 'POST') { showFolder(dir); return json(res, 200, { ok: true }); }
      if (p === '/api/lyrics' && req.method === 'PUT') {
        const { spans } = JSON.parse((await body(req, 2e6)).toString('utf8'));
        const proj = readProject(dir) || {};
        proj.lyrics = { ...(proj.lyrics || {}), spans: Array.isArray(spans) ? spans : [] };
        writeProject(dir, proj); markSeen(PROJECT_FILE);
        return json(res, 200, { ok: true });
      }
      if (p === '/api/title' && req.method === 'PUT') {
        const title = String(JSON.parse((await body(req, 1e4)).toString('utf8')).title || '').trim().slice(0, 120); if (!title) return json(res, 400, { error: 'a title is needed' });
        writeProject(dir, { ...(readProject(dir) || {}), title }); markSeen(PROJECT_FILE);
        return json(res, 200, { ok: true });
      }
      if (p === '/api/voices' && req.method === 'PUT') {
        const names = JSON.parse((await body(req, 1e5)).toString('utf8')).names || {}, proj = readProject(dir) || {};
        proj.voiceNames = Object.fromEntries(Object.entries(names).filter(([, v]) => typeof v === 'string' && v).map(([k, v]) => [k, v.slice(0, 60)]));
        if (!Object.keys(proj.voiceNames).length) delete proj.voiceNames;
        writeProject(dir, proj); markSeen(PROJECT_FILE);
        return json(res, 200, { ok: true });
      }
      if (p === '/api/events') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
        res.write('retry: 2000\n\n'); clients.add(res);
        const ping = setInterval(() => res.write(': ping\n\n'), 25000);
        req.on('close', () => { clearInterval(ping); clients.delete(res); });
        return;
      }
      // static app
      if (p === '/where.js' && (process.env.OOMPAH_STORE || process.env.OOMPAH_SITE)) { res.writeHead(200, { 'Content-Type': TYPES['.js'], 'Cache-Control': 'no-cache' }); return res.end(whereJs()); }
      if (p === '/vendor/Midi.js') { res.writeHead(200, { 'Content-Type': TYPES['.js'] }); return fs.createReadStream(MIDI_LIB).pipe(res); }
      const fp = path.normalize(path.join(APP, p === '/' ? 'index.html' : p));
      if (!fp.startsWith(APP) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      fs.createReadStream(fp).pipe(res);
    } catch (e) {
      json(res, 500, { error: String(e.message || e) });
    }
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, host, () => {
      const url = `http://${host === '127.0.0.1' ? 'localhost' : host}:${server.address().port}`;
      resolve({ url, server, close: () => { clearInterval(agentTimer); watcher && watcher.close(); clients.forEach((c) => c.end()); server.close(); } });
    });
  });
}
