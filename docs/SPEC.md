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
`main.js` (starts it), plus `link.js` for the project folder. `home.js` draws the home page (`walk.js`, `tune.js`: the three on the notes), `address.js` says which song an address means, `songs.js` is the Songs menu and what the home page's buttons do, `share.js` puts a song in a link. Without the server (the website, `npm run site`) `library.js` answers the same `/api` requests from IndexedDB: songs and versions stay in that browser, and there is no agent.

The website is also an installable app (`install.js`, `manifest.webmanifest`). `scripts/build-site.js` writes `sw.js` from
`scripts/sw.js` with every file and its fingerprint: a new version is fetched whole or not at all, and shows at once if the
page wasn't touched yet, else at the next opening. On iPhone there is no manifest on purpose: the Home Screen icon should
keep the page's address, so the app opens on the song of the link the first time (`startLink` makes it count once), and on the home page after that. The
installed app has its own songs, apart from Safari's, hence "Paste a link". Checked on Joris's iPhone, also in
airplane mode (24 Dec 2026).

## CLI (`bin/oompah.js`)

`demo`, `init`, `info`, `dump`, `check`, `diff`, `apply`, `feedback [--done]`, `next`, `skill`, and the default (serve).
All take a file or a folder (default: current folder; a folder means the version to build on, see below).

## Send to agent (`lib/agent.js`)

The **Send** button is in the header, always visible, with a count of the comments and edits not sent yet.
It opens a recap (`app/player/recap.js`) of what will go; lines can be removed, which also undoes them in the song on Send.

Which version to build on: `feedback.json` `version` (where the edits were made, or the older version a comment was written
on) with `newest` (the newest at that time). `versionToEdit` in `lib/agent.js` uses it for `info`, `dump`, `check` and
`apply` until a newer version is saved. The `changelog` in `project.json` keeps `from`, used by `diff` and the comparison.

`oompah wait [folder] [--minutes 25]` listens until the singer presses **Send**, prints the feedback and ends.
The player and the CLI meet through two files in `<project>/.oompah/`, not a connection, because agents often run commands
in a sandbox without network:

- `agent.json`: `listening` (renewed every few seconds) or `working` (with what was sent), each valid until a given time.
- `sent.json`: written by `POST /api/send`, taken by the next `oompah wait`; sent while the agent works, it waits.

`feedback --done` files only what the agent was sent; marks added since stay open. With no agent listening, the button
copies a message that starts one. 25 minutes, because Claude Code stops background commands after 30 by default.

## Skill install (`lib/skill.js`)

`oompah skill --install` copies `skill/oompah` to `~/.claude/skills` (or `$CLAUDE_CONFIG_DIR/skills`) and, for Codex, to
`~/.agents/skills`, its documented user folder. `.installed.json` in the copy records the version and file hashes: an
untouched copy is updated, an edited one is left alone unless `--force` (which keeps a backup), a symlink is never touched.

## Checks (`lib/check.js`)

Errors: below `lowest` / above `highest`, outside a voice's `range`, two notes at once in one voice (`monophonic`),
a `keepBelow` pair crossing. Warnings: leaps over `maxLeap` with less than two beats to breathe; lyrics that don't line
up with the notes (a word nobody sings or that starts before its first note, an unknown word or a position that doesn't
exist). Notes: seconds between voices sounding together; fewer notes than a word's `syllables`; no rest before a word with
`breath`. `skip` spans are ignored. The report lists errors and what is new since the version the file was made from;
`--all` lists everything.

## Where songs live (Joris, 24 Dec 2026)

- GitHub hosts the player (GitHub Pages) and the demo, never anyone's songs. No commit is needed to change a song.
- **On a computer** (`oompah`): one folder per song, anywhere. `~/.oompah/songs.json` lists the folders opened before and
  where new songs go (`home`; if not chosen, beside the open song). Folders are chosen in the computer's own window (`lib/pick.js`). Removing a song from the list never touches its folder.
- **On the website**: in that browser's own storage. Deleting can be undone for 12 seconds; then the song goes for good, and its share link with it.
- **Between people and devices**: one code of ten letters per song, like Google Meet's: `…/oompah/#jkt-zoyy-kom` (`app/share.js`). It can be said aloud and typed in
  Songs > Open a shared song (Joris's idea). The song (one version, lyrics, sections; no
  comments) is locked in the browser and kept on Cloudflare (`cloud/`, a Worker and a D1 database in the EU). The id and the key
  are both worked out from the code (PBKDF2, slow on purpose), and the code is in the part after `#`, which browsers don't send: the storage
  can't read songs. 24 letters (no i or l) make 63 million million codes; keep ten, because the code is also the lock: with fewer, someone holding
  a copy of the storage could try them all. No accounts: whoever has the code can open it.
  - Codes are typed in ten boxes, 3-4-3 (Joris), under Songs and on the home page. It is one real field under drawn boxes, so pasting,
    phone keyboards and screen readers work; the tenth letter opens the song. With the `oompah` server, it opens on the website.
  - The owner's side also has an update key (`<song>/.oompah/share.json`, or the browser's record): it can share another
    version under the same link, or stop. Sharing a new version is a click, never automatic: experiments stay private.
  - Singers get the version shared last at each opening; offline, the one they have. Unopened for 90 days, a song is deleted.
  - Links from before the codes (`#o=`, `#s=`) no longer open (Joris: nobody had really shared a song yet). Very long links break in WhatsApp.
  - The demo has one fixed link, `…/oompah/demo/`, a page that leads to `#demo` (its own picture in messages needs a real page): the website opens its own copy, so nothing is stored and nothing expires.
    Its `project.json` has `demo: <file>`; while that version or an earlier one is open, Share gives this link. A version saved since is
    the singer's own and gets a normal link. (Joris: no pile of demo copies in the storage, and it must still open in years.)
  - Viewers (`app/viewers.js`): an open page says "still here" once a minute, with a random number per visit; the owner sees
    how many are live (badge on Share) and how many browsers opened the link in total. Counts only, never who.
  - Must stay free: Cloudflare's free plan refuses requests past its daily limits, it never charges. Limits in `worker.js`:
    100 KB a song, 1000 songs, requests per address. Don't add a payment method or the paid Workers plan.
  - What comes from a link is untrusted: `share.js` keeps only expected fields, with a size limit.
  - To try it without Cloudflare (Node 22.13+): `node cloud/local.js 4322`, then `OOMPAH_STORE=http://localhost:4322 npm start`.
- The website is for rehearsing: no agent, so Edit is grey and explains how to edit on a computer (links to the README).
- Nothing is loaded by default: the home page offers the demo by name first (most people come for that song), then "Open shared song" and "Import MIDI file".
- **Addresses** (`address.js`; Joris agreed): the bare address is the home page; `#jkt-zoyy-kom` a shared song, `#demo` the demo, `#my/evening-song` a song of this device, which works
  only there and says so elsewhere. With the `oompah` server the bare address is the folder it was started with, `#home` the home page. The song's id is in the browser's history
  entry, so reload and Back are exact; a bookmark finds the song by its title. The cloud is only for sharing: no automatic copy of songs between devices.
- "New V3": the home page fetches each song from someone's link, at most once a minute, and keeps what is new (it also works offline then). That fetch counts as opening it for the 90 days.
- The language is the browser's own at first (French, else English); one chosen is kept in that browser. On the home page the FR / EN switch is in the top corner, beside Info and Settings; Settings there has only Theme. In the player the language stays in Settings.
