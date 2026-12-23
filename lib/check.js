// Singability checks. An agent runs these before handing a version back; the singer sets the rules in project.json.
//
// project.json:
//   "voices":      [{ "name": "1. Melody 1 (lead)", "range": ["G3", "D5"] }, ...]
//   "constraints": {
//     "lowest": "G3", "highest": "D5",        // for every voice (one singer: their whole range)
//     "maxLeap": 9,                            // semitones between consecutive notes in a voice
//     "keepBelow": [["6. Oom bass", "5. Pah low"]],  // first voice must stay strictly under the second whenever both sound
//     "monophonic": true,                      // one note at a time per voice (a voice is one singer)
//     "skip": [{ "from": "1.1", "to": "1.3", "why": "clap cluster, on purpose" }]   // spans the checks leave alone
//   }
import { grid, voices, noteName, parseNote, findVoice } from './music.js';

export function check(midi, proj = {}) {
  const g = grid(midi);
  const C = proj.constraints || {};
  const issues = [];
  const skips = (C.skip || []).map((x) => [g.ticks(x.from), g.ticks(x.to) + 1]);
  const skipped = (tk) => tk !== null && skips.some(([a, z]) => tk >= a && tk < z);
  const add = (level, rule, voice, tk, msg) => { if (!skipped(tk)) issues.push({ level, rule, voice, pos: tk === null ? null : g.pos(tk), msg }); };
  const lo = C.lowest != null ? parseNote(C.lowest) : null;
  const hi = C.highest != null ? parseNote(C.highest) : null;
  const maxLeap = C.maxLeap != null ? C.maxLeap : 12;
  const vs = voices(midi);

  vs.forEach((v) => {
    const spec = (proj.voices || []).find((x) => x.name === v.name) || {};
    const r = spec.range ? spec.range.map(parseNote) : null;
    const notes = v.track.notes.slice().sort((a, b) => a.ticks - b.ticks);
    notes.forEach((n, i) => {
      if (lo !== null && n.midi < lo) add('error', 'lowest', v.name, n.ticks, `${noteName(n.midi)} is below the lowest note ${noteName(lo)}`);
      if (hi !== null && n.midi > hi) add('error', 'highest', v.name, n.ticks, `${noteName(n.midi)} is above the highest note ${noteName(hi)}`);
      if (r && (n.midi < r[0] || n.midi > r[1])) add('error', 'range', v.name, n.ticks, `${noteName(n.midi)} is outside this voice's range ${noteName(r[0])}–${noteName(r[1])}`);
      const prev = notes[i - 1];
      if (prev) {
        if (C.monophonic !== false && prev.ticks + prev.durationTicks > n.ticks + 1) {
          add('error', 'overlap', v.name, n.ticks, prev.ticks === n.ticks
            ? `two notes at once (${noteName(prev.midi)} and ${noteName(n.midi)}); one singer can only sing one`
            : `${noteName(prev.midi)} is still held when ${noteName(n.midi)} starts`);
        }
        const leap = Math.abs(n.midi - prev.midi);
        const gap = n.ticks - (prev.ticks + prev.durationTicks);
        if (leap > maxLeap && gap < g.beatTicks(n.ticks) * 2) add('warning', 'leap', v.name, n.ticks, `leap of ${leap} semitones (${noteName(prev.midi)} → ${noteName(n.midi)}) with little time to breathe`);
      }
    });
  });

  (C.keepBelow || []).forEach(([a, b]) => {
    const A = findVoice(midi, a), B = findVoice(midi, b);
    if (!A || !B) { add('warning', 'config', null, null, `keepBelow: voice not found (${!A ? a : b})`); return; }
    A.track.notes.forEach((n) => {
      const over = B.track.notes.find((m) => m.ticks < n.ticks + n.durationTicks && n.ticks < m.ticks + m.durationTicks && n.midi >= m.midi);
      if (over) add('error', 'keepBelow', A.name, Math.max(n.ticks, over.ticks), `${noteName(n.midi)} is not under ${B.name} (${noteName(over.midi)})`);
    });
  });

  // Seconds between voices sounding together: information, not errors (some are wanted).
  let seconds = 0;
  const firstSeconds = [];
  vs.forEach((v, i) => vs.slice(i + 1).forEach((w) => v.track.notes.forEach((n) => w.track.notes.forEach((m) => {
    if (m.ticks < n.ticks + n.durationTicks && n.ticks < m.ticks + m.durationTicks && !skipped(Math.max(n.ticks, m.ticks))) {
      const d = Math.abs(n.midi - m.midi);
      if (d === 1 || d === 2) { seconds++; if (firstSeconds.length < 12) firstSeconds.push(`${g.pos(Math.max(n.ticks, m.ticks))} ${v.name} ${noteName(n.midi)} / ${w.name} ${noteName(m.midi)}`); }
    }
  }))));
  if (seconds) add('info', 'seconds', null, null, `${seconds} places where two voices sit a second apart (may be intended). First ones: ${firstSeconds.join('; ')}`);

  const order = { error: 0, warning: 1, info: 2 };
  issues.sort((a, b) => order[a.level] - order[b.level] || (a.pos && b.pos ? g.ticks(a.pos) - g.ticks(b.pos) : 0));
  return issues;
}

export function formatIssues(issues) {
  if (!issues.length) return 'All checks pass.';
  const n = (l) => issues.filter((i) => i.level === l).length;
  const head = `${n('error')} error(s), ${n('warning')} warning(s), ${n('info')} note(s)`;
  return head + '\n' + issues.map((i) => `  ${i.level.toUpperCase().padEnd(7)} ${i.pos ? i.pos.padEnd(7) : ''.padEnd(7)} ${i.voice ? i.voice + ': ' : ''}${i.msg} [${i.rule}]`).join('\n');
}
