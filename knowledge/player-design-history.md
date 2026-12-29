# The player: design decisions and feedback

The player started as a quick rehearsal tool (play each voice alone, a metronome) and grew, with Joris's feedback,
into a full-screen practice app. This is what was decided and why. Keep these unless Joris says otherwise.
The last single-file version is `knowledge/legacy/player-single-file.html` (it embeds v29 as base64).

## Design direction

- Inspirations: **Teenage Engineering** (core), **Braun 1970s** devices and clocks. Joris described the player as
  a "SaaS audio interface".
- **Neumorphism, never skeuomorphism.** Subtle inner/drop shadows on the display and lamps. No gloss, no textures,
  no thick frames. He said "skeuomorphism" twice when it went too far.
- **Brand (24 Dec 2026).** The logo is a mouth in a circle, wide open on "oom", with the name in Special Gothic Expanded One.
  The first palette (terracotta) and fonts (Archivo, Inter) were Claude's proposals, not Joris's taste; both are gone.
- **Colours: three themes**, chosen in Settings and remembered on the device: **Bourdon** (default; grey, black, yellow, after Braun; `clock` in the code),
  **Forest** and **Plum**, each in light and dark. All values are at the top of `app/styles.css`; `app/palette.js` applies the choice.
  Don't change them unasked, and never write a colour elsewhere: use the variables.
  - The accent is pale. It fills (play, first beat, switches on, Send); it is never text or a thin line on a light surface
    (`--acc-line` is for that). What sits on it is `--on-acc`, never white.
  - The switcher is three two-colour dots with the name of the chosen one beside them (Joris, 28 Dec 2026), not three name buttons. "Bourdon" is the bumblebee and the drone note, the same word in French and English; it replaced "Clock". No light / dark switch: that follows the device.
  - Voices take `--v1` to `--v8` from the theme, and `--v1-on` to `--v8-on` for what is written on them.
  - Bar lines (`--grid`) are a mid-tone in the light themes, lighter than the brand guide's: the playhead is dark there and must stand out.
  - The tongue has a line cut out of it (Joris), in the logo, icons and walkers alike, the browser-tab icon included (`favicon.svg` left it out at first, for 16 px; on sharp screens that showed).
  - The app icon is always Bourdon's yellow. A theme doesn't travel with a share link.
  - Lyrics: Jean `#5E86C2`, Elodie `#4E9E78`, Yves `#C8604B`, CLAP `#6B655C` (strip at 78% opacity). They belong to the song, not to the theme.
- Fonts: Special Gothic Expanded One (titles, position, note names; one weight, so `font-weight:400`) and Special Gothic (all the rest).
  They have no ♭ ♯ ✓: the system font draws those.
- The logo is in the info dialog and in the README. In the header, only its mark, on the Songs button.
- **Opening** (`app/splash.js`): oom, pah and pah walk over the name while a line fills, then the line becomes a wave that uncovers
  the player. Joris wants it seen: in full (3.8 s) when the app opens, short (2.4 s) on a refresh and whenever a song, file, folder
  or link opens. From a page already on screen it comes in as it leaves: a wave rising from the bottom (0.7 s, `SPLASH.away`), then the page
  restarts underneath and the walkers carry on mid-step. If the song is slow to load, they walk on until it is there (6 s at most). Not when the agent's new version
  arrives or when changing version (it would interrupt the rehearsal), nor after an automatic update. A tap or a key goes straight to
  the wave and does nothing else. Always yellow. With "reduce motion": a still picture and a fade, only when the app opens.
  Tests set `sessionStorage.splash` to `off`.
- **Home page** (`home.js`, 25 Dec 2026; replaces the first screen). Joris chose it after many rounds ("Excellent, that's the one!"). It is where Oompah starts, like
  Photoshop's start screen; links, codes and `oompah <folder>` go straight to the song. "Back home", first in the Songs menu, with a left arrow, goes back. Not the mark as a button of its own: Joris found the split button very confusing.
  - Coloured notes across the top, the three walking on them at the left, "Oompah" big right under them, headline, text. 60% page, 30% ink, 10% yellow: yellow is only the
    main button and "New V3". **Not wanted**: a huge banner, splashes of colour, bland grey, a TV frame, a carousel, rows that look like buttons, anything that needs hover,
    "you stopped at bar 64", filters, a music icon or a "..." menu on the rows.
  - First visit on a computer: words left, buttons right, who made it bottom right. With songs: main button (the song opened last) left; the two others and the list right. Only the
    right side scrolls, over the notes, as blurred glass with a soft edge and shadow once it moves. Never put a mask on its parent: it switches the blur off. Phone: one column.
  - The language is a FR / EN switch in the top corner (Joris, 27 Dec 2026), not in the home page's Settings: a first visitor may not read the page's language. The player keeps it in Settings.
  - The name is the opening's (`SPLASH.name`), not live text: Special Gothic's outlines through a filter that rounds them like wet ink. Joris loved it there and asked for it here.
  - "Your songs" and "Shared with you"; the demo always stays under the second, with a Demo badge. As soon as there is a song, both show, the empty one with a sentence (Joris). The Songs menu
    has the same two groups (`HOME.split`), only those with songs in them. Not "On this device": shared songs are on the device too. "New V3" until the song is opened. Deleting is in the Songs menu of an open song.
  - The headline says what a singer gets, not what the app opens. Where songs are kept is said in the Songs menu; on a computer a small last line gives the folder and "Open a folder".
  - The walk (`walk.js`) has its own tune (`tune.js`), written to be walked on: oom-pah-pah like the Symphonie, 24 bars, four voices that nearly always sing and never touch, notes of
    1.5 beats at most. After each one-beat silence (small legs stretch across) another voice has the top line, so every colour gets walked on. All three land on every beat, the small
    ones with a light step in between: twice as many equal steps lost the rhythm. Joris's values: 170 bpm, jump .85. Reduced motion: a still picture.
  - Info and Settings are the player's own buttons, moved to its corner (`placeMore` in `panels.js`); Settings shows only what needs no song.
- **Info panel**: the same three walk over the name at its top, on the theme's accent with its own dark (`--acc`, `--on-acc`; teeth, tongue and eyes stay white), as the brand guide does for the logo and the characters; the splash stays Bourdon's yellow and black, like the app icon (`SPLASH.scene`, same drawing code,
  runs only while the panel is open). In dark mode on the home page they have the yellow outline of the dark logo (kept by Joris over yellow, white, thin-outline and yellow-card versions). In the panel they march to the song, all three on the beat
  (`app/gaits.js` draws, `app/player/pace.js` keeps time, on the lights' clock), and a slider under the name, the splash's little wave, sets their pace
  down to 0, where they stand and fidget. While music plays, the singer's pace holds 3 s after letting go, then eases back to the song's; it never changes the song.
  On the home page, with no music to follow, the slider starts at 170 (Joris).
  They were tried in the display strip first: Joris found no room for them there ("let's not force it in"). In the panel, a two-sentence intro, then shortcuts and tips. Joris wants the splash's mood in the rest of
  the app too, a little ("jazz up").

## Layout

- **Full screen, never scrolls**, from a small iPhone to a 32" monitor. Priorities, in order: piano roll, play bar,
  voice controls, settings, title.
- Header: title and version on the left, actions on the right (see Header below).
  **No app name in the header**: the name lives in the browser tab and the info dialog, like any tool.
- The **display strip** (dark LCD) shows bar.beat, the beat lights and the tempo. Its empty-looking middle is not empty:
  it holds the **beat indicator** (one lamp per beat; the first is the downbeat, in the accent). Respect it.
  - Lamps: physical-looking, translucent tinted plastic with an LED behind (Braun x Beams travel clock):
    tint visible when off, no inner glow, a soft light spill onto the black board when on ("bit less glow").
- Lyrics strip and piano roll share **one frame and one time axis**.
- **The two bars are one object** (chosen by Joris from four versions, "screen in a frame"): pale plates, dark grey in dark mode, with a
  sunken black screen set in: the display strip on top, the progress line and its time below. Black = display, pale = what you press:
  the buttons are raised keys, and Click / Count-in / Loop turn black when on (light in dark mode). Both bars are 64px high, 58px on phones.
  Before, a flat black strip had no visible depth in light mode.
  The two black screens are old ones, at Joris's request: a slight grain (`app/grain.png`) and a very faint glow around their text, in its
  own colour. This is the one exception to "no textures, no glow": keep it barely visible, and only there.
- Play bar: home, play, a progress bar with the time centred under it (dimmed), quick toggles for Click /
  Count-in / Loop (see "Narrow screens" below), and a Settings button on the right.

## Side panels

- **Voices** panel: docked beside the roll by default (≥ 900 px wide) and **pinnable** with a pin button.
  Rows have no boxes: a coloured bar, name and current note, volume slider and value, then M / S / F and
  octave −/+ on one line.
- **Settings** can also be pinned into the same column (voices on top and scrolling, settings below).
  The side column keeps **the voices' width** (`clamp(244px, 15vw, 300px)`) whether or not settings are pinned:
  "as small as allows, while keeping great UX".
- **Unpinned panels are drawers**, like shadcn's Drawer (vaul): from the **bottom on phones** (< 768 px),
  from the **right on wider screens**. Swipe anywhere on the drawer to close (down / right), not only the handle;
  if the content is scrolled, the first swipe scrolls back to the top. **No grab handle with a mouse.**
  Plain dim behind drawers, **no blur** (the info dialog keeps a light blur).

## Settings panel

An inspector: one row per setting, label column on the left, control on the right, all rows the same height.
- One control type per kind: **switches** for on/off (Click, Count-in, Loop), **segmented** controls for a few
  choices (Sound: Soft / Reedy / Pure; Language FR / EN), **steppers** for numbers.
- **Tempo**: stepper `[− 170 bpm +]` (tap the number to type), with the % under the label.
- **Key**: stepper with "½ ton" / "st" unit.
- Dependent controls sit on their parent's row and dim when it is off (click volume on the Click row,
  loop range on the Loop row) but stay usable.
- No section headings: thin dividers between playback / click and loop / view and language.
- When settings are pinned, the play bar's quick toggles hide (no duplicates).
- Narrow screens: the quick toggles stay as long as possible (Joris uses them a lot). Loop leaves first, then Click and Count-in
  together. The progress bar keeps at least 160px beside all three, 100px beside two (which keeps them on the largest iPhones).
- First-time users found the old "collection of buttons" confusing; more text or categories would only add bulk.

## Versions (Dec 2026)

One folder is one song, shown in **one view**. A new version replaces the one on screen at the same bar; mute, solo, focus,
volume and octave carry over. No tab per version (Joris questioned it: ten rounds of feedback would mean ten tabs).
- Next to the title, a **version tag** (`v30 ▾`; see Header) that opens a menu of every version in the folder, newest
  first, with the time and the note from `oompah apply --note` (`changelog` in `project.json`).
- The tag is inverted (dark in light mode) while an older version is on screen.
- Tabs are only for other files opened by hand; the song's own tab has no close button.
- Looking at an older version doesn't touch what is waiting for the agent: `feedback.json` keeps describing the newest
  version unless the singer edits the old one. Waiting edits are never carried back into an old version.

## Header (Dec 2026)

- Title and version tag, then the buttons: Songs, Edit and Send, Share, info. One line from 640 px; below that Joris's layout:
  title with the version at the right, all buttons on a row under it, Songs at the left.
- Voices, bars, length and bpm are gone from the header (Joris: redundant; length is in the play bar, bpm on the display).
- **The Songs button carries the Oompah icon**, not a folder (Joris). Folder icons stay only on the menu lines about real folders.
- **Share is always one tap away** (person with a +), not in the Songs menu. Hidden only when there is no song.
- **Click the title to rename the song** (`title` in `project.json`; the files keep their names). A friend who renames a
  shared song keeps that name when a new version arrives.
- **Voice names** in the panel work the same way (`voiceNames` in `project.json`). Display only: the MIDI track names stay, and
  everything the agent gets (marks, edits, ops) uses those; `oompah feedback` and `info` say which is which.
- Its styles are one block in `styles.css` ("the header"); change it there rather than adding rules further down.

## Comparing versions (Dec 2026)

When a new version opens, what changed since the version before it is shown on the roll: a changed, moved or added note
is full colour with a ring in its voice's colour; a dashed outline shows where a note was; the rest is dimmed by half.
No new colours. Small ticks on the progress bar show where the changes are in the song.
- The toast has a "Show" button that goes to the next bar with a change.
- Settings has a Compare row: ‹ count › to move between changed bars, and a switch. Shortcuts: D, N, Shift+N.
- It turns on by itself for a new version; the choice is remembered across reloads.
- `app/compare.js` does the matching for both the player and `oompah diff`, by beat (not seconds), so a tempo change
  doesn't count as note changes.

## One edit mode, and Send in the header (Dec 2026)

- There were two modes, Edit (P) and Mark (C), and a first "Send to agent" button inside their panels. Joris: it is easy to
  make a few changes, go back to listening, and forget they were never sent. Nothing showed it.
- Now one mode (pencil, P): select notes, then **drag** them (an edit) or **type** what should change (a comment). C jumps
  to the comment field. One list shows everything waiting: a row per comment, one row for all note edits.
- **Send** took the Mark button's place in the header, so it costs no space. Lit with a count while anything isn't sent, in
  playback too. No dot for "an agent is listening": Joris read it as something
  waiting. The plane pulses while the agent works. Below 900 px: icon and count only.
- A comment typed but not added is kept when leaving the mode or pressing Send, if notes are selected.
- Send opens a **recap** in plain words, deleted notes in their own group: Joris had sent a note deleted by accident. ×
  crosses a line out (it can be put back); on Send, what was removed is undone in the song. A fade says there is more below.
- **Going back to an older version means the newer ones are rejected.** Joris went from v31 to v30, edited, sent, and the
  agent built on v31. The feedback now says which version to build on, the recap shows it, and the CLI follows it.
- The selection text has a fixed height: when it grew, the roll shrank under the note being grabbed.

## Info dialog

The (i) button (shortcut `?`) opens a centred dialog: app name, a short paragraph on what it does, keyboard shortcuts,
tips. It replaced a "keyboard shortcuts" sheet.

## Interaction details Joris asked for

- Arrow keys skip a bar; pausing cancels the count-in clicks; Space plays; Enter goes home.
- P = edit mode, C = mark mode, Esc leaves a mode.
- Touch: momentum glide after a drag (with scrub sound), a tap stops the glide without seeking, pinch changes the
  number of bars shown (2–64), trackpad pinch too.
- Edits carry over between versions (matched by pitch and time), with a banner to copy the ones that didn't fit.
- FR / EN everywhere. The French was reviewed line by line by Joris (26 Dec 2026): write it as French, not as a translation. "Version" is feminine (la v29, Nouvelle v3), never "grille" for the roll (a chord
  chart to musicians), "serveur" not "stockage", no "souris" or Cmd in texts that touch screens show too. `t()` adds the no-break spaces and the plural of "(s)". Note names follow the language (do ré mi in French, with French octave numbers: do3 = middle C = C4). Text copied for the agent always uses English note names.

## Things that went wrong (don't repeat)

- Restyling colours without being asked.
- Neumorphism pushed into skeuomorphism (textures, gloss, glowing spheres).
- Floating panels that "float randomly towards the bottom of the screen": use proper drawers.
- A settings popover that opened off-screen and a broken dropdown; lyrics misaligned with the roll when the side
  panel was pinned (fixed by putting both in one frame).
- Help text duplicated in two places.
- The song title looked blurred on an iPhone: iOS 26+ draws its own blur over the top of a web page. `.topedge` in
  `styles.css` (an invisible fixed strip in the page colour) is what switches it off. Don't remove it, don't add
  `black-translucent` for the status bar, and keep narrow fixed elements away from the top centre.
  Rules: https://github.com/rexdotsh/ios-pwa-top-blur
  Same for the strip behind a phone browser's bar at the bottom: nothing full-screen may stay `position:fixed` there (the home page did, and DuckDuckGo kept the splash's yellow).
  The splash gives each strip its own colour (`bands`), as the wave uncovers the bottom first and the top last, and follows its own size with a ResizeObserver:
  the installed iPhone app loses 59 points of height just after the start, without a `resize` event.
- **Menus** (Songs, versions) follow shadcn's dropdown menu, which Joris called excellent: an icon per action, a check on the
  current item, group lines, one highlight that is the focus (mouse and arrows), first letters to jump, red for deleting.
  Shared behaviour: `menuKeys` in `link.js`. He kept Download and Show folder in the Songs menu (no "..." per song).
- **No folder browser in the page**: Joris found it bloated. The server opens the computer's own window (`lib/pick.js`).
- Taking a song away is one click with Undo, no "Sure?". On the website it goes for good 12 seconds later, with its share link.
- **Sound on phones** (25 Dec 2026): phones allow sound only from a finished touch, and forget it at each page start, so at each song. Any touch wakes it, not just Play (Joris: people drag the
  notes before they notice Play). Some iPhones refuse after a drag (WebKit bug 248265): then a message asks for one tap. Chrome is kinder: the test imitates the iPhone's rule.
- **A phone's keyboard** covers the page without resizing it, so it hid the buttons of centred windows. They glide to the middle of what is visible above it, only while it is open
  (`visualViewport`, end of `panels.js`; Joris didn't want them at the top from the start). `interactive-widget` in the page's viewport would do it alone, but not on iPhones. Fields keep 16px text: below
  that, an iPhone zooms in.

## Link previews (25 Dec 2026)

What WhatsApp, Facebook, iMessage... show for a shared link: `scripts/share/` (drawing `card.html`, saved with `make.js`; tags and texts in `previews.js`, added when the website is built).
- The opening's yellow: the three running right on top of the title, wind behind them, and the piano roll in the opening's black wave at the bottom. Joris chose it (26 Dec) among four;
  the others were the runners alone, black with wind in the voices' colours, and light like the home page.
- Two versions were refused before. Yellow, with the three floating and wind drawn badly ("the wind looks bad"); then dark, standing on the notes, too far from the name. What Joris wants: his own
  frame of the run (`SPLASH.troop({beat:20.8,bpm:205,time:3})`), feet close to the title so they read as one, and wind with one loop above its line, a smaller one below, and a few straight lines of
  different lengths.
- Two: a general one, and one for Symphonie en Jean majeur, with its title and its own notes (from bar 25, where all six voices show), at `/oompah/demo/`: a small page that sends people on to `#demo`, and the link Share gives for the demo (Joris: not one more address just for the preview). Preview robots never see
  what comes after `#`, so a singer's own song can't have its own.
- No version on the picture: apps keep previews for a long time. French only: a preview can't follow the reader's language, and most people who get the links are French.
- The name and the three stay in the middle 630 px, because some apps crop to a square; only the wind and the notes go further.

## Brand page (29 Dec 2026)

`/brand/` on the website (`brand/index.html`, put there by `scripts/build-site.js`; not in the npm package). Asked for by Joris: the logo big, and the three with their wave slider exactly as in the info panel.
Nothing in it is a copy: it loads `styles.css` (the hex codes shown are read from there), `splash.js`, `gaits.js` and `player/pace.js`, with `song`, `playing` and `noSong` standing in for the player.
So a change to those files changes the page too. Its theme dots only change the page, not the singer's theme. The info panel links to it, last on the line that says who made Oompah (Joris, 29 Dec 2026).
