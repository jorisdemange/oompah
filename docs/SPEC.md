# Oompah: specification (v0.1)

## Product

A rehearsal player for multi-voice a cappella and choir arrangements, and the tools an AI agent needs to change
those arrangements with the singer. The singer listens, marks and comments in the player; the agent (Claude Code,
Codex) reads the feedback, edits the MIDI, checks it and saves the next version; the player opens it by itself.

Users: a cappella singers and choirs. Primary: people with a coding agent who can run `npx oompah`.
Secondary (later): browser-only users with a chatbot (copy and paste).

## The contract: a project folder

The app and the agent never talk directly. They share a folder.

| File | Written by | Read by |
|---|---|---|
| `<prefix> v<N>.mid` | agent, or the player ("Save as new version"), or the singer | player, CLI |
| `project.json` | `init`, the singer, the agent; the player writes `lyrics.spans` | player, CLI |
| `feedback.json` | the player (marks, comments, edits, lyric changes) | agent; the CLI files it away |
| `feedback-history/*.json` | `oompah feedback --done` | anyone |
| `AGENTS.md`, `CLAUDE.md` | `init` (from `templates/`) | the agent |

Versions are never overwritten. The newest is the highest version number (unnumbered files sort before numbered ones,
by modification time). Formats: `skill/oompah/references/project-json.md`, `feedback-format.md`, `edit-ops.md`.

## Local server (`server/server.js`)

`oompah <folder>` serves `app/` and an API on `127.0.0.1:4321`:

| Method | Path | Does |
|---|---|---|
| GET | `/api/project` | project.json, versions, feedback, next version name |
| GET | `/api/file/<name>` | a version (MIDI) |
| POST | `/api/versions` | save the body (MIDI) as the next version |
| PUT | `/api/feedback` | write feedback.json |
| PUT | `/api/lyrics` | write `lyrics.spans` into project.json |
| GET | `/api/events` | server-sent events: `versions`, `project`, `feedback` (changes made outside the app) |

The folder is watched with `fs.watch` (debounced). The server compares file contents, so its own writes
don't echo and an agent's write right after one isn't missed. If `feedback.json` changed on disk before the player
heard about it, the player's write is refused (409) and it gets the file's version instead.
Requests with an `Origin` other than localhost are refused.

## Player (`app/`)

`index.html`, `styles.css`, `player/` (one file per part: song, audio, transport, roll, marking, editing, lyrics...),
`main.js` (starts it), plus `link.js` for the project folder. Without the server it runs standalone: a demo, and Open/drop a MIDI file; "Save as new version" downloads.

## CLI (`bin/oompah.js`)

`demo`, `init`, `info`, `dump`, `check`, `diff`, `apply`, `feedback [--done]`, `next`, `skill`, and the default (serve).
All take a file or a folder (default: current folder; a folder means its newest version).

## Skill install (`lib/skill.js`)

`oompah skill --install` copies `skill/oompah` to `~/.claude/skills` (or `$CLAUDE_CONFIG_DIR/skills`) and, for Codex, to
`~/.agents/skills`, its documented user folder. `.installed.json` in the copy records the version and file hashes: an
untouched copy is updated, an edited one is left alone unless `--force` (which keeps a backup), a symlink is never touched.

## Checks (`lib/check.js`)

Errors: below `lowest` / above `highest`, outside a voice's `range`, two notes at once in one voice (`monophonic`),
a `keepBelow` pair crossing. Warnings: leaps over `maxLeap` with less than two beats to breathe; lyrics that don't line
up with the notes (a word nobody sings or that starts before its first note, fewer notes than its `syllables`, no rest
before a word with `breath`, an unknown word or a position that doesn't exist). Information: seconds between voices
sounding together; parallel fifths and octaves (not unisons). `skip` spans are ignored.
