# Working with Joris

Joris (Joris Demange) owns this project and publishes it under his name. He writes in English and French,
often by voice, so messages can be long and conversational. These are the habits that worked.

## How he gives feedback

- **Marks and edits from the player.** He marks bars or notes, adds a comment, and pastes the text
  (or, in the repo version, leaves it in `feedback.json`). Each mark names the bar(s), voices and notes.
  Edits he made in the player were heard and approved: apply them exactly.
- He sends **screenshots and sketches** and refers to areas loosely ("the right panel", "the LED display").
- He comments directly on the artifact/page sometimes; each comment is a small, precise request.

## What he expects

- **Do the work, then report briefly**: what changed, in a short list with bar numbers or UI names. No long preambles.
  He has asked for short answers ("yap less") when busy.
- **Test before handing over.** Check every screen size he cares about (small iPhone, iPad, laptop, 32" monitor),
  light and dark, FR and EN. Look at screenshots yourself before saying something works.
- **Respect earlier decisions.** Don't regress fixes, don't reintroduce removed elements, don't change colours unasked.
  See `player-design-history.md`.
- When he asks "is it possible / do you think", he wants an opinion and a concrete proposal, often a mockup first.
  When he says "go ahead", build it fully.
- He likes being told when a request has a better alternative ("feel free to shift my perspective"), once, with reasons.

## Music

- His range: **lowest G3**, strongest **C4 to D5**. He reads note names, not sheet music; French solfège names are
  natural for him (do ré mi; French octave numbers: do3 = C4).
- He hears problems before he can name them ("sounds wrong"): find the musical cause (seconds against the lead,
  bass above the pahs, out of range) and fix it everywhere it recurs.

## Product direction (December 2026)

- Target users: **a cappella singers and choirs**. Primary: people with a paid coding agent (Claude Code, Codex)
  who run the local server. Secondary, later: free / browser-only users.
- The waltz stays the bundled example (his decision).
- The brand was done on 24 Dec 2026 (see `player-design-history.md`): Braun and Teenage Engineering, nothing childish.
