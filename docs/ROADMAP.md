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
  words that need one.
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

## Next

- Done: **quieter `oompah check`**: errors and what is new since the last version; syllables and breaths are hints;
  parallel fifths and octaves removed (a classical rule, not how these arrangements work).
- Small gaps the agent reported: no op makes existing notes softer; `dump` reads one range of bars at a time.
- Try the whole loop with Codex.

## Then: a link to practise with

- **Browser-only player** with the song inside: send people a link, they practise in Oompah itself. Their part is the F
  (focus) button: one voice forward, the others back. No agent, no install, nothing to export.

## Wanted, not now

- **Other people's music theory skills** (voice leading, harmony) next to our vocal-arranging guide. A must for Joris.
- **MCP server** (`feedback`, `dump`, `check`, `apply`, `diff` as tools, same library as the CLI): for singers who use the
  Claude app and not Claude Code. To decide with Joris.

## Wishlist, much later

- Choir features: several singers per voice, ranges per singer, part assignment.
- Comparing versions when bars were inserted or removed (today everything after the insertion counts as changed).

## Decided against (Joris, 24 Dec 2026)

- Practice tracks as audio files: F in the voices panel already does it, and people can be sent to Oompah.
- A piano roll inside the agent's chat: possible (MCP Apps), but no use case.
