// Note-level edits as data, so an agent never has to hand-write MIDI.
// Every op names a voice (number, name or part of a name) and a position "bar.beat".
//
//   { "op": "set",       "voice": "Melody 3", "at": "129.1", "from": "C5", "to": "B4" }   change a pitch ("from" is a safety check)
//   { "op": "delete",    "voice": 2, "at": "32.1", "pitch": "G4" }                       remove a note ("pitch" optional if only one starts there)
//   { "op": "add",       "voice": "Pah low", "at": "35.2", "pitch": "D4", "beats": 1 }    add a note
//   { "op": "move",      "voice": "Melody 1", "at": "99.3", "pitch": "Ab4", "toAt": "99.2.5", "toPitch": "Eb4" }
//   { "op": "length",    "voice": "Oom bass", "at": "116.1", "beats": 3 }                 change how long a note lasts
//   { "op": "transpose", "voice": "Oom bass", "from": "1.1", "to": "159.3", "semitones": 12 }  a span, end included
//   { "op": "copy",      "voice": "Melody 3", "fromVoice": "Melody 2", "from": "40.2", "to": "42.3", "semitones": 12 }  replaces what was there
//   { "op": "clear",     "voice": "Melody 3", "from": "40.2", "to": "42.3" }
//   { "op": "tempo",     "at": "157.1", "bpm": 160 }
import { grid, findVoice, parseNote, noteName } from './music.js';

export function applyOps(midi, ops) {
  const g = grid(midi);
  const log = [];
  const tol = (tk) => g.beatTicks(tk) / 8;
  const voiceOf = (op) => {
    const v = findVoice(midi, op.voice);
    if (!v) throw new Error(`op ${JSON.stringify(op)}: no voice "${op.voice}"`);
    return v;
  };
  const noteAt = (v, at, pitch, op) => {
    const tk = g.ticks(at);
    let c = v.track.notes.filter((n) => Math.abs(n.ticks - tk) <= tol(tk));
    if (pitch != null) c = c.filter((n) => n.midi === parseNote(pitch));
    if (!c.length) throw new Error(`op ${JSON.stringify(op)}: no note${pitch != null ? ' ' + pitch : ''} starts at ${at} in ${v.name}`);
    if (c.length > 1) throw new Error(`op ${JSON.stringify(op)}: several notes start at ${at} in ${v.name}; give "pitch"`);
    return c[0];
  };
  const span = (op) => [g.ticks(op.from), g.ticks(op.to) + 1];
  const inSpan = (n, [a, z]) => n.ticks >= a && n.ticks < z;
  const addNote = (v, midiNum, ticks, durationTicks, velocity = 0.8) => v.track.addNote({ midi: midiNum, ticks, durationTicks: Math.max(1, Math.round(durationTicks)), velocity });
  const remove = (v, n) => { const i = v.track.notes.indexOf(n); if (i >= 0) v.track.notes.splice(i, 1); };

  for (const op of ops) {
    switch (op.op) {
      case 'set': {
        const v = voiceOf(op), n = noteAt(v, op.at, op.from, op);
        const to = parseNote(op.to);
        log.push(`${op.at} ${v.name}: ${noteName(n.midi)} → ${noteName(to)}`);
        n.midi = to; break;
      }
      case 'delete': {
        const v = voiceOf(op), n = noteAt(v, op.at, op.pitch, op);
        remove(v, n); log.push(`${op.at} ${v.name}: removed ${noteName(n.midi)}`); break;
      }
      case 'add': {
        const v = voiceOf(op), tk = g.ticks(op.at), p = parseNote(op.pitch);
        addNote(v, p, tk, (op.beats || 1) * g.beatTicks(tk), op.velocity);
        log.push(`${op.at} ${v.name}: added ${noteName(p)} (${op.beats || 1} beats)`); break;
      }
      case 'move': {
        const v = voiceOf(op), n = noteAt(v, op.at, op.pitch, op);
        const tk = op.toAt ? g.ticks(op.toAt) : n.ticks, p = op.toPitch != null ? parseNote(op.toPitch) : n.midi;
        log.push(`${op.at} ${v.name}: ${noteName(n.midi)} → ${g.pos(tk)} ${noteName(p)}`);
        n.ticks = tk; n.midi = p; break;
      }
      case 'length': {
        const v = voiceOf(op), n = noteAt(v, op.at, op.pitch, op);
        n.durationTicks = Math.max(1, Math.round(op.beats * g.beatTicks(n.ticks)));
        log.push(`${op.at} ${v.name}: ${noteName(n.midi)} now ${op.beats} beats`); break;
      }
      case 'transpose': {
        const v = voiceOf(op), s = span(op); let k = 0;
        v.track.notes.forEach((n) => { if (inSpan(n, s)) { n.midi += op.semitones; k++; } });
        log.push(`${op.from}–${op.to} ${v.name}: ${k} notes ${op.semitones > 0 ? '+' : ''}${op.semitones} semitones`); break;
      }
      case 'clear': {
        const v = voiceOf(op), s = span(op); const gone = v.track.notes.filter((n) => inSpan(n, s));
        gone.forEach((n) => remove(v, n)); log.push(`${op.from}–${op.to} ${v.name}: cleared ${gone.length} notes`); break;
      }
      case 'copy': {
        const v = voiceOf(op), src = findVoice(midi, op.fromVoice), s = span(op);
        if (!src) throw new Error(`op ${JSON.stringify(op)}: no voice "${op.fromVoice}"`);
        v.track.notes.filter((n) => inSpan(n, s)).forEach((n) => remove(v, n));
        const add = src.track.notes.filter((n) => inSpan(n, s));
        add.forEach((n) => addNote(v, n.midi + (op.semitones || 0), n.ticks, n.durationTicks, n.velocity));
        log.push(`${op.from}–${op.to} ${v.name}: copied ${add.length} notes from ${src.name}${op.semitones ? ` (${op.semitones > 0 ? '+' : ''}${op.semitones})` : ''}`); break;
      }
      case 'tempo': {
        const tk = g.ticks(op.at);
        midi.header.tempos = midi.header.tempos.filter((t) => t.ticks !== tk);
        midi.header.tempos.push({ ticks: tk, bpm: op.bpm });
        midi.header.tempos.sort((a, b) => a.ticks - b.ticks);
        midi.header.update();
        log.push(`${op.at}: tempo ${op.bpm}`); break;
      }
      default: throw new Error(`Unknown op "${op.op}" in ${JSON.stringify(op)}`);
    }
  }
  midi.tracks.forEach((t) => t.notes.sort((a, b) => a.ticks - b.ticks));
  return log;
}
