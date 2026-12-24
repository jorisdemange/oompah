# Oompah: instructions for coding agents

Before anything else, read `knowledge/HANDOFF.md`. It points to everything learned while building this project
(the owner's preferences, every UI decision, the arranging method, the example's history).

## What this is

A rehearsal player for multi-voice a cappella / choir arrangements (MIDI), plus a CLI and an agent skill so the
singer's own AI agent can edit the arrangement. Owner: Joris Demange. Target users: a cappella singers and choirs
who use Claude Code or Codex.

## Run and test

- `npm install`, then `npm start` (player on `examples/symphonie-en-jean-majeur`, http://localhost:4321).
- Work on a copy of the example: `cp -r examples/symphonie-en-jean-majeur /tmp/w && node bin/oompah.js /tmp/w`.
- CLI smoke test: `node bin/oompah.js check examples/symphonie-en-jean-majeur` (should show 0 errors).
- `npm test` runs `test/` (node:test). `test/e2e.test.js` runs the whole loop in a browser; it is skipped unless
  Playwright is installed (`npm install --no-save playwright`; it falls back to the installed Chrome).
- UI: check 375, 390, 820, 1100, 1512, 2560 px wide, light and dark, FR and EN; look at screenshots yourself.

## Rules

- Don't change the colour palette or the visual direction without being asked (see `knowledge/player-design-history.md`).
- Keep `app/link.js` talking to the player only through `window.P` (defined in `app/main.js`).
- `app/player/*.js` are plain scripts sharing one scope, loaded in order by `index.html`. A new file goes in that list;
  never declare the same top-level name twice.
- Releases: raise the version in `package.json`, push, then push a tag `vX.Y.Z`; GitHub tests and publishes to npm. Ask Joris first.
- No build step and no new runtime dependency without a reason Joris agrees with.
- Bars and beats from 1; positions `bar.beat`; English note names in files and agent-facing text.
- Never overwrite MIDI versions in project folders; always write the next version.
- Update `knowledge/` when a decision is made that the next agent should know, and `docs/ROADMAP.md` when scope changes.

## Editing an arrangement (not the code)

Follow `skill/oompah/SKILL.md`.
