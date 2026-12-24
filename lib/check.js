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
//   "lyrics": { "tokens": { "Y": { "name": "Yves", "syllables": 1, "breath": true } }, ... }
//                                              // syllables: notes the word needs; breath: a rest is wanted just before it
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
  vs.forEach((v, i) => vs.slice(i + 1).forEach((w) => v.track.notes.forEach((n) => w.track.notes.forEach((m) => {
    if (m.ticks < n.ticks + n.durationTicks && n.ticks < m.ticks + m.durationTicks && [1, 2].includes(Math.abs(n.midi - m.midi))) {
      add('info', 'second', v.name, Math.max(n.ticks, m.ticks), `${noteName(n.midi)} is a second away from ${w.name} (${noteName(m.midi)})`);
    }
  }))));

  const lines = vs.map((v) => ({ name: v.name, notes: v.track.notes.slice().sort((a, b) => a.ticks - b.ticks) }));
  checkLyrics(proj.lyrics, g, lines, add);

  const order = { error: 0, warning: 1, info: 2 };
  issues.sort((a, b) => order[a.level] - order[b.level] || (a.pos && b.pos ? g.ticks(a.pos) - g.ticks(b.pos) : 0));
  return issues;
}

/** Words against notes: every word needs someone singing it, from its first beat, with enough notes and (if asked) a breath before. */
function checkLyrics(L, g, lines, add) {
  if (!L) return;
  const tokens = L.tokens || {};
  const warn = (tk, msg) => add('warning', 'lyrics', null, tk, msg);
  const hint = (tk, msg) => add('info', 'lyrics', null, tk, msg); // how people sing has exceptions: the singer's ear decides
  if (L.default != null && !tokens[L.default]) warn(null, `the default word "${L.default}" is not in lyrics.tokens`);
  (L.spans || []).forEach((s) => {
    const where = s.from === s.to ? s.from : `${s.from}–${s.to}`;
    const tok = tokens[s.token];
    if (!tok) { warn(null, `${where}: the word "${s.token}" is not in lyrics.tokens`); return; }
    const word = `"${tok.name || s.token}"`;
    let a, z;
    try { a = g.ticks(s.from); z = g.ticks(s.to); } catch (e) { warn(null, `${word}: ${e.message}`); return; }
    const outside = [[s.from, a], [s.to, z]].find(([p, tk]) => +String(p).split('.')[0] > g.bars || g.at(tk).bar !== +String(p).split('.')[0]);
    if (outside) { warn(null, `${word} ${where}: there is no beat ${outside[0]} in this arrangement`); return; }
    if (z < a) { warn(null, `${word} ${where}: ends before it starts`); return; }
    const beat = g.beatTicks(a), near = beat / 4, end = z + g.beatTicks(z);
    const sung = lines.map((v) => ({ v, notes: v.notes.filter((n) => n.ticks >= a - near && n.ticks < end - near) })).filter((x) => x.notes.length);
    if (!sung.length) { warn(a, `${word} (${where}) has no note: nobody starts singing there`); return; }
    if (!sung.some((x) => x.notes[0].ticks < a + beat - near)) {
      warn(a, `${word} (${where}) starts before anyone sings it: the first note is at ${g.pos(Math.min(...sung.map((x) => x.notes[0].ticks)))}`);
    }
    const most = Math.max(...sung.map((x) => x.notes.length));
    if (tok.syllables > most) hint(a, `${word} (${where}) has ${tok.syllables} syllables but no voice has more than ${most} note(s) there`);
    if (tok.breath) {
      const rushed = sung.filter(({ v, notes }) => {
        const prev = v.notes[v.notes.indexOf(notes[0]) - 1];
        return prev && notes[0].ticks - (prev.ticks + prev.durationTicks) < beat / 2;
      });
      if (rushed.length) hint(a, `no breath before ${word} (${where}) in ${rushed.map((x) => x.v.name).join(', ')}: leave at least half a beat of rest`);
    }
  });
}

/**
 * The report. With `before` (the issues of the version this one was made from), only errors and what is new are listed:
 * the rest was there already and the singer has heard it. `all` lists everything.
 */
export function formatIssues(issues, { before = null, since = '', all = false } = {}) {
  const key = (i) => [i.rule, i.voice, i.pos, i.msg].join('|');
  const minus = (a, b) => { const had = new Set(b.map(key)); return a.filter((i) => !had.has(key(i))); };
  const count = (L) => [['error', 'error'], ['warning', 'warning'], ['info', 'note']]
    .map(([l, word]) => [L.filter((i) => i.level === l).length, word]).filter(([n]) => n).map(([n, w]) => `${n} ${w}${n > 1 ? 's' : ''}`).join(', ');
  const line = (i) => `  ${(i.level === 'info' ? 'note' : i.level).toUpperCase().padEnd(7)} ${(i.pos || '').padEnd(7)} ${i.voice ? i.voice + ': ' : ''}${i.msg} [${i.rule}]`;
  const errors = issues.filter((i) => i.level === 'error').length;
  const out = [`${errors} error${errors === 1 ? '' : 's'}`];
  const fresh = before && !all ? minus(issues, before) : issues;
  const shown = issues.filter((i) => i.level === 'error' || fresh.includes(i));
  // a first version, or a big rewrite, can have hundreds of notes: show the first ones
  const notes = shown.filter((i) => i.level === 'info'), cut = all ? [] : notes.slice(12);
  if (before && !all) out[0] += `; new since ${since}: ${count(fresh) || 'nothing'}`;
  else if (count(issues)) out[0] = (errors ? '' : '0 errors, ') + count(issues);
  out.push(...shown.filter((i) => !cut.includes(i)).map(line));
  if (cut.length) out.push(`  … and ${cut.length} more notes`);
  if (before && !all) {
    const same = issues.filter((i) => i.level !== 'error' && !fresh.includes(i)), gone = minus(before, issues);
    if (gone.length) out.push(`  Solved since ${since}: ${count(gone)}`);
    if (same.length) out.push(`  Already in ${since}: ${count(same)}`);
  }
  if (cut.length || shown.length < issues.length) out.push('  To list everything: oompah check --all');
  return out.join('\n');
}
