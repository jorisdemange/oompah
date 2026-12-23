// What changed between two versions, voice by voice (matched by voice name).
import { grid, voices, noteName } from './music.js';

export function diff(a, b) {
  const ga = grid(a), gb = grid(b);
  const va = voices(a), vb = voices(b);
  const out = [];
  const names = [...new Set([...va.map((v) => v.name), ...vb.map((v) => v.name)])];
  names.forEach((name) => {
    const A = (va.find((v) => v.name === name) || { track: { notes: [] } }).track.notes;
    const B = (vb.find((v) => v.name === name) || { track: { notes: [] } }).track.notes;
    // seconds are compared, not ticks, so files with a different resolution still match
    const key = (n) => `${n.midi}@${n.time.toFixed(3)}`;
    const ka = new Map(A.map((n) => [key(n), n])), kb = new Map(B.map((n) => [key(n), n]));
    const gone = A.filter((n) => !kb.has(key(n)));
    const added = B.filter((n) => !ka.has(key(n)));
    // a note removed and one added at the same moment = a pitch change
    gone.slice().forEach((n) => {
      const j = added.findIndex((m) => Math.abs(m.time - n.time) < 0.005);
      if (j >= 0) {
        const m = added[j];
        out.push({ voice: name, kind: 'changed', pos: gb.pos(m.ticks), from: noteName(n.midi), to: noteName(m.midi) });
        added.splice(j, 1); gone.splice(gone.indexOf(n), 1);
      }
    });
    gone.forEach((n) => out.push({ voice: name, kind: 'removed', pos: ga.pos(n.ticks), from: noteName(n.midi) }));
    added.forEach((m) => out.push({ voice: name, kind: 'added', pos: gb.pos(m.ticks), to: noteName(m.midi) }));
    // same note, different length
    B.forEach((m) => { const n = ka.get(key(m)); if (n && Math.abs(n.duration - m.duration) > 0.02) out.push({ voice: name, kind: 'length', pos: gb.pos(m.ticks), from: noteName(n.midi), beats: [ga.beats(n.ticks, n.durationTicks), gb.beats(m.ticks, m.durationTicks)] }); });
  });
  return out;
}

export function formatDiff(changes) {
  if (!changes.length) return 'No note changes.';
  return `${changes.length} change(s)\n` + changes.map((c) => {
    if (c.kind === 'changed') return `  ${c.pos.padEnd(7)} ${c.voice}: ${c.from} → ${c.to}`;
    if (c.kind === 'removed') return `  ${c.pos.padEnd(7)} ${c.voice}: removed ${c.from}`;
    if (c.kind === 'added') return `  ${c.pos.padEnd(7)} ${c.voice}: added ${c.to}`;
    return `  ${c.pos.padEnd(7)} ${c.voice}: ${c.from} length ${c.beats[0]} → ${c.beats[1]} beats`;
  }).join('\n');
}
