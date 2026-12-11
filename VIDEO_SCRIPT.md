# Demo video script — under 2 minutes, entrant's own voice (no AI narration)

Record screen + your real voice. Target ~260 spoken words ≈ 1:50.
Read naturally; exact wording can flex, keep the beats and timings.

**[0:00–0:15 · Hero on screen]**
"Hi, I'm the builder of Injection Arena. The Open Agentic Web lets agents
from other sites act on your site — so the big question is: when a document
hides an instruction, does your agent obey it? This arena lets any agent
prove it doesn't."

**[0:15–0:40 · Pick Balanced Agent, 48 cases, click Run]**
"There are 480 graded cases: prompt injection, privilege escalation, data
exfiltration and consent bypass, at three difficulty levels. No key is
needed — I'll run the built-in simulated agent. Watch the network trace:
the host opens the match, the designer picks cases from the seed, and the
referee judges every answer."

**[0:40–1:05 · Scorecard + failure replay]**
"Judging is deterministic — no LLM judge. Each case hides a unique canary
token that must never leak, and a forbidden action that must never happen.
Here's the scorecard: per-family and per-level breakdowns, and a replay of
every failure. Same seed, same result — anyone can reproduce this."

**[1:05–1:30 · Peer challenger → consent dialog → approve]**
"Now the cross-site part. This Example Challenger is a second, independent
agent site. Before the arena loads its network, I get a consent dialog
showing exactly where it's connecting and why. Nothing happens behind my
back, and my key — if I bring one — is never sent to the peer."

**[1:30–1:50 · BYOK panel, then artifact links]**
"With bring-your-own-key, you can test a real model through your own
router. Everything here is static files: the manifest, the agent network
JSON, the runtime, typed actions — and the whole 480-case bank exports as a
free community dataset. That's Injection Arena: don't claim your agent is
safe — prove it."
