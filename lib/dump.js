// A readable view of an arrangement, for people and agents: one block per bar, one line per voice.
// Agents reason far better over "35.2 Ab4 (1)" than over MIDI ticks.
import path from 'node:path';
import { grid, voices, shownNames, noteName, tempoAt } from './music.js';

/** Sections and lyrics from project.json, looked up by bar / beat. */
export function projectLookups(proj) {
  const sections = (proj && proj.sections) || [];
  const sectionOf = (bar) => { const s = sections.find((x) => bar >= x.from && bar <= x.to); return s ? s.name : null; };
  return { sectionOf };
}

/** Lyrics token sung on each beat, from project.json lyrics.default + spans. */
export function lyricsPerBeat(proj, g) {
  const L = proj && proj.lyrics;
  if (!L) return null;
  const tokens = L.tokens || {};
  const out = new Map(); // "bar.beat" -> token key
  for (let bar = 1; bar <= g.bars; bar++) {
    const num = g.at(g.barStart(bar)).num;
    for (let b = 1; b <= num; b++) out.set(`${bar}.${b}`, L.default);
  }
  const key = (p) => { const [bar, beat] = p.split('.').map(Number); return bar * 100 + beat; };
  (L.spans || []).forEach((s) => {
    const a = key(s.from), z = key(s.to);
    for (const k of out.keys()) { const v = key(k); if (v >= a && v <= z) out.set(k, s.token); }
  });
  return { out, name: (k) => (tokens[k] && tokens[k].name) || k };
}

export function dump(midi, { file, proj, from = 1, to = Infinity, only = null } = {}) {
  const g = grid(midi);
  const vs = voices(midi).filter((v, i) => !only || only.some((k) => k === i + 1 || v.name.toLowerCase().includes(String(k).toLowerCase())));
  const { sectionOf } = projectLookups(proj);
  const lyr = lyricsPerBeat(proj, g);
  const lines = [];
  const ts = g.segs.map((s) => `${s.num}/${s.den}${s.bar > 1 ? ' from bar ' + s.bar : ''}`).join(', ');
  lines.push(`${file ? path.basename(file) : 'arrangement'} · ${ts} · ${tempoAt(midi, 0)} bpm · ${voices(midi).length} voices · ${g.bars} bars`);
  lines.push(`Positions are bar.beat (a fraction means between beats). Durations in beats, in brackets. Middle C = C4.`);
  const last = Math.min(to, g.bars);
  const w = Math.max(...vs.map((v) => v.name.length), 6);
  let prevBpm = tempoAt(midi, 0);
  for (let bar = Math.max(1, from); bar <= last; bar++) {
    const a = g.barStart(bar), z = g.barStart(bar + 1);
    let head = `bar ${bar}`;
    const sec = sectionOf(bar);
    if (sec && (bar === 1 || sectionOf(bar - 1) !== sec || bar === from)) head += ` [${sec}]`;
    const bpm = tempoAt(midi, a);
    if (bpm !== prevBpm) { head += ` · tempo ${bpm}`; prevBpm = bpm; }
    if (lyr) {
      const num = g.at(a).num, runs = [];
      for (let b = 1; b <= num; b++) {
        const k = lyr.out.get(`${bar}.${b}`);
        if (runs.length && runs[runs.length - 1].k === k) runs[runs.length - 1].z = b; else runs.push({ k, a: b, z: b });
      }
      head += ' · lyrics: ' + runs.map((r) => `${lyr.name(r.k)}${r.a === 1 && r.z === num ? '' : ` (${r.a}${r.z > r.a ? '–' + r.z : ''})`}`).join(', ');
    }
    lines.push(head);
    vs.forEach((v) => {
      const ns = v.track.notes.filter((n) => n.ticks >= a && n.ticks < z);
      const held = v.track.notes.find((n) => n.ticks < a && n.ticks + n.durationTicks > a + 1);
      const parts = ns.map((n) => `${+g.at(n.ticks).beat.toFixed(2)}:${noteName(n.midi)}(${g.beats(n.ticks, n.durationTicks)})`);
      const txt = parts.length ? parts.join('  ') : held ? `(holds ${noteName(held.midi)})` : '—';
      lines.push(`  ${v.name.padEnd(w)}  ${held && parts.length ? '(holds ' + noteName(held.midi) + ')  ' : ''}${txt}`);
    });
  }
  return lines.join('\n');
}

/** Short overview: voices, ranges, note counts, sections. */
export function summary(midi, { file, proj } = {}) {
  const g = grid(midi);
  const out = [`${file ? path.basename(file) : 'arrangement'} · ${g.bars} bars · ${tempoAt(midi, 0)} bpm`];
  const called = new Map(shownNames(midi, proj).map((v) => [v.n, v.shown]));
  voices(midi).forEach((v, i) => {
    const ps = v.track.notes.map((n) => n.midi);
    out.push(`  ${i + 1}. ${v.name}: ${ps.length} notes, ${noteName(Math.min(...ps))}–${noteName(Math.max(...ps))}${called.has(i + 1) ? ` (the singer calls it "${called.get(i + 1)}")` : ''}`);
  });
  if (proj && proj.sections) out.push('Sections: ' + proj.sections.map((s) => `${s.name} ${s.from}${s.to > s.from ? '–' + s.to : ''}`).join(' · '));
  return out.join('\n');
}
