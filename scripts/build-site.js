// The website: the player, the MIDI library and the demo song, as plain files in site/. Nothing else from the project goes in.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { whereJs } from '../server/server.js';
import { listVersions, readProject } from '../lib/project.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(process.argv[2] || path.join(ROOT, 'site')), demo = path.join(ROOT, 'examples', 'symphonie-en-jean-majeur');
fs.rmSync(path.join(out, 'demo'), { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'app'), out, { recursive: true });
fs.writeFileSync(path.join(out, 'where.js'), whereJs());
fs.mkdirSync(path.join(out, 'vendor'), { recursive: true }); fs.mkdirSync(path.join(out, 'demo'), { recursive: true });
fs.copyFileSync(createRequire(import.meta.url).resolve('@tonejs/midi/build/Midi.js'), path.join(out, 'vendor', 'Midi.js'));
const { file } = listVersions(demo).at(-1);
fs.copyFileSync(path.join(demo, file), path.join(out, 'demo', 'song.mid'));
fs.writeFileSync(path.join(out, 'demo', 'song.json'), JSON.stringify({ file, project: readProject(demo) }));
console.log(`Website in ${out}`);
