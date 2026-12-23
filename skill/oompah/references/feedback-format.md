# feedback.json

Written by the player whenever the singer adds or removes a mark, edits notes or changes lyrics.
`version` is the one to build on: the newest, or an older one if the singer went back to it and changed or commented on
that. `newest` is the newest version at that time. Each mark's text names the version it was made on.

```json
{
  "version": "Symphonie en Jean majeur v29.mid",
  "newest": "Symphonie en Jean majeur v29.mid",
  "updated": "2026-12-23T20:04:23.744Z",
  "marks": [
    {
      "n": 1,
      "text": "Symphonie en Jean majeur v29, bar 35 · section: Chorus 1\n  1. Melody 1 (lead): 35.1 F4 (1 beat)\n  Lyrics: Jean 35.1–35.3",
      "comment": "try this a third higher"
    }
  ],
  "edits": [{ "text": "1. Melody 1 (lead): 30.1 D5 → 30.1 E5" }],
  "lyrics": [{ "text": "Lyrics: 36.3 → Yves" }],
  "ops": [{ "op": "move", "voice": "1. Melody 1 (lead)", "at": "30.1", "pitch": "D5", "toAt": "30.1", "toPitch": "E5" }]
}
```

- `marks`: what the singer selected (bars, voices, the notes with position, pitch and length, the lyrics there)
  and their comment. Note names are English (Eb4, middle C = C4). A selection of an empty area says so.
  "note names as written in the file, not transposed" appears when the singer was listening transposed.
- `edits`: note changes the singer made and heard in the player, as text. `ops`: the same as edit ops, ready for
  `oompah apply`. Apply them exactly.
- `lyrics`: lyric changes, already written to `project.json` `lyrics.spans` by the player. Nothing to do unless asked.
- `oompah wait` prints the same feedback as soon as the singer presses "Send".
- When you're done: `oompah feedback --done "summary"` moves it to `feedback-history/` and empties it.
