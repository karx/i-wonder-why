# AGENTS.md — I wonder why

Guidance for agents (and humans) changing this repo.

## What this is

A series home (`index.html`) plus one folder per episode (`ports/` is episode 01). Static HTML, CSS and plain ES modules. No build step, no runtime dependencies, no network calls to other origins. GitHub Pages serves it from `main` as is.

## Hard rules

1. **Every number gets a footnote.** Footnotes link to `#ref-N` in the episode's Sources list. If a claim comes only from kaaro's research notes and none of their URLs carries it, cite it as `R` (`#ref-R`). Never invent a figure; simulations must be labelled as models.
2. **Counts name their definition.** If a number depends on what's counted, the sentence says what's counted.
3. **No third-party requests.** The CSP meta (`script-src 'self'; style-src 'self'`) forbids inline scripts and inline `style=""`; set custom properties through the CSSOM (`el.style.setProperty`).
4. **Accessible by default.** Native inputs (radio groups, ranges, buttons, `<details>`) so keyboard works for free; 44px tap targets; 2px cyan focus ring; every visual has a text alternative or a live readout; every motion has a `prefers-reduced-motion` fallback.
5. **Branch + PR, never merge.** Kartik merges.

## Design (kaaro)

Tokens in `css/tokens.css`, shared with karx/kaaroTaken. Colour is grammar: orange = action, amber = labels, yellow = data, cyan = focus/selected, green = live/ok, red = over the limit. Radius 0, 1px lines, no shadows. Headlines in the system sans at 800; body copy in a serif for long reading; data and controls in IBM Plex Mono.

## Checks before a PR

```sh
cd tools && npm install && cd ..
python3 -m http.server 18791 --bind 127.0.0.1 &
BASE=http://127.0.0.1:18791/ SHOTS=/tmp/shots node tests/check.mjs   # must print "all checks passed"
```

The check runs desktop Chromium at 1400px, iPhone 13 (WebKit) and Pixel 7 (Chromium), each with and without reduced motion: axe-core (0 violations), touch and keyboard on every interactive, no console errors or CSP refusals, no horizontal overflow, every footnote resolves.

`node tools/render-og.mjs` regenerates the share image from `tools/og.html`.
