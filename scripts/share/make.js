// Draws general.png and jean.png from card.html: node scripts/share/make.js. Needs Playwright (npm install --no-save playwright) and Chrome.
// Run it after changing the drawing, then look at them, also cut to a square and very small.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { loadMidi, voices } from '../../lib/music.js';
import { listVersions } from '../../lib/project.js';

const here = path.dirname(fileURLToPath(import.meta.url)), demo = path.join(here, '..', '..', 'examples', 'symphonie-en-jean-majeur');

/* a few bars of the Symphonie, in the shape of tune.js. From bar 25, because all six voices can be told apart there; where they sing the same note, only one colour shows */
function symphonie(from = 72, end = 12) {
  const midi = loadMidi(path.join(demo, listVersions(demo).at(-1).file)), notes = [];
  voices(midi).forEach((voice, v) => voice.track.notes.forEach((n) => { const a = n.ticks / midi.header.ppq - from, b = a + n.durationTicks / midi.header.ppq; if (b > .05 && a < end) notes.push({ a: Math.max(0, a), b: Math.min(end, b), m: n.midi, v }); }));
  return { notes, end, low: Math.min(...notes.map((x) => x.m)), high: Math.max(...notes.map((x) => x.m)) };
}
const CARDS = {
  general: {},
  jean: { song: symphonie(), colours: [1, 2, 3, 4, 5, 6], from: 0, thick: 12, lines: ['Symphonie', 'en Jean majeur'], k: .53, y: 14, shift: -34 },
};
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(pathToFileURL(path.join(here, 'card.html')).href);
for (const [name, c] of Object.entries(CARDS)) { await p.evaluate((x) => window.card(x), c); await p.screenshot({ path: path.join(here, name + '.png') }); }
await b.close();
