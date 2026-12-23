# Roadmap

Audience, in order: a cappella singers and choirs with a paid coding agent (Claude Code, Codex); later, free and
browser-only users. Order agreed with Joris on 23 Dec 2026.

## v0.1: done (23 Dec 2026)

- Project folder contract, local server with live reload, feedback.json, save as new version.
- Agent CLI: info, dump, check, diff, apply, feedback, next, init, demo.
- Agent skill with the vocal-arranging guide; project-folder AGENTS.md.
- The waltz as the bundled example.
- End-to-end browser test of the loop (`test/e2e.test.js`). Public on GitHub and npm (`npx oompah`).

## v0.2: agent users, polished

- Done: **changed notes highlighted on the roll** when a new version opens, with a "compare with previous" switch.
- Done: **version menu in the player**: one view per song, any version in the folder, with the agent's note.
- Done: **smarter checks**, so the agent needs less explaining: lyrics that don't line up with notes, a breath before
  words that need one; parallel fifths and octaves (as information, not errors).
- Done: **skill install in one command** (`oompah skill --install`) for Claude Code and Codex.
- Done: **fonts bundled locally** (`app/fonts`), so the app works offline.
- Done: **README visuals** (`docs/media`): a screenshot and a short clip of the loop.
- Done: more unit tests for `lib/` (`test/music.test.js`: grid, voices, apply, check, diff).
- Done: other singers tried the player and liked it (Joris, 24 Dec 2026).
- Done: **"Send" button in the header**, one edit mode for changes and comments, and `oompah wait`: the singer stays in the player; a listening agent gets the marks.
- Done: a fresh Claude agent with only the skill rehearsed two rounds with a scripted singer. To do: the same in Codex.

## v0.3: structure, then Joris's branding

- Done: `app/main.js` split into one file per part (`app/player/`, still no build step), so the redesign doesn't happen
  in one dense file.
- On hold (Joris, 24 Dec 2026: later): redesign with his personal brand (purple gradient, his logo as the info button). A deliberate redesign:
  update `knowledge/player-design-history.md` with the new rules.

## v0.4: singers without an agent

- Static build on GitHub Pages: open a file, "Copy for AI" with a self-contained prompt, drop the result back.
- Optional: the browser's File System Access API (Chrome, Edge) to follow a folder without the server.

## v0.5: MCP server

- On the same process (`oompah mcp` / an `/mcp` endpoint): tools `get_feedback`, `dump`, `check`, `apply_ops`,
  `save_version`, `diff`. Same library as the CLI. For clients that can't run commands; Claude Code and Codex
  already have the CLI and the skill.

## Later

- **Refine `oompah check` with Joris.** The syllable and breath rules came from edge cases in the waltz and have real
  exceptions: it isn't how people think and sing. Treat them as hints, not rules, until they are reworked.
- From the agent's own report after that test: `check` repeats its long list of seconds every time (say what is new since
  the last version instead); no op makes existing notes softer, and the guide says nothing about "make it lighter";
  `dump` takes one range at a time, which makes comparing repeats slow.
- Other people's theory skills (voice leading, harmony) next to our vocal-arranging guide.
- A view in the agent's chat (MCP Apps) showing the piano roll.
- Choir features: several singers per voice, ranges per singer, part assignment.
- Comparing versions when bars were inserted or removed (today everything after the insertion counts as changed).

## Decided against

- Practice tracks (audio export of a voice): Joris, 24 Dec 2026. Oompah is where you practise; don't propose it again.
