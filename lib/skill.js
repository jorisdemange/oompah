// Installs the agent skill (skill/oompah) where Claude Code and Codex look for a user's skills.
// It copies whatever is in the folder, so rewriting the skill never needs a change here.
// A small record of what was installed tells an old copy (safe to update) from one the user edited (left alone).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';

const RECORD = '.installed.json';

export function agents(home = os.homedir(), env = process.env) {
  const claude = env.CLAUDE_CONFIG_DIR || path.join(home, '.claude');
  return {
    claude: { name: 'Claude Code', home: claude, found: fs.existsSync(claude) },
    codex: { name: 'Codex', home: path.join(home, '.agents'), found: [env.CODEX_HOME || path.join(home, '.codex'), path.join(home, '.agents')].some((d) => fs.existsSync(d)) },
  };
}

/** { "SKILL.md": hash, "references/edit-ops.md": hash, ... } */
function hashes(dir, sub = '') {
  const out = {};
  fs.readdirSync(path.join(dir, sub), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).forEach((e) => {
    const rel = sub ? `${sub}/${e.name}` : e.name;
    if (e.name === '.DS_Store' || rel === RECORD) return;
    if (e.isDirectory()) Object.assign(out, hashes(dir, rel));
    else out[rel] = createHash('sha256').update(fs.readFileSync(path.join(dir, rel))).digest('hex');
  });
  return out;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Returns { status: 'installed' | 'updated' | 'current' | 'edited' | 'linked', to, backup? }. */
export function installSkill(source, agentHome, { version, force = false } = {}) {
  const to = path.join(agentHome, 'skills', path.basename(source));
  const st = fs.lstatSync(to, { throwIfNoEntry: false });
  if (st && st.isSymbolicLink()) return { status: 'linked', to };
  const fresh = hashes(source);
  const record = () => fs.writeFileSync(path.join(to, RECORD), JSON.stringify({ version, files: fresh }, null, 2) + '\n');
  let backup;
  if (st) {
    const now = hashes(to);
    if (same(now, fresh)) { record(); return { status: 'current', to }; }
    let before = null;
    try { before = JSON.parse(fs.readFileSync(path.join(to, RECORD), 'utf8')).files; } catch { /* copied by hand: no record */ }
    if (!same(now, before)) {
      if (!force) return { status: 'edited', to };
      // outside skills/, or the agent would load both
      backup = path.join(agentHome, `oompah-skill-backup-${new Date().toISOString().replace(/[:.]/g, '-')}`);
      fs.renameSync(to, backup);
    } else fs.rmSync(to, { recursive: true });
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.cpSync(source, to, { recursive: true });
  record();
  return { status: st ? 'updated' : 'installed', to, backup };
}
