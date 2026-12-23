# Arranging for voices that real people sing

Lessons from building a six-voice a cappella arrangement over 29 versions with the singer
(Shostakovich, Waltz No. 2, "Symphonie en Jean majeur": one person recording every part on video).
Most of these were learned by getting them wrong first. They apply to any a cappella or choir work.
The full story, with bar numbers, is in `knowledge/waltz-arrangement-history.md` in the repo.

## 1. The singer's range is a hard wall, not a preference

- Ask for the lowest and highest notes each singer can sing, and their comfortable range, before writing a note.
  Record them in `project.json` (`constraints.lowest` / `highest`, per-voice `range`) and run `oompah check`.
- In the waltz the singer's floor was G3. Every note under it had to move, in every voice, including the bass.
  "It's only one note" doesn't matter: an unsingable note ruins the take.
- Comfortable range matters as much as the limits. The singer was strongest from C4 to D5; harmony lines parked
  at the bottom of the range (G3 to Bb3 for long stretches) sounded weak and were moved up into the gap between
  the voices above.
- When a line must go up for range reasons, move it to a **chord tone** of that bar (not just up an octave),
  and keep it close to the previous note.

## 2. Keep each voice's job clear

A waltz accompaniment for voices worked best as: **oom** (bass, beat 1), **pah-pah** (two voices, beats 2 and 3),
and three melody voices (lead plus two harmonies). Six lines for one singer is plenty.

- The **bass must stay under the pahs**. Where the bass met or crossed the low pah, it sounded wrong immediately.
  Fix: drop the bass to a chord tone below (G3, the pedal, was often right), or move the pahs.
- The **pahs stay under the lead**. Pahs above the melody steal it. In one chorus bar the pahs (C5/A♭4) sat above the
  lead; the singer moved them down to F4/D4, doubling the melody's chord. Apply such a fix to **every repeat**
  of that bar, not just the one that was marked.
- **One voicing per bar for the pahs** (same two notes on beats 2 and 3): close position, a third or fourth apart,
  in the singer's range, avoiding seconds against the melody and the bass, moving as little as possible from
  the previous bar.
- The lead must stand out. In the mix, Melody 1 is the most prominent, Melodies 2 and 3 next, the accompaniment behind.

## 3. Harmony lines: real notes, not lazy doubling

- A harmony voice that just doubles the lead an octave lower adds little and often lands too low.
  Give it a **real harmony note**: a chord tone, a third or sixth from the lead when possible.
- **No seconds against the lead or the other melody voice** (minor/major second, or a seventh/ninth that
  folds into one). These were the most common complaint. Some seconds are wanted (passing tension); flag them,
  don't ban them blindly: `oompah check` lists them as information.
- **Keep the melody voices in order** where they start together: highest note to Melody 1, lowest to Melody 3,
  unless crossing is a deliberate effect (in the waltz, Melody 3 jumps **above** the lead, a sixth higher,
  for the third repetition of each chorus: a planned lift, not an accident).
- **Smooth lines**: each harmony note as close as possible to the previous one. Big leaps with no breath are hard
  to sing in tune. `check` warns on leaps over the `maxLeap` limit.
- **Close harmony right under the lead** works for brighter sections (a bridge, a lead-in): build Melodies 2 and 3
  from the chord the pahs and bass sing in that bar, stacked just below the lead.

- **Parallel fifths and octaves** between two voices make them sound like one. In classical part-writing they are avoided;
  in a cappella pop or a waltz bass line they can be fine. `check` lists them as information: look at each one that
  involves the lead or the bass, and keep it only if it sounds right. Unisons aren't listed.

## 4. Breaths, lyrics and syllables

- A single singer needs **breaths**. Before a short exclamation (each "Yves" in the waltz), remove the pah
  on the beat just before it so there is a breath and the word pops. Set `breath: true` on that word in `project.json`
  and `oompah check` watches it.
- Fit syllables to beats: "É-lo-die" has three syllables and a waltz bar has three beats: one syllable per beat.
  "Jean" is one syllable and can be held or repeated. Lyrics live in `project.json` (`lyrics.tokens` and `spans`),
  shown as a coloured strip above the notes.
- Match words to musical moments: the main name on the main theme, the second name on a contrasting section,
  a short word as a punctuation.

## 5. Transitions and endings carry the emotion

- Transitions need **held chords**, not the oom-pah pattern: at the end of the bridge, the pahs and bass hold the melody's
  chord from the downbeat, then a dark dominant (G7 with E♭ falling to D) resolves to the tonic on the next downbeat.
- **Repeat a held chord** to give the ear time before a change (start of Bridge B: bar 1 repeats bar 2's E♭ chord,
  bar 2 becomes E♭7 to lead into A♭).
- The **grand final**: drop the pahs on beat 2 of the bar before, a short dominant on beat 3, a breath (tempo drops),
  then one big tonic chord held for bars, **every voice moving by step** into it
  (M1 G4→C5, M2 F4→E♭4, M3 B3→C4, pah high F4→G4, pah low D4→E♭4, bass →C4). Slow the tempo over the last bars.
- An opening "clap": every voice sings a short three-note cluster of the tonic chord on beat 1, which sounds like a clap.

## 6. Working with the singer

- The singer marks bars in the player and comments in plain words ("too low", "sounds wrong here", "raise this").
  Translate the comment into a musical cause before changing notes: *why* does it sound wrong (a second against the
  lead? the bass above the pahs? out of range?), then fix the cause everywhere it occurs, not only in the marked bar.
- Edits the singer makes in the player were heard and approved: apply them **exactly**, then keep them through every
  later regeneration (in the waltz they were carried as a list of `[voice, bar, beat, from, to]` in the generator).
- Never regress a fix. Each new version must keep every earlier decision. Before handing back, run `oompah diff`
  against the previous version and check that only what was asked changed.
- Say what changed, in bar numbers and note names, in one short list. The singer reads it next to the player.

## 7. Process that worked

1. Start from a source (an orchestral MIDI or score) and an agreed **structure**: which sections, in what order,
   how long (the waltz cut the piece to about 2:50 at 170 bpm).
2. Derive the six lines by rule (bass from the lowest sounding note, pahs from the chord on beats 2–3, melody from
   the theme), then fix by ear with the singer.
3. Keep the arrangement **reproducible**: a script or a list of edit ops that rebuilds the file, so later changes
   don't undo earlier ones. Version every output (`Song v12.mid`, `Song v13.mid`, …).
4. After every change: `oompah check` (range, crossings, overlaps, leaps, words against notes) and `oompah diff` (only intended changes).
