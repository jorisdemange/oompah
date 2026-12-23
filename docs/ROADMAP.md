# Roadmap

## v0.1: done (23 Dec 2026)

- Project folder contract, local server with live reload, feedback.json, save as new version.
- Agent CLI: info, dump, check, diff, apply, feedback, next, init.
- Agent skill with the vocal-arranging guide; project-folder AGENTS.md.
- The waltz as the bundled example.

## v0.2: agent users, polished

- **Changed notes highlighted on the roll** when a new version opens (the diff exists; draw it). A "compare with
  previous" toggle.
- **MCP server** on the same process (`oompah mcp` / an `/mcp` endpoint): tools `get_feedback`, `dump`, `check`,
  `apply_ops`, `save_version`, `diff`. Same library as the CLI.
- **Version list in the player** (open any version, not only those seen this session).
- **Tests**: more unit tests for `lib/` (grid, parse, apply, check, diff). The Playwright end-to-end test of the loop
  is done (`test/e2e.test.js`).
- Fonts bundled locally (no Google Fonts request), so the app works offline.
- Published to npm (0.1.0, 23 Dec 2026); `npx oompah` works with no install. `oompah demo` (0.1.1) opens a copy of the example.

## v0.3: Joris's branding

- Redesign with his personal brand (purple gradient, his logo as the info button). A deliberate redesign:
  update `knowledge/player-design-history.md` with the new rules.

## v0.4: browser-only users (secondary audience)

- Static build on GitHub Pages: open a file, "Copy for AI" with a self-contained prompt, drop the result back.
- Optional: the browser's File System Access API (Chrome, Edge) to follow a folder without the server.

## Later

- **Practice tracks**: export one voice with the click (and the others quieter) as audio, for singing along.
- **More music intelligence**: integrate other people's theory skills (voice leading, harmony) next to our
  vocal-arranging guide; checks for parallel fifths/octaves as information; lyric-to-note alignment checks.
- A view in the agent's chat (MCP Apps) showing the piano roll.
- Choir features: several singers per voice, ranges per singer, part assignment.
