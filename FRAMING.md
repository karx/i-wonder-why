# Framing rules for "I wonder why"

Two standing rules from Kartik Arora (kaaro), set on 13 December 2026. They bind every episode, including episodes already built.

## 1. A child's question, an expert's answer

> "The opening question must be dead simple and friendly — the kind of plain, curious sentence any curious reader would ask a friend over chai. No jargon, no setup, no academic framing. Just the wonder, stated in everyday words.
>
> But once the question is posed, everything after it — the analysis, the deep dive, the explanations, the data, the technical detail, the visualizations, the interactive demos, the citations — can go as deep and as complex as the subject honestly demands. Don't dumb down the substance to match the simplicity of the question. The contrast is the point: a child's question, an expert's answer."

In practice:

- The episode's hero question, and every section's "I wonder…" question, is a plain question a friend could ask. Examples: "How many ports are there in the world?", "Who actually runs a port?", "Do shipping containers stack like LEGO?"
- No jargon in a question (AIS, radio horizon, landlord port, ISO 6346, TEU…). Introduce the term in the body, after the question.
- No setup or thesis in a question ("nobody can agree…", "isn't the port superpower"). Ask the wonder; let the answer surprise.
- Each question ends with a question mark. `tests/claims.mjs` checks this.
- Page titles, the home-page card, meta and share text, and the share image use the same plain question.
- After the question, go as deep as the subject needs. Never simplify the analysis to match the question.

## 2. Mark what isn't verified; never smooth over conflicts

> "Unverified claims get marked with an 'R' footnote meaning 'from the research file, unverified.' This is not optional decoration — it's a trust device. Any number, spec, or claim that can't be traced to a citable source in the research gets the R mark or gets dropped. Contradictory stats between sources get hedged or dropped with a brief note on why. Never silently round or reconcile conflicting figures."

In practice:

- Every number, spec or factual claim carries a numbered footnote to a source, or an **R** footnote. If it can carry neither, it goes.
- **R** = "from the research file, unverified". Use it when the claim is only in the research notes, or when the cited page couldn't be read to confirm it.
- Interactive labels, readouts, table cells, captions, catalogue cards, the closing summary and share text count too. A figure or table can carry `data-claims="caption"` when its caption holds the citation for everything inside it; page furniture like section numbers carries `data-claim="ui"`.
- When sources disagree, show both figures side by side with a short visible note on why they differ, or drop both. Don't average, round or quietly pick one. If the page uses one of them (for a chart, say), say which and why.
- `tests/claims.mjs`, run by `tests/check.mjs`, fails on any unmarked numeric text in an episode.

See [templates/episode.html](templates/episode.html) for a starting point.
