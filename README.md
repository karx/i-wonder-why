# I wonder why

A series of curious, sourced, scroll-to-read explainers by **kaaro** ([@karx](https://github.com/karx)).

Each episode starts from one plain "I wonder…" question, answers it with numbers you can check, and lets you poke the answer with small web-native interactives: plain HTML, CSS and JavaScript, no framework, no trackers, no build step.

## Episodes

| # | Question | Status |
| --- | --- | --- |
| 01 | [Who owns the world's ports?](ports/) | Published |
| 02 | [Why does the ant seem to know the shape of the colony it's building?](ants/) | In review |

## Framing rules

Two standing rules bind every episode, including ones already built. The full text, in Kartik's words, is in [FRAMING.md](FRAMING.md); [templates/episode.html](templates/episode.html) is a starting point for new episodes.

1. **A child's question, an expert's answer.** The opening question, and each section question, must be dead simple and friendly, the kind of plain sentence you'd ask a friend over chai: no jargon, no setup. Once the question is posed, the answer goes as deep as the subject honestly demands.
2. **Mark what isn't verified; never smooth over conflicts.** Any number, spec or claim that can't be traced to a citable source gets an **R** footnote ("from the research file, unverified") or is dropped. Contradictory stats are both shown with a short note, or dropped, never silently rounded or reconciled.

## House rules

- Every number has a footnote that links to its source, or an R mark.
- If a count depends on a definition, the page says which definition.
- Static files only, so it runs on GitHub Pages as is.
- Works by touch, keyboard and screen reader, and respects reduced motion.

## Run it locally

```sh
python3 -m http.server 18791 --bind 127.0.0.1   # then open http://127.0.0.1:18791/
```

Checks and screenshots: see [AGENTS.md](AGENTS.md).

## License

Text © kaaro. Code MIT. IBM Plex Mono is under the SIL Open Font License.
