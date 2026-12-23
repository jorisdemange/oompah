# Edit ops

`oompah apply ops.json [folder] [--note "…"]` applies a list of ops to the newest version (or the older one
the singer gave their feedback on; or name a file instead of the folder) and saves the result
as the next version, then runs `oompah check`. Ops apply in order. If an op can't find its note, nothing is saved
and the error says which op failed.

Common fields:
- `voice`: number (1 = first voice with notes), full track name ("1. Melody 1 (lead)"), or part of it ("Melody 1", "bass").
- `at`, `from`, `to`, `toAt`: positions `bar.beat`. Beats count from 1. Fractions: `35.2.5` = halfway through beat 2.
  A note is found if it starts within an eighth of a beat of the position.
- Pitches: `Eb4`, `E♭4`, `D#3`, `C5`, or a MIDI number. Middle C = C4 = 60.
- Durations: `beats`.

| op | fields | does |
|---|---|---|
| `set` | voice, at, to, (from) | change the pitch of the note starting at `at`. `from` guards against editing the wrong note |
| `delete` | voice, at, (pitch) | remove a note. Give `pitch` if two notes start there |
| `add` | voice, at, pitch, beats, (velocity 0–1) | add a note |
| `move` | voice, at, (pitch), (toAt), (toPitch) | move a note in time and/or pitch |
| `length` | voice, at, beats, (pitch) | change a note's length |
| `transpose` | voice, from, to, semitones | shift every note starting in the span (end included) |
| `clear` | voice, from, to | remove every note starting in the span |
| `copy` | voice, fromVoice, from, to, (semitones) | replace the span in `voice` with `fromVoice`'s notes, shifted |
| `tempo` | at, bpm | set a tempo change at a position |

## Examples

Pahs above the lead in a repeated chorus bar, fixed everywhere (an illustration: the example's v29 already has this fix):

```json
[
  { "op": "set", "voice": "Pah high", "at": "35.2", "from": "C5", "to": "F4" },
  { "op": "set", "voice": "Pah high", "at": "35.3", "from": "C5", "to": "F4" },
  { "op": "set", "voice": "Pah low",  "at": "35.2", "from": "Ab4", "to": "D4" },
  { "op": "set", "voice": "Pah low",  "at": "35.3", "from": "Ab4", "to": "D4" }
]
```
(then the same for bars 39, 73, 77, 147, 151)

A breath before an exclamation on beat 3:

```json
[{ "op": "delete", "voice": "Pah high", "at": "35.2" }, { "op": "delete", "voice": "Pah low", "at": "35.2" }]
```

Melody 3 doubling Melody 2 an octave up for a lift:

```json
[{ "op": "copy", "voice": "Melody 3", "fromVoice": "Melody 2", "from": "41.2", "to": "43.3", "semitones": 12 }]
```

## Player edits

When the singer edits notes in the player, `feedback.json` carries them as ready-made ops (`"ops"`, using `move` and
`delete` with the original position and pitch). Apply them first, unchanged: `oompah apply` on a file containing
`feedback.json`'s `ops` array. If the singer already saved them as a version from the player, `ops` is empty.
