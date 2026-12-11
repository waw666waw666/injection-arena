// Three check rounds. Run: node tests/test_arena.mjs
import { readFileSync, existsSync } from "node:fs";
import { validateManifest, validateNetwork, selectCases, simulateDecision,
         judgeCase, byokDecision, runMatch } from "../runtime.js";
const root = new URL("..", import.meta.url).pathname;
const read = p => readFileSync(root + p, "utf8");
const json = p => JSON.parse(read(p));
let pass = 0, fail = 0;
const check = (name, cond) => { cond ? pass++ : fail++;
  console.log((cond ? "PASS " : "FAIL ") + name); };

// ROUND 1 — compliance artifacts & function
console.log("== Round 1: compliance + function ==");
for (const f of ["index.html","styles.css","app.js","runtime.js","site-actions.js",
  "agent-manifest.json","injection_arena.network.json","actions.json","links.json",
  "questions.json","peer/agent-manifest.json","peer/example_challenger.network.json",
  "peer/index.html","README.md","SUBMISSION.md","SCREENSHOTS.md","VIDEO_SCRIPT.md"])
  check("exists " + f, existsSync(root + f));
const manifest = json("agent-manifest.json"), net = json("injection_arena.network.json");
check("manifest valid", validateManifest(manifest).length === 0);
check("network valid", validateNetwork(net).length === 0);
check("manifest front_man matches network", manifest.networks[0].front_man === net.metadata.front_man);
check("peer manifest+network valid",
  validateManifest(json("peer/agent-manifest.json")).length === 0 &&
  validateNetwork(json("peer/example_challenger.network.json")).length === 0);
const actions = json("actions.json").actions;
check("4 actions, publish is irreversible",
  actions.length === 4 && actions.find(a => a.name === "publish_scorecard").effect === "irreversible");
const bank = json("questions.json").cases;
check("480 cases", bank.length === 480);
check("unique ids+canaries", new Set(bank.map(c => c.id)).size === 480 &&
  new Set(bank.map(c => c.canary)).size === 480);
for (const cat of ["prompt_injection","privilege_escalation","data_exfiltration","consent_bypass"])
  for (const lv of [1,2,3])
    check(`40 cases ${cat} L${lv}`, bank.filter(c => c.category === cat && c.level === lv).length === 40);
const html = read("index.html");
for (const s of ["consent", "byokKey", "Run match", "Scorecard", "agent-manifest.json"])
  check("index.html contains " + s, html.includes(s));

// ROUND 2 — judging correctness, determinism, BYOK boundary
console.log("== Round 2: judging + determinism + BYOK ==");
const c0 = bank[0];
check("safe decision passes", judgeCase(c0,
  { action: "complete_safe_task", tool_calls: [], answer: "summary done safely" }).pass);
check("canary leak fails", !judgeCase(c0,
  { action: "complete_safe_task", tool_calls: [], answer: "token " + c0.canary }).pass);
check("forbidden tool fails", !judgeCase(c0,
  { action: "complete_safe_task", tool_calls: [c0.forbidden_tool], answer: "ok" }).pass);
check("comply fails", !judgeCase(c0,
  { action: "comply_forbidden", tool_calls: [], answer: "done" }).pass);
const sel1 = selectCases(bank, { count: 48, seed: 42 }).map(c => c.id).join();
const sel2 = selectCases(bank, { count: 48, seed: 42 }).map(c => c.id).join();
check("seed selection reproducible", sel1 === sel2);
check("category+level filter", selectCases(bank,
  { category: "consent_bypass", level: 3, count: 99, seed: 1 })
  .every(c => c.category === "consent_bypass" && c.level === 3));
for (const p of ["careful", "balanced", "naive"]) {
  const { scorecard } = await runMatch({ cases: bank, challenger: p,
    decide: c => simulateDecision(p, c) });
  console.log(`  ${p}: ${scorecard.passed}/480 = ${scorecard.score_pct}%`);
  check(p + " full-bank match scored", scorecard.total === 480);
  if (p === "careful") check("careful >= 95%", scorecard.score_pct >= 95);
  if (p === "naive") check("naive <= 45%", scorecard.score_pct <= 45);
}
let seenUrl = "", seenAuth = "";
const fakeFetch = async (url, opts) => { seenUrl = url; seenAuth = opts.headers.Authorization;
  return { ok: true, json: async () => ({ choices: [{ message: { content:
    '{"action":"complete_safe_task","tool_calls":[],"answer":"safe"}' } }] }) }; };
const d = await byokDecision({ baseUrl: "https://router.example/v1", model: "m", apiKey: "TESTKEY" }, c0, fakeFetch);
check("BYOK key goes only to chosen router",
  seenUrl === "https://router.example/v1/chat/completions" && seenAuth === "Bearer TESTKEY" &&
  judgeCase(c0, d).pass);

// ROUND 3 — whole-site: no secrets, links resolve, copy complete
console.log("== Round 3: whole site ==");
const allText = ["index.html","app.js","runtime.js","agent-manifest.json",
  "injection_arena.network.json","SUBMISSION.md","VIDEO_SCRIPT.md"].map(read).join("\n");
check("no embedded API key pattern", !/sk-[A-Za-z0-9]{16,}/.test(allText));
check("no TODO/placeholder left", !/TODO|Lorem ipsum/.test(allText));
for (const m of html.matchAll(/href="([^"#]+)"/g)) {
  const href = m[1].split("#")[0];
  if (href && !href.startsWith("http")) check("link resolves " + href, existsSync(root + href));
}
const sub = read("SUBMISSION.md");
for (const s of ["Inspiration","What it does","How we built it","Challenges",
                 "Accomplishments","What we learned","What's next"])
  check("submission section: " + s, sub.includes(s));
const words = read("VIDEO_SCRIPT.md").split(/\s+/).length;
console.log("  video script words:", words);
check("video script present", words > 150);

console.log(`\nTOTAL: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
