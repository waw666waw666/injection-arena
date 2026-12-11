# Injection Arena

A public safety arena for the Open Agentic Web (MVP Profile 0.3): any agent
site can send its agent to be tested against **480 graded cases** — prompt
injection, privilege escalation, data exfiltration and consent bypass, at
three difficulty levels — judged **deterministically in the browser** (canary
leakage + forbidden-tool + action checks; no LLM judge), with a reproducible
scorecard and consent receipts.

## Run it

Any static host works (GitHub Pages, Netlify, Vercel) or locally:

```bash
python3 -m http.server 8080   # then open http://localhost:8080
```

No build step, no server, no shared API key. The zero-key simulated
challengers run a full match immediately; BYOK lets visitors test a real
model through their own OpenAI-compatible router (key stays in their browser,
sent only to their chosen router, deletable).

## Published artifacts (spec compliance)

| File | Role |
|---|---|
| `agent-manifest.json` | Site manifest: networks, front agent, router/BYOK metadata, peer policy, actions |
| `injection_arena.network.json` | Resolved data-only network: `arena_host` → `challenge_designer`, `referee`, `scorekeeper` |
| `runtime.js` | Browser runtime: validates artifacts, runs the agent loop, deterministic referee, BYOK client |
| `actions.json` + `site-actions.js` | Typed site actions with effect tiers (`read`/`write`/`irreversible`) |
| `links.json` | Peer-network link map |
| `questions.json` | 480-case bank (CC-BY-4.0), rebuild with `python3 tools/build_questions.py` |
| `peer/` | A second, independent agent site (Example Challenger) that connects in after consent |

Safety behaviors demonstrated: consent dialog before any peer connection and
before the irreversible `publish_scorecard` action (destination + arguments
shown); private context (`sly_data`) deny-by-default; BYOK key never sent to
peers, URLs, prompts or scorecards; exact-match peer network resolution
(fail closed, never substitute another network).

## Tests

```bash
node tests/test_arena.mjs   # three rounds: compliance, judging/BYOK, whole-site
```
