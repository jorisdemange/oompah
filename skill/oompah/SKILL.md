---
name: oompah
description: Edit multi-voice a cappella or choir arrangements (MIDI) with the singer, using the Oompah player and its CLI. Use when a folder has project.json and .mid versions, when the user mentions Oompah, marks or feedback from the player, or asks to change voices, harmonies, ranges or lyrics in a MIDI arrangement.
---

# Oompah: arranging with the singer

The singer rehearses in the Oompah player (a local web app, `npx oompah <folder>`). They mark bars,
comment, and sometimes edit notes in the player. You read that feedback, change the arrangement, and save the
next version into the same folder. The player opens the new version by itself and shows how many notes changed.

## The project folder

```
my-song/
  Song v12.mid, Song v13.mid …   versions: never overwrite, always add the next one
  project.json                   voices, ranges, rules, sections, lyrics, notes about the piece
  feedback.json                  the singer's open marks, comments and player edits (written by the player)
  feedback-history/              feedback already handled
  AGENTS.md / CLAUDE.md          short instructions for you
```

## Rehearsing together ("rehearse with me", "keep listening")

The player has a **Send** button (top of the page, with a count of what is waiting). It reaches you while you run `oompah wait`:

1. If the player isn't open, start `oompah <folder>` in the background (it opens the browser and keeps running).
2. Run `oompah wait <folder>`. It ends when the singer presses Send, and prints their feedback. Run it in the background if
   your tools tell you when a background command ends; otherwise run it with your longest timeout and keep checking on it.
3. What `wait` printed is this round. Handle exactly that with the loop below, up to filing it. More marks may already be in
   `feedback.json`: leave them, they come with the next Send. Then run `oompah wait` again.
   **Build on the version the feedback names** (`Feedback on … vN`). Usually the newest; when the singer went back to an
   older one, it's because the newer ones aren't what they want. `info`, `dump` and `apply` pick the right one by themselves
   until you save; a script of yours must read that file. The new version still gets the next number.
4. "Nothing sent in 25 minutes": run it again, at most three times in a row. Then stop, and tell the singer to say
   "keep listening" when they're back.

The singer is at the player, not reading your messages. What they see is the `--note`, in the version menu: put what you
changed and why there, in one or two lines, and keep your own message as short. If something is unclear, make the most sensible change, say what you
assumed in `--note`, and let them react to it by ear. Ask first only for what the rules below say to ask.

If the singer just says "apply my feedback", do one round of the loop, then offer to keep listening.

## The loop

1. **Read the feedback**: `oompah feedback` (readable) or `feedback.json` (also has `ops` for player edits).
2. **Look at the music**, never at raw MIDI: `oompah dump --bars 30-40` prints bar by bar, voice by voice,
   `beat:Note(duration in beats)`; add `--voices 3,4` for some voices only. `oompah info` lists voices and ranges. Read `project.json` `notes`.
3. **Find the cause** of each comment before changing notes (see `references/vocal-arranging.md`):
   out of range? a second against the lead? the bass above the pahs? no breath? Fix the cause **everywhere it
   recurs** (every repeat of that chorus bar), and say so.
4. **Apply player edits exactly**: they were heard and approved. `feedback.json` `ops` is ready for `oompah apply`.
5. **Make the change** with edit ops (preferred) in a JSON file, then
   `oompah apply ops.json --note "bar 35: pahs under the lead"`. It writes the next version and runs the checks.
   Always give `--note`: the singer sees it next to the version in the player's version menu.
   Keep ops files in the song's `.oompah/` folder, not next to the versions.
   For large rewrites, write a script with `@tonejs/midi` that reads the version to build on (see above) and writes
   `oompah next` (the next file name). Keep it reproducible.
6. **Check**: `oompah check` must show no errors (range, overlaps, voices crossing a `keepBelow` rule).
   It lists errors and only what is **new** since the version you started from (`--all` lists everything). Warnings (big
   leaps, words that don't line up with notes) need a reason if they stay. Notes (seconds, syllables, breaths) are hints:
   people sing with exceptions, and what the singer has heard and kept is right. When the singer explains how a word is sung, record it in `project.json`
   (`syllables`, `breath`) so every later version is checked for it.
   `oompah diff` must show only what you intended.
7. **File the feedback**: `oompah feedback --done "what you changed"`. The player then shows a clean slate; marks the
   singer added while you worked stay open for the next round.
8. **Report** in a short list, by bar and note name: what changed and why. The singer reads it next to the player.

## Edit ops (summary; details in `references/edit-ops.md`)

```json
[
  { "op": "set", "voice": "Melody 3", "at": "129.1", "from": "C5", "to": "B4" },
  { "op": "delete", "voice": 2, "at": "32.1" },
  { "op": "add", "voice": "Pah low", "at": "35.2", "pitch": "D4", "beats": 1 },
  { "op": "move", "voice": "Melody 1", "at": "99.3", "pitch": "Ab4", "toPitch": "Eb4" },
  { "op": "transpose", "voice": "Oom bass", "from": "1.1", "to": "159.3", "semitones": 12 },
  { "op": "copy", "voice": "Melody 3", "fromVoice": "Melody 2", "from": "145.2", "to": "147.3", "semitones": 12 }
]
```

Positions are `bar.beat` (from 1); `35.2.5` is halfway through beat 2. Notes are `Eb4` style (middle C = C4;
`E♭4`, `D#3` also accepted). Voices by number, full name or part of the name.

## Rules that are not negotiable

- **Never overwrite a version.** Always add the next file.
- **Never bring back** what the singer left behind by returning to an older version.
- **Never regress** an earlier decision or a player edit. When in doubt, `oompah diff` older versions.
- **Respect the singers' ranges** in `project.json`. If a request can't fit the range, say so and propose options.
- Keep each voice **singable by one person**: one note at a time, breaths before exclamations.
- Ask before changing structure (adding or cutting sections) or the lyrics layout.

## References

- `references/vocal-arranging.md`: how to write voices people can sing (learned over 29 versions with a singer).
- `references/edit-ops.md`: every op with examples.
- `references/project-json.md`: the project file: voices, constraints, sections, lyrics.
- `references/feedback-format.md`: what the player writes in `feedback.json`.
