// Music basics shared by the CLI, the server and the checks.
// Positions are written "bar.beat" (both from 1). A beat can carry a fraction: "35.2.5" = bar 35, halfway through beat 2.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
export const { Midi } = require('@tonejs/midi');

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** MIDI number -> "Eb4" (middle C = C4). */
export const noteName = (p) => NAMES[((p % 12) + 12) % 12] + (Math.floor(p / 12) - 1);

/** "Eb4", "E♭4", "D#3", "C♯5", "Bb", 63 -> MIDI number. */
export function parseNote(s) {
  if (typeof s === 'number') return s;
  const m = String(s).trim().replace('♭', 'b').replace('♯', '#').match(/^([A-Ga-g])([#b]?)(-?\d+)$/);
  if (!m) throw new Error(`Not a note name: "${s}" (expected something like Eb4 or G3)`);
  return (parseInt(m[3], 10) + 1) * 12 + LETTER[m[1].toUpperCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

export function loadMidi(file) {
  return new Midi(fs.readFileSync(file));
}

/**
 * The bar/beat grid of a file, from its time signatures.
 * Returns helpers to go between ticks and "bar.beat".
 */
export function grid(midi) {
  const ppq = midi.header.ppq;
  const ts = (midi.header.timeSignatures || []).slice().sort((a, b) => a.ticks - b.ticks);
  if (!ts.length || ts[0].ticks > 0) ts.unshift({ ticks: 0, timeSignature: [4, 4] });
  // segments: from tick, first bar number, beats per bar, ticks per beat
  const segs = [];
  let bar = 1;
  ts.forEach((t, i) => {
    const [num, den] = t.timeSignature;
    const beat = (ppq * 4) / den;
    const start = i === 0 ? 0 : t.ticks;
    if (i > 0) {
      const prev = segs[segs.length - 1];
      bar = prev.bar + Math.round((start - prev.start) / (prev.num * prev.beat));
    }
    segs.push({ start, bar, num, den, beat });
  });
  const segAtTick = (tk) => { let s = segs[0]; for (const x of segs) if (x.start <= tk) s = x; return s; };
  const segAtBar = (b) => { let s = segs[0]; for (const x of segs) if (x.bar <= b) s = x; return s; };
  const endTick = Math.max(midi.durationTicks, ppq);
  const last = segAtTick(endTick);
  const bars = last.bar + Math.max(0, Math.floor((endTick - 1 - last.start) / (last.num * last.beat)));

  /** ticks -> { bar, beat (1-based, may be fractional), num } */
  const at = (tk) => {
    const s = segAtTick(tk);
    const rel = (tk - s.start) / s.beat;
    const bar = s.bar + Math.floor(rel / s.num + 1e-9);
    const beat = rel - (bar - s.bar) * s.num + 1;
    return { bar, beat: Math.round(beat * 100) / 100, num: s.num, den: s.den };
  };
  /** ticks -> "bar.beat" */
  const pos = (tk) => { const a = at(tk); return `${a.bar}.${+a.beat.toFixed(2)}`; };
  /** "bar.beat" or {bar, beat} -> ticks */
  const ticks = (p) => {
    let bar, beat;
    if (typeof p === 'object') ({ bar, beat } = p);
    else {
      const m = String(p).trim().match(/^(\d+)(?:\.(\d+(?:\.\d+)?))?$/);
      if (!m) throw new Error(`Not a position: "${p}" (expected bar.beat, e.g. 35.2 or 35.2.5)`);
      bar = +m[1]; beat = m[2] ? +m[2] : 1;
    }
    const s = segAtBar(bar);
    return Math.round(s.start + ((bar - s.bar) * s.num + (beat - 1)) * s.beat);
  };
  /** length in ticks -> length in beats at that point */
  const beats = (tk, len) => Math.round((len / segAtTick(tk).beat) * 100) / 100;
  const beatTicks = (tk) => segAtTick(tk).beat;
  const barStart = (b) => ticks({ bar: b, beat: 1 });
  return { ppq, segs, bars, at, pos, ticks, beats, beatTicks, barStart };
}

/** Voices = tracks that have notes (drum channel excluded). */
export function voices(midi) {
  return midi.tracks
    .map((t, i) => ({ index: i, name: t.name || `Voice ${i + 1}`, track: t }))
    .filter((v) => v.track.notes.length && v.track.channel !== 9);
}

/** What the singer calls each voice, when it isn't the name in the file (project.json voiceNames): [{ n, name, shown }]. */
export function shownNames(midi, proj) {
  const names = proj?.voiceNames || {}, met = {};
  return voices(midi).map((v, i) => {
    const src = (v.track.name || '').trim() || v.track.instrument?.name || `Track ${i + 1}`; met[src] = (met[src] || 0) + 1;
    return { n: i + 1, name: v.name, shown: names[met[src] > 1 ? `${src} #${met[src]}` : src] };
  }).filter((v) => v.shown);
}

/** Find a voice by number (1-based among voices), exact name, or a name prefix/substring. */
export function findVoice(midi, key) {
  const vs = voices(midi);
  if (typeof key === 'number' || /^\d+$/.test(String(key))) {
    const v = vs[+key - 1];
    if (v) return v;
  }
  const k = String(key).toLowerCase();
  return vs.find((v) => v.name.toLowerCase() === k)
    || vs.find((v) => v.name.toLowerCase().replace(/^\d+\.\s*/, '') === k)
    || vs.find((v) => v.name.toLowerCase().includes(k))
    || null;
}

export function tempoAt(midi, tk) {
  const t = (midi.header.tempos || []).slice().sort((a, b) => a.ticks - b.ticks);
  let bpm = t.length ? t[0].bpm : 120;
  for (const x of t) if (x.ticks <= tk) bpm = x.bpm;
  return Math.round(bpm * 100) / 100;
}
