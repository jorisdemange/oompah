// What changed between two versions, voice by voice (matched by voice name).
import '../app/compare.js'; // defines compareNotes, shared with the player
import { grid, voices, noteName } from './music.js';

export function diff(a, b) {
  const ga = grid(a), gb = grid(b);
  const va = voices(a), vb = voices(b);
  const out = [];
  const names = [...new Set([...va.map((v) => v.name), ...vb.map((v) => v.name)])];
  const notesOf = (vs, name, midi) => ((vs.find((v) => v.name === name) || { track: { notes: [] } }).track.notes)
    .map((n) => ({ p: n.midi, q: n.ticks / midi.header.ppq, len: n.durationTicks / midi.header.ppq, n }));
  names.forEach((voice) => {
    globalThis.compareNotes(notesOf(va, voice, a), notesOf(vb, voice, b)).forEach(({ kind, a: o, b: m }) => {
      const from = o && noteName(o.n.midi), to = m && noteName(m.n.midi);
      if (kind === 'changed') out.push({ voice, kind, pos: gb.pos(m.n.ticks), from, to });
      else if (kind === 'moved') out.push({ voice, kind, pos: ga.pos(o.n.ticks), from, toPos: gb.pos(m.n.ticks) });
      else if (kind === 'removed') out.push({ voice, kind, pos: ga.pos(o.n.ticks), from });
      else if (kind === 'added') out.push({ voice, kind, pos: gb.pos(m.n.ticks), to });
      else out.push({ voice, kind, pos: gb.pos(m.n.ticks), from, beats: [ga.beats(o.n.ticks, o.n.durationTicks), gb.beats(m.n.ticks, m.n.durationTicks)] });
    });
  });
  return out;
}

export function formatDiff(changes) {
  if (!changes.length) return 'No note changes.';
  return `${changes.length} change(s)\n` + changes.map((c) => {
    if (c.kind === 'changed') return `  ${c.pos.padEnd(7)} ${c.voice}: ${c.from} → ${c.to}`;
    if (c.kind === 'moved') return `  ${c.pos.padEnd(7)} ${c.voice}: ${c.from} moved to ${c.toPos}`;
    if (c.kind === 'removed') return `  ${c.pos.padEnd(7)} ${c.voice}: removed ${c.from}`;
    if (c.kind === 'added') return `  ${c.pos.padEnd(7)} ${c.voice}: added ${c.to}`;
    return `  ${c.pos.padEnd(7)} ${c.voice}: ${c.from} length ${c.beats[0]} → ${c.beats[1]} beats`;
  }).join('\n');
}
