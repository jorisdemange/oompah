# Arrangement project (Oompah)

This folder is an a cappella / choir arrangement rehearsed in the Oompah player.
The singer marks bars and comments in the player; you change the arrangement and save the next version here.

Tools (Node 18+): `npx oompah <command>` (or `oompah` if installed globally). Run them in this folder.

| Command | Use |
|---|---|
| `oompah feedback` | the singer's open marks, comments and player edits |
| `oompah wait` | listen until the singer presses "Send" in the player, then print their feedback; run it again after each round |
| `oompah info` | voices, ranges, sections |
| `oompah dump --bars 30-40` | the music as text, bar by bar, voice by voice |
| `oompah apply ops.json --note "…"` | apply note edits, save as the next version, run checks |
| `oompah check` | range, overlaps, voices crossing, words against notes; must show no errors |
| `oompah diff` | what changed in the newest version, against the one it was made from |
| `oompah feedback --done "…"` | file the feedback once handled |

Rules:
- Never overwrite a `.mid` file: always save the next version (`oompah next` gives the name).
- Build on the version the feedback names: if the singer went back to an older one, don't bring back what came after it.
- Apply the singer's player edits exactly (`feedback.json` → `ops`). Never undo an earlier fix.
- Stay inside the ranges and rules in `project.json`. Read its `notes`.
- Find the musical cause of each comment and fix it everywhere it recurs. Report briefly, by bar and note.

If the Oompah skill is installed (`oompah skill --install` installs it for Claude Code and Codex), follow it: it has the full method and
a guide to writing voices people can sing.
