# project.json

Everything about the arrangement that a MIDI file can't hold. `oompah init --from file.mid` writes a first one.
Every field is optional.

```json
{
  "title": "Symphonie en Jean majeur",
  "subtitle": "Shostakovich, Waltz No. 2, for six voices, one singer",
  "versionPrefix": "Symphonie en Jean majeur",

  "voices": [
    { "name": "1. Melody 1 (lead)", "range": ["G3", "F5"] }
  ],

  "constraints": {
    "lowest": "G3",
    "highest": null,
    "maxLeap": 9,
    "monophonic": true,
    "keepBelow": [["6. Oom bass", "5. Pah low"]],
    "skip": [{ "from": "1.1", "to": "1.3", "why": "the opening clap: a cluster on purpose" }]
  },

  "sections": [
    { "name": "Intro", "from": 2, "to": 9, "sourceBars": [1, 8] }
  ],

  "lyrics": {
    "tokens": {
      "J": { "name": "Jean", "color": "#5E86C2" },
      "E": { "name": "Elodie", "color": "#4E9E78", "syllables": 3 },
      "Y": { "name": "Yves", "color": "#C8604B", "syllables": 1, "breath": true },
      "C": { "name": "CLAP", "color": "#6B655C", "pick": false }
    },
    "default": "J",
    "spans": [{ "token": "E", "from": "26.1", "to": "32.3" }]
  },

  "notes": "Free text for the agent: style, singers, what to avoid.",
  "changelog": [{ "version": "Song v30.mid", "at": "2026-12-24", "note": "bar 35: pahs under the lead" }]
}
```

- `versionPrefix`: new versions are named `<prefix> v<N>.mid`. Defaults to the latest file's name without its number.
- `voices[].name` must match the MIDI track name. `range` is checked by `oompah check`.
- `demo`: only in copies of the demo, the newest version it came with. Leave it as it is.
- `voiceNames`: `{ "MIDI track name": "what the singer calls it" }`, written by the player when a voice is renamed there.
  Only for display: ops, checks and the MIDI files keep the track name. Use the singer's name when talking to them.
- `constraints.lowest` / `highest` apply to every voice (one singer: their whole range).
- `keepBelow`: pairs `[lower, upper]`. The first must stay strictly under the second whenever both sound.
- `skip`: spans the checks ignore (deliberate clusters, effects).
- `sections`: bar ranges with names, shown in marks ("section: Chorus 1"). `sourceBars` optionally maps to the bars
  of a source score/MIDI.
- `lyrics`: what is sung on each beat. `default` fills every beat; `spans` override (inclusive, `bar.beat`).
  Optional per word: `syllables` (`oompah check` mentions it when no voice has that many notes for it) and `breath: true`
  (it warns when a voice has less than half a beat of rest just before the word: for exclamations that must pop).
  `pick: false` hides a token from the player's lyric buttons. The player writes `spans` back when the singer edits
  lyrics.
- `changelog`: `oompah apply --note` appends to it.
