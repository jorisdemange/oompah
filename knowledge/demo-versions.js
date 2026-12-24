// Writes v1 to v4 of the demo, working backwards from the recorded arrangement (v5, which was v29 while it was being made).
// They are made up for the demo, so that there is a history to look through and compare, but each one is a stage the real
// arrangement went through: see waltz-arrangement-history.md. Run: node knowledge/demo-versions.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Midi, parseNote } from '../lib/music.js';
import { readProject, writeProject } from '../lib/project.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'examples', 'symphonie-en-jean-majeur');
const name = (n) => `Symphonie en Jean majeur v${n}.mid`;
const midi = new Midi(fs.readFileSync(path.join(DIR, name(5)))), Q = midi.header.ppq;
const [M1, M2, M3, HIGH, LOW, BASS] = midi.tracks.filter((t) => t.notes.length), ALL = [M1, M2, M3, HIGH, LOW, BASS];
const at = (bar, beat = 1) => ((bar - 1) * 3 + beat - 1) * Q;
const bars = (t, a, b = a) => t.notes.filter((n) => n.ticks >= at(a) - Q / 8 && n.ticks < at(b + 1) - Q / 8);
const clear = (t, a, b) => { const out = new Set(bars(t, a, b)); t.notes = t.notes.filter((n) => !out.has(n)); };
const add = (t, ticks, midi, durationTicks, velocity) => { t.addNote({ ticks, midi, durationTicks: Math.round(durationTicks), velocity }); t.notes.sort((a, b) => a.ticks - b.ticks); };
const loud = new Map(ALL.map((t) => [t, t.notes[Math.floor(t.notes.length / 2)].velocity]));
const sing = (t, bar, beat, note, beats) => add(t, at(bar, beat), parseNote(note), beats * Q, loud.get(t));
const oompah = (bar, oom, low, high) => { [HIGH, LOW, BASS].forEach((t) => clear(t, bar)); sing(BASS, bar, 1, oom, 0.76); for (const b of [2, 3]) { sing(LOW, bar, b, low, 0.57); sing(HIGH, bar, b, high, 0.57); } };
const copy = (to, from, a, b, semitones) => { clear(to, a, b); bars(from, a, b).forEach((n) => add(to, n.ticks, n.midi + semitones, n.durationTicks, loud.get(to))); };
const tempo = (bpm) => { midi.header.tempos = [{ bpm, ticks: 0 }]; midi.header.update(); };
const save = (n) => fs.writeFileSync(path.join(DIR, name(n)), Buffer.from(midi.toArray()));

// v4: no breath before "Yves", a one-note clap, and the waltz runs at full speed into a chord that just stops
for (const bar of [36, 40, 74, 78, 148, 152]) { sing(HIGH, bar, 2, 'G4', 0.57); sing(LOW, bar, 2, 'Eb4', 0.57); }
for (const t of ALL) { clear(t, 1); sing(t, 1, 1, 'C4', 0.5); bars(t, 156, 159).filter((n) => n.ticks > at(156)).forEach((n) => { t.notes.splice(t.notes.indexOf(n), 1); }); }
oompah(156, 'C4', 'Eb4', 'G4'); oompah(157, 'G3', 'Eb4', 'G4'); oompah(158, 'C4', 'Eb4', 'G4');
[['C5', M1], ['Eb4', M2], ['C4', M3], ['G4', HIGH], ['Eb4', LOW], ['C4', BASS]].forEach(([note, t]) => sing(t, 159, 1, note, 1));
tempo(170); save(4);

// v3: pahs above the lead in the choruses, Melody 3 only doubles the tune in verses 2 and 3, no held chords after the bridge
for (const bar of [35, 39, 73, 77, 147, 151]) { bars(HIGH, bar).forEach((n) => { n.midi = parseNote('C5'); }); bars(LOW, bar).forEach((n) => { n.midi = parseNote('Ab4'); }); }
copy(M3, M1, 48, 63, 0); copy(M3, M1, 122, 137, 0);
oompah(116, 'Eb4', 'G4', 'Bb4'); oompah(117, 'G3', 'G4', 'B4');
for (const [bar, beat] of [[100, 3], [101, 2], [101, 3], [108, 3], [109, 2], [109, 3]]) M1.notes.find((n) => Math.abs(n.ticks - at(bar, beat)) < Q / 8).midi = parseNote('Ab4');
save(3);

// v2: the bass an octave lower, and Melody 3 sings the tune an octave down: far too low for the singer
bars(BASS, 2, 159).forEach((n) => { n.midi -= 12; });
copy(M3, M1, 2, 158, -12);
save(2);

// v1: the tune and the oom-pah-pah, slower. The other two voices only join for the clap and the last chord
clear(M2, 2, 158); clear(M3, 2, 158); tempo(150); save(1);

const notes = {
  1: 'First sketch: the tune and the oom-pah-pah',
  2: 'Melodies 2 and 3 join in, and the tempo goes from 150 to 170',
  3: 'Nothing below G3 any more: bass up an octave, and Melody 3 sings harmonies instead of the tune an octave down',
  4: 'Choruses: pahs under the lead. Verses 2 and 3: Melody 3 gets its own line. Held chords after the bridge',
  5: 'A breath before each "Yves", a bigger clap, and an ending that slows down into one long chord',
};
const project = readProject(DIR); project.changelog = Object.entries(notes).map(([n, note]) => ({ version: name(n), note })); writeProject(DIR, project);
