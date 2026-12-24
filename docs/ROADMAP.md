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
- Done: **Songs menu and first screen** (import, demo, switch songs, choose folders, share link, download); each song has
  its own folder, or lives in the browser. **Website** built from `main` on GitHub Pages.
- Rehearse with a real friend on a real phone, from a link.
- Done: **living links**: one short link per song, always the version shared last. Locked in the browser, no accounts.
- **Website as an installable app (PWA)** (Joris, 24 Dec 2026: no native iOS or Android app): on the Home Screen, full screen,
  opens offline. Needs a manifest, an icon (a simple one until the rebrand), a service worker that never leaves people on an
  old version, a short "Add to Home Screen" hint, and a place to paste a share link: on iPhone links open in Safari, and the
  installed app doesn't see songs saved there. Also protects songs: Safari may delete a site's data after 7 days of use
  without a visit. To test on a real iPhone.
- Try the whole loop with Codex.

## Wanted, not now

- **Other people's music theory skills** (voice leading, harmony) next to our vocal-arranging guide. A must for Joris.
- **MCP server** (`feedback`, `dump`, `check`, `apply`, `diff` as tools, same library as the CLI): for singers who use the
  Claude app and not Claude Code. To decide with Joris.

## Wishlist, much later

- **Editing from a phone or a second computer** (Joris, 24 Dec 2026: not needed for now): a private link that can also edit,
  comments locked in the same storage and passed on to the agent. Accounts only far beyond ten people (most of the GDPR work).
- **Two songs in tabs**, switching at the same bar (Joris: the full orchestral score against his six voices). The code is kept
  and tested (`openBeside` in `app/player/files.js`), not in the interface.
- Choir features: several singers per voice, ranges per singer, part assignment.
- Comparing versions when bars were inserted or removed (today everything after the insertion counts as changed).

## Decided against (Joris, 24 Dec 2026)

- Practice tracks as audio files: F in the voices panel already does it, and people can be sent to Oompah.
- A piano roll inside the agent's chat: possible (MCP Apps), but no use case.
- Volume per note (an op to make existing notes softer), and `dump` reading several ranges of bars in one go: feature creep.
