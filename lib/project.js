// A project is a folder: MIDI versions + project.json + feedback.json (+ AGENTS.md for the agent).
import fs from 'node:fs';
import path from 'node:path';

export const PROJECT_FILE = 'project.json';
export const FEEDBACK_FILE = 'feedback.json';
export const HISTORY_DIR = 'feedback-history';

const isMidi = (f) => /\.midi?$/i.test(f);

/** "Song v12.mid" / "song-v12.mid" / "song_v12.midi" -> 12; null if unnumbered. */
export function versionNumber(file) {
  const m = path.basename(file).match(/[\s_-]v(\d+)\.midi?$/i);
  return m ? +m[1] : null;
}

/** Text before the version suffix: "Song v12.mid" -> "Song". */
export function baseName(file) {
  return path.basename(file).replace(/\.midi?$/i, '').replace(/[\s_-]v\d+$/i, '');
}

export function readProject(dir) {
  const p = path.join(dir, PROJECT_FILE);
  if (!fs.existsSync(p)) return null;
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); }
  catch (e) { throw new Error(`${PROJECT_FILE} is not valid JSON: ${e.message}`); }
}

export function writeProject(dir, proj) {
  fs.writeFileSync(path.join(dir, PROJECT_FILE), JSON.stringify(proj, null, 2) + '\n');
}

/**
 * MIDI files in the folder, oldest version first.
 * Numbered files sort by number; unnumbered ones by modification time, before numbered ones.
 */
export function listVersions(dir) {
  const files = fs.readdirSync(dir).filter(isMidi);
  return files
    .map((f) => {
      const st = fs.statSync(path.join(dir, f));
      return { file: f, version: versionNumber(f), mtime: st.mtimeMs, size: st.size };
    })
    .sort((a, b) => {
      if (a.version !== null && b.version !== null) return a.version - b.version || a.mtime - b.mtime;
      if (a.version === null && b.version === null) return a.mtime - b.mtime;
      return a.version === null ? -1 : 1;
    });
}

export function latestVersion(dir) {
  const v = listVersions(dir);
  return v.length ? v[v.length - 1] : null;
}

/** File name the next version should have, e.g. "Song v30.mid". */
export function nextVersionName(dir) {
  const proj = readProject(dir) || {};
  const last = latestVersion(dir);
  const base = proj.versionPrefix || (last ? baseName(last.file) : (proj.title || 'Song'));
  const n = last && last.version !== null ? last.version + 1 : (last ? 2 : 1);
  return `${base} v${n}.mid`;
}

/** Resolve a CLI argument (file, folder or nothing) to { dir, file }. */
export function resolveTarget(arg) {
  const p = path.resolve(arg || '.');
  if (!fs.existsSync(p)) throw new Error(`Not found: ${p}`);
  if (fs.statSync(p).isDirectory()) {
    const last = latestVersion(p);
    if (!last) throw new Error(`No .mid file in ${p}`);
    return { dir: p, file: path.join(p, last.file) };
  }
  return { dir: path.dirname(p), file: p };
}

export function readFeedback(dir) {
  const p = path.join(dir, FEEDBACK_FILE);
  if (!fs.existsSync(p)) return null;
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
}

export function writeFeedback(dir, fb) {
  fs.writeFileSync(path.join(dir, FEEDBACK_FILE), JSON.stringify(fb, null, 2) + '\n');
}

/** Move the current feedback into feedback-history/ and leave an empty one, so the app shows a clean slate. */
export function archiveFeedback(dir, note) {
  const fb = readFeedback(dir);
  if (!fb) return null;
  const h = path.join(dir, HISTORY_DIR);
  fs.mkdirSync(h, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const name = `${stamp}${fb.version ? ' ' + baseName(fb.version) + (versionNumber(fb.version) ? ' v' + versionNumber(fb.version) : '') : ''}.json`;
  fs.writeFileSync(path.join(h, name), JSON.stringify({ ...fb, handled: { at: new Date().toISOString(), note: note || '' } }, null, 2) + '\n');
  writeFeedback(dir, { version: fb.version, updated: new Date().toISOString(), marks: [], edits: [], lyrics: [] });
  return path.join(HISTORY_DIR, name);
}
