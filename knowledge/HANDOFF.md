# Handoff: read this first

You are picking up **Oompah** (it had another working name until 23 Dec 2026), Joris Demange's open-source rehearsal player for a cappella and choir arrangements,
built to work with the singer's AI agent. It was started in a long claude.ai conversation (December 2026) where Claude
arranged Joris's six-voice cover of Shostakovich's Waltz No. 2 over 29 versions and built the player alongside.
This folder holds what that conversation learned, so it isn't lost.

## Read in this order

1. `working-with-joris.md`: how Joris works and what he expects (short; read it fully).
2. `player-design-history.md`: every UI decision and the mistakes not to repeat.
3. `../skill/oompah/references/vocal-arranging.md`: how to write voices people can sing.
4. `waltz-arrangement-history.md`: the example arrangement, decision by decision, with bar numbers.
5. `../docs/SPEC.md` and `../docs/ROADMAP.md`: what is built and what comes next.

## Where things stand (v0.1.0, 23 Dec 2026)

Built and tested end to end in a browser (Playwright) on the waltz example:
- `oompah <folder>` serves the player for a project folder and opens it in the browser.
- The player loads the newest `.mid` in the folder; no MIDI is built into the app any more.
- A new version written by an agent (or saved from the player) opens by itself in the same view, with a "N changes since vX"
  toast and the changes highlighted. A version menu under the title goes back to any version in the folder.
- Marks, comments and player edits are mirrored into `feedback.json` (with ready-made edit ops).
- Lyric edits in the player are written back to `project.json`.
- "Save as new version" in edit mode writes the next version (or downloads a MIDI when there's no server).
- `oompah demo` copies the example into `./oompah-demo` and opens it, for people trying it through npx.
- CLI for agents: `info`, `dump`, `check`, `diff`, `apply`, `feedback [--done]`, `next`, `init`, `skill`.
- Nothing in the app may load from another site: it must work offline, and `test/e2e.test.js` fails on any outside request.
- One edit mode (P) for changes and comments, and **Send** in the header with a count (Dec 2026): see "One edit mode" in
  `player-design-history.md`.
- "Send to agent" (Dec 2026): Joris asked for the friendliest way to hand over feedback. Chosen: an agent that listens
  (`oompah wait`), over a copy button (window switching) and over starting an agent from the player (unattended, invisible).
- `oompah skill --install` copies the skill for Claude Code and Codex (`lib/skill.js`). It copies the folder as it is: Joris
  plans to rewrite the skill, and that needs no change to the installer.
- The agent skill (`skill/oompah/`) and the project-folder instructions (`templates/AGENTS.md`).

Not done yet (see the roadmap): MCP server, Joris's rebrand, the same song on several devices. Where songs live, and why not on GitHub: end of `docs/SPEC.md`.

## The code in one minute

- `app/`: the player. `index.html`, `styles.css`, `player/` (one file per part; the first line of each says what it holds),
  `main.js` (starts it),
  `link.js` (project folder, live versions, feedback, save). `main.js` exposes a small bridge `window.P` with getters
  for its state; `link.js` only talks to the player through `P`. Keep that boundary.
- `app/player/` files are plain scripts sharing one scope, not ES modules: the player must also open as a file
  (`file://`), where browsers block modules. Order matters only for code that runs while loading, and for the order of
  keyboard and pointer listeners.
- `app/compare.js`: note matching between two versions, shared by the player and `lib/diff.js`.
- `server/server.js`: Node `http`, no framework. Watches the folder and pushes server-sent events.
  Only accepts requests from localhost pages.
- `cloud/`: the online storage behind share links (Cloudflare Worker + D1 in the EU, on Joris's account), live at
  `oompah-share.jorisdemange.workers.dev`. Installed versions carry that address (`app/where.js`): don't change it. A push to
  main that touches `cloud/` deploys it (`.github/workflows/cloud.yml`); the two secrets live in GitHub only.
- `web/`: the website's second address, https://oompah.jorisdemange.fr (Cloudflare, Dec 2026), deployed with the GitHub Pages one by
  `site.yml`. It goes in the Cloudflare account that holds jorisdemange.fr, a different one from `cloud/`'s, so it has its own
  token (`SITE_CLOUDFLARE_API_TOKEN`); until that is set the deployment is skipped. Joris wants both active and the repository to stay `oompah`: Pages addresses mind capitals, so renaming it to
  `Oompah` would break `/oompah/` and every link shared. Don't set the subdomain as the Pages custom domain: github.io would
  then redirect. Songs saved in a browser belong to one address. Since 0.7.2 the README and
  links shared from a computer (`app/where.js`) use the subdomain; `site.yml` builds each site with its own address.
- `lib/`: shared by CLI and server. `music.js` (note names, bar.beat grid), `project.js` (versions, project/feedback files),
  `dump.js`, `check.js`, `diff.js`, `apply.js`.
- `bin/oompah.js`: the CLI.
- `examples/symphonie-en-jean-majeur/`: v5 (the recorded arrangement, v29 while it was made), v1–v4 (made up for the demo, see
  `knowledge/demo-versions.js`) and `project.json` (sections, lyrics, constraints).
- `knowledge/legacy/`: the last single-file player and the generator scripts, for reference only.
- `private/` (git-ignored, only on Joris's machine if he copied it): the orchestral source MIDI and versions v4–v28.

## Conventions

- Vanilla JS, no build step, one runtime dependency (`@tonejs/midi`). Node 18+.
- Bars and beats count from 1. Positions are `bar.beat`; fractions as `35.2.5`. English note names in files and
  agent-facing text (`Eb4`, middle C = C4). The UI shows French solfège in French (do3 = C4).
- Never overwrite a version; always add the next one.
- Test UI changes at 375, 390, 820, 1100, 1512 and 2560 px wide, light and dark, FR and EN. Look at the screenshots.
- `npm start` runs the player on the example. Copy the example to a temp folder for experiments so it stays clean.

## Open questions for Joris

- None on the name: it is Oompah, public at github.com/jorisdemange/oompah and on npm as `oompah`.
  Show him each feature; his yes covers commit and push. Ask before each npm release (a version tag publishes it).
