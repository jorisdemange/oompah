// The singer's songs on this computer: one folder each, anywhere. A small list in ~/.oompah remembers where they are,
// and where new ones go. The songs themselves are never in there.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Midi, voices, noteName } from './music.js';
import { readProject, writeProject, listVersions, versionNumber, baseName } from './project.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXAMPLE = path.join(ROOT, 'examples', 'symphonie-en-jean-majeur');
const LIST = () => path.join(process.env.OOMPAH_HOME || path.join(os.homedir(), '.oompah'), 'songs.json');

const isDir = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
export const isSong = (dir) => { try { return isDir(dir) && listVersions(dir).length > 0; } catch { return false; } };
const read = () => { try { const l = JSON.parse(fs.readFileSync(LIST(), 'utf8')); return { home: l.home || null, songs: Array.isArray(l.songs) ? l.songs : [], opened: l.opened || {} }; } catch { return { home: null, songs: [], opened: {} }; } };
const write = (l) => { fs.mkdirSync(path.dirname(LIST()), { recursive: true }); fs.writeFileSync(LIST(), JSON.stringify(l, null, 2) + '\n'); };

/** Put a song in the list: at the top, or back where it was. */
export function remember(dir, at = 0) { const l = read(); l.songs = l.songs.filter((d) => d !== dir); l.songs.splice(at, 0, dir); l.songs = l.songs.slice(0, 100); if (!at) l.opened[dir] = Date.now(); l.opened = Object.fromEntries(Object.entries(l.opened).filter(([d]) => l.songs.includes(d))); write(l); }
/** Take it off the list. Its folder is not touched. Returns where it was in the list. */
export function forget(dir) { const l = read(), at = l.songs.indexOf(dir); l.songs = l.songs.filter((d) => d !== dir); write(l); return Math.max(0, at); }
/** Songs whose folder is still there, last opened first. */
export function knownSongs() {
  const { songs, opened } = read();
  return songs.filter(isSong).map((dir) => { const p = readProject(dir), share = readShare(dir); return { id: dir, title: p?.title || path.basename(dir), where: tidy(dir), folder: path.basename(dir), demo: !!p?.demo, sharing: share?.file, opened: opened[dir], ...details(dir) }; });
}
/** The demo as the home page shows it before it is loaded. */
export function demoOffer() { return { title: readProject(EXAMPLE).title, ...details(EXAMPLE) }; }

/** What a singer recognises a song by: { voices, seconds, file } of its newest version. Read once per file. */
const seen = new Map();
function details(dir) {
  try {
    const file = listVersions(dir).pop().file, p = path.join(dir, file), key = p + fs.statSync(p).mtimeMs;
    if (!seen.has(key)) { const m = new Midi(fs.readFileSync(p)); seen.set(key, { voices: voices(m).length, seconds: Math.round(m.duration), file }); }
    return seen.get(key);
  } catch { return {}; } // unreadable: the title will do
}

/** The song's link and its update key: stays in the song's folder, moves with it. */
const SHARE_FILE = (dir) => path.join(dir, '.oompah', 'share.json');
export function readShare(dir) { try { return JSON.parse(fs.readFileSync(SHARE_FILE(dir), 'utf8')); } catch { return null; } }
export function writeShare(dir, share) {
  if (!share) { fs.rmSync(SHARE_FILE(dir), { force: true }); return; }
  fs.mkdirSync(path.join(dir, '.oompah'), { recursive: true }); fs.writeFileSync(SHARE_FILE(dir), JSON.stringify(share, null, 2) + '\n', { mode: 0o600 });
}

/** Where new songs go: the folder the singer chose, else next to the song that is open. */
export function songsHome(dir) { const { home } = read(); return home && isDir(home) ? home : isSong(dir) ? path.dirname(dir) : dir; }
export function setHome(home) { if (!isDir(home)) throw new Error(`Not a folder: ${home}`); write({ ...read(), home }); }
export function tidy(p) { const h = os.homedir(); return p === h ? '~' : p.startsWith(h + path.sep) ? '~' + p.slice(h.length) : p; }

const free = (parent, name) => {
  const safe = String(name).replace(/[\\/:*?"<>|\x00-\x1f]/g, '-').replace(/^\.+|[. ]+$/g, '').trim().slice(0, 80) || 'Song';
  for (let n = 1; ; n++) { const p = path.join(parent, n === 1 ? safe : `${safe} ${n}`); if (!fs.existsSync(p)) return p; }
};

/** Make a project folder from a MIDI file: `dir`, or a new folder in `parent` named after the song. Returns { dir, file }. */
export function createSong({ parent, dir, bytes, name, title, lowest = null, highest = null, project = {} }) {
  const midi = new Midi(bytes); // throws on anything that isn't MIDI, before a folder is made
  if (!voices(midi).length) throw new Error('This file has no notes in it.');
  title = title || baseName(name);
  dir = dir || free(parent, title);
  fs.mkdirSync(dir, { recursive: true });
  const file = versionNumber(name) !== null ? path.basename(name) : `${title.replace(/[\\/:*?"<>|]/g, '-')} v1.mid`;
  if (!fs.existsSync(path.join(dir, file))) fs.writeFileSync(path.join(dir, file), bytes);
  if (!readProject(dir)) {
    writeProject(dir, {
      title,
      versionPrefix: baseName(file),
      voices: voices(midi).map((v) => { const ps = v.track.notes.map((n) => n.midi); return { name: v.name, range: [noteName(Math.min(...ps)), noteName(Math.max(...ps))] }; }),
      constraints: { lowest, highest, maxLeap: 9, monophonic: true, keepBelow: [] },
      sections: [],
      lyrics: null,
      notes: 'Anything the agent should know about this arrangement: style, singers, what to avoid.',
      ...project,
    });
  }
  for (const f of ['AGENTS.md', 'CLAUDE.md']) if (!fs.existsSync(path.join(dir, f))) fs.copyFileSync(path.join(ROOT, 'templates', 'AGENTS.md'), path.join(dir, f));
  return { dir, file };
}

/** The demo is the example, marked: as long as one of the versions it came with is open, Share gives the demo's own link
 *  (`…/#demo`, opened from the website itself), so copies of it don't pile up in the storage. */
export const demoProject = (p, file) => ({ ...p, title: `DEMO: ${p.title}`, demo: file });
export function copyDemo(to) { fs.cpSync(EXAMPLE, to, { recursive: true }); writeProject(to, demoProject(readProject(to), listVersions(to).pop().file)); }

/** The singer's own copy of the example. */
export function createDemo(parent) {
  const dir = path.join(parent, 'oompah-demo');
  if (isSong(dir)) return dir;
  const to = fs.existsSync(dir) ? free(parent, 'oompah-demo') : dir;
  copyDemo(to);
  return to;
}
