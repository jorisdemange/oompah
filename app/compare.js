/* What changed between two versions of one voice. Shared by the player (a plain script) and the CLI (lib/diff.js),
   so "N changes" means the same thing in both.
   Notes are { p: pitch, q: start, len: length }, start and length in quarter notes, not seconds or ticks: a tempo change
   or a file with another resolution must not make every note look different.
   Returns [{ kind: 'changed' | 'moved' | 'removed' | 'added' | 'length', a: old note, b: new note }]. */
globalThis.compareNotes = (A, B) => {
  const key = (n) => `${n.p}@${n.q.toFixed(3)}`;
  const inA = new Map(A.map((n) => [key(n), n])), inB = new Set(B.map(key));
  let gone = A.filter((n) => !inB.has(key(n)));
  const added = B.filter((n) => !inA.has(key(n)));
  // pair what disappeared with what appeared; `far` says how far apart two notes are, or Infinity if they don't belong together
  const pair = (kind, far) => {
    const out = [];
    gone = gone.filter((a) => {
      let best = -1, d = Infinity;
      added.forEach((b, j) => { const x = far(a, b); if (x < d) { d = x; best = j; } });
      if (best < 0) return true;
      out.push({ kind, a, b: added.splice(best, 1)[0] });
      return false;
    });
    return out;
  };
  const changed = pair('changed', (a, b) => (Math.abs(a.q - b.q) < 0.01 ? Math.abs(a.p - b.p) : Infinity));
  const moved = pair('moved', (a, b) => (a.p === b.p && Math.abs(a.q - b.q) <= 1.001 ? Math.abs(a.q - b.q) : Infinity));
  const length = [];
  B.forEach((b) => { const a = inA.get(key(b)); if (a && Math.abs(a.len - b.len) > 0.05) length.push({ kind: 'length', a, b }); });
  return [...changed, ...moved, ...gone.map((a) => ({ kind: 'removed', a })), ...added.map((b) => ({ kind: 'added', b })), ...length];
};
