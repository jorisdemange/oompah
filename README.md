# Oompah

A rehearsal player for a cappella and choir arrangements that works with your AI agent.

![The player: six voices on a piano roll, with lyrics above and a mixer on the right](docs/media/player.png)

Open a folder of MIDI versions and practise: every voice on a scrolling piano roll with its own colour, solo, mute,
focus and volume, a metronome and count-in, loops, tempo and key, and a lyrics strip above the notes.
Mark the bars that don't work and say why. Your agent (Claude Code, Codex) reads your marks, rewrites the voices,
checks they're singable and saves the next version. It opens in the player by itself.

> By Joris Demange.

## Quick start

```bash
npx oompah demo                                       # try it: copies the example song into ./oompah-demo
npx oompah init my-song --from song.mid --lowest G3    # start your own
npx oompah my-song
```

Requires Node 18 or newer. Everything runs on your machine and works offline; nothing is uploaded.

## Working with your agent

![Marking two bars, asking the agent to apply the feedback, and the next version opening with the changed notes highlighted](docs/media/loop.gif)

1. Rehearse in the player. In **Mark** mode (C), select notes or bars, add a comment, add the mark.
   In **Edit** mode (P), drag notes to try changes by ear.
2. In your agent, in the project folder: *"Apply my feedback."*
3. The agent runs `oompah feedback`, edits with `oompah apply`, checks with `oompah check`, and saves
   `Song v13.mid`. The player opens it and tells you how many notes changed.

Install the skill so your agent knows the method:

```bash
npx oompah skill --install
```

It finds Claude Code and Codex on your computer and installs the skill for each. Run it again after an update of Oompah;
a copy you edited yourself is never overwritten. Other agents read the `AGENTS.md` that `init` puts in the project folder.

## For agents: the CLI

```
oompah info                         voices, ranges, sections
oompah dump --bars 30-40            the music as text, bar by bar
oompah check                        range, overlaps, crossings (exit code 1 on errors)
oompah apply ops.json --note ""     note edits → next version
oompah diff                         what changed between the last two versions
oompah feedback [--done ""]         the singer's marks; file them when handled
```

Formats and the method: `skill/oompah/`. Specification: `docs/SPEC.md`. Roadmap: `docs/ROADMAP.md`.

## The example

`examples/symphonie-en-jean-majeur` is "Symphonie en Jean majeur", an a cappella cover of Shostakovich's Waltz No. 2 for six voices,
sung by one person, written as a wedding gift. Its story is in `knowledge/waltz-arrangement-history.md`.

## Contributing

Start with `CLAUDE.md` / `AGENTS.md` and `knowledge/HANDOFF.md`.

## Licence

MIT, for the code, the skill and the docs. The bundled fonts (Archivo, Inter) are under the SIL Open Font License. The example arrangement in `examples/` is not covered by it: it adapts
music by Shostakovich, which may still be under copyright where you live.
