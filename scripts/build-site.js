// The website: the player, the MIDI library and the demo song, as plain files in site/. Nothing else from the project goes in.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { whereJs } from '../server/server.js';
import { listVersions, readProject } from '../lib/project.js';
import { demoProject } from '../lib/songs.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(process.argv[2] || path.join(ROOT, 'site')), demo = path.join(ROOT, 'examples', 'symphonie-en-jean-majeur');
fs.rmSync(path.join(out, 'demo'), { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'app'), out, { recursive: true });
fs.writeFileSync(path.join(out, 'where.js'), whereJs());
fs.mkdirSync(path.join(out, 'vendor'), { recursive: true }); fs.mkdirSync(path.join(out, 'demo'), { recursive: true });
fs.copyFileSync(createRequire(import.meta.url).resolve('@tonejs/midi/build/Midi.js'), path.join(out, 'vendor', 'Midi.js'));
const versions = listVersions(demo).map((v) => ({ file: v.file, at: `v${v.version}.mid` })), { file } = versions.at(-1);
for (const v of versions) fs.copyFileSync(path.join(demo, v.file), path.join(out, 'demo', v.at));
fs.writeFileSync(path.join(out, 'demo', 'song.json'), JSON.stringify({ versions, project: demoProject(readProject(demo), file) }));

// offline: the list of files with their fingerprints. './' is index.html, as the browser asks for it
const files = {}, walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (!/^\.|\.(txt|md)$|^sw\.js$/.test(f.name)) { const at = path.relative(out, p).split(path.sep).join('/'); files[at === 'index.html' ? './' : at] = 'sha256-' + createHash('sha256').update(fs.readFileSync(p)).digest('base64'); } } };
walk(out);
const sw = fs.readFileSync(path.join(ROOT, 'scripts', 'sw.js'), 'utf8'), list = JSON.stringify(files, Object.keys(files).sort(), 1);
fs.writeFileSync(path.join(out, 'sw.js'), sw.replace('__VERSION__', createHash('sha256').update(sw + list).digest('hex').slice(0, 12)).replace('__FILES__', () => list));
console.log(`Website in ${out}`);
