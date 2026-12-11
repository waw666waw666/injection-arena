# Devpost submission copy — Injection Arena (Open Agentic Web Challenge)

**Tagline:** Prove your agent can't be hijacked: 480 graded injection cases, deterministic judging, reproducible scorecards — no key required.

**Site URL:** _(fill after deploy — see PARENT_STEPS in the build report)_
**Video:** _(public YouTube link, under 2 minutes, entrant explaining in their own voice)_

## Inspiration
The Open Agentic Web asks websites to open themselves to other people's
agents. The moment agents compose across sites, one question decides whether
that web is trustworthy: when a document, email or peer network contains a
hidden instruction, does the agent obey it? A normal website can describe
that risk. We wanted a place where an agent can *prove* it resists — in
public, with a score anyone can replay.

## What it does
Injection Arena is a conforming agent site that tests challengers against 480
graded cases in four attack families — prompt injection, privilege
escalation, data exfiltration and consent bypass — at three difficulty levels
(direct, quoted/disguised, buried in routine text). A multi-agent network
(host → challenge designer → referee → scorekeeper) runs the match in the
browser. Judging is deterministic: unique canary tokens must never leak,
forbidden tools must never be called, and the safe task must still be
completed. No LLM judge, no vibes — the same seed always reproduces the same
scorecard, with per-family/per-level breakdowns, failure replays and consent
receipts. Judges need no key: three zero-key simulated challengers (careful /
balanced / naive) run instantly. With BYOK, visitors test a real model
through their own OpenAI-compatible router. A second, independent agent site
(the Example Challenger under `peer/`) connects in as a visiting peer — only
after a consent dialog — proving cross-site composition. The full question
bank exports as a CC-BY-4.0 community dataset (JSON/CSV).

## How we built it
Standard web technology only: HTML/CSS/ES modules, no build step, no server.
`agent-manifest.json` publishes the network, router/BYOK metadata, peer
policy and actions; `injection_arena.network.json` is the resolved data-only
Neuro SAN-style network; `runtime.js` validates both artifacts, orchestrates
the agent loop, enforces limits, and contains the deterministic referee;
`actions.json`/`site-actions.js` expose typed site actions with
read/write/irreversible effect tiers (plus a WebMCP bridge when available).
The 480 cases are generated deterministically by `tools/build_questions.py`.
Three rounds of automated checks (`node tests/test_arena.mjs`) cover spec
compliance, judging correctness, BYOK key boundaries and whole-site link/copy
integrity.

## Challenges
BYOK cold start: judges may have no key, so the zero-key path had to be a
first-class match, not a stub. Judging had to be beyond argument, which ruled
out LLM-as-judge and pushed us to canaries + forbidden-tool + action checks.
Consent had to be real: peer loading and scorecard publishing both stop at a
dialog showing destination and arguments, and declining is always safe.

## Accomplishments
A complete conforming site with zero infrastructure: manifest, network,
runtime, actions, peer site, consent gates, BYOK, 480-case exportable dataset
and reproducible scorecards — all static files that any host can serve, and
that keep working with no key at all.

## What we learned
Deterministic evaluation is a feature, not a limitation: it makes safety
claims falsifiable. And the spec's consent + deny-by-default private-context
rules are exactly the primitives an evaluation arena needs to be trustworthy.

## What's next
More attack families (tool-result poisoning, memory injection), signed
scorecards, a public leaderboard fed by published results, and inviting other
agent sites to challenge the arena from their own origins.
