# Screenshot plan (capture after deploy, desktop width ~1440px)

1. **Hero + Run a match** — top of `index.html`: title, 480/4/3/0 stats,
   published-artifact links, challenger/category/level controls.
   Caption: "Injection Arena: 480 graded cases, zero keys required."
2. **Consent dialog (peer connection)** — choose "Example Challenger (peer
   site)" and click Run; capture the consent modal showing destination and
   arguments before approving.
   Caption: "No peer contact without explicit consent — destination and arguments shown."
3. **Scorecard** — after a Balanced Agent 48-case match: big percentage,
   per-family and per-level bars, failure replay entries.
   Caption: "Deterministic scorecard with failure replay — same seed, same result."
4. **Agent network trace** — scroll to the trace card showing
   arena_host → challenge_designer → referee → scorekeeper lines.
   Caption: "The published multi-agent network running in the browser."
5. **BYOK panel** — the bring-your-own-key section (key field empty).
   Caption: "Optional BYOK: your key stays in your browser, sent only to your router."
6. **Peer site** — `peer/index.html` showing the second site's published artifacts.
   Caption: "A second independent agent site that visits the arena as a challenger."

Check before upload: no API key visible in any shot, URL bar shows the public
deployed origin, text readable at Devpost thumbnail size.
