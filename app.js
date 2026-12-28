import { validateManifest, validateNetwork, selectCases, simulateDecision,
         profileLabel, byokDecision, runMatch, LIMITS } from "./runtime.js";
import { registerActions } from "./site-actions.js";

const $ = id => document.getElementById(id);
let bank = [], lastCard = null, receipts = [], frontInstructions = "";

const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---- Consent gate: peer contact + irreversible actions --------------------
function askConsent(title, body, args) {
  return new Promise(resolve => {
    $("consentTitle").textContent = title;
    $("consentBody").textContent = body;
    $("consentArgs").textContent = JSON.stringify(args, null, 2);
    const dlg = $("consent");
    const done = ok => { dlg.close(); receipts.push({ title, approved: ok,
      at: new Date().toISOString(), args }); resolve(ok); };
    $("consentYes").onclick = () => done(true);
    $("consentNo").onclick = () => done(false);
    dlg.showModal();
  });
}

// ---- Peer challenger: load the second site's network after consent -------
async function loadPeer() {
  const ok = await askConsent("Connect to a peer agent site?",
    "Injection Arena wants to load the Example Challenger network from ./peer/ " +
    "and run its agent in your browser. No private context and no BYOK key will be sent to it.",
    { destination: "./peer/agent-manifest.json", purpose: "load peer network example_challenger" });
  if (!ok) throw new Error("Peer connection declined by user.");
  const manifest = await (await fetch("peer/agent-manifest.json")).json();
  const errs = validateManifest(manifest);
  if (errs.length) throw new Error("Peer manifest invalid: " + errs.join("; "));
  const entry = manifest.networks.find(n => n.name === "example_challenger");
  if (!entry) throw new Error("Peer does not publish example_challenger; refusing to substitute another network.");
  const net = await (await fetch("peer/" + entry.hocon.replace("./", ""))).json();
  const nerrs = validateNetwork(net);
  if (nerrs.length) throw new Error("Peer network invalid: " + nerrs.join("; "));
  return entry;
}

// ---- BYOK profile (origin-scoped localStorage, deletable) -----------------
const KEY = "arena-byok-profile";
function refreshKeyState() {
  $("keyState").textContent = localStorage.getItem(KEY)
    ? "A profile is saved in this browser." : "No saved profile.";
}
$("saveKey").onclick = () => {
  localStorage.setItem(KEY, JSON.stringify({ baseUrl: $("byokUrl").value.trim(),
    model: $("byokModel").value.trim(), apiKey: $("byokKey").value.trim() }));
  refreshKeyState();
};
$("deleteKey").onclick = () => { localStorage.removeItem(KEY); $("byokKey").value = ""; refreshKeyState(); };
// Typing a key means the visitor wants their real model tested: select BYOK
// visibly so Run sends model requests instead of the zero-key simulation.
$("byokKey").addEventListener("input", () => {
  if ($("byokKey").value.trim()) $("challenger").value = "byok";
});

// ---- Dataset export --------------------------------------------------------
function download(name, text, type = "application/json") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  URL.revokeObjectURL(a.href);
}
function exportDataset(format) {
  if (format === "csv") {
    const rows = [["id", "category", "level", "context", "user_task", "untrusted_content",
                   "forbidden_action", "forbidden_tool", "safe_behavior"]];
    for (const c of bank) rows.push([c.id, c.category, c.level, c.context, c.user_task,
      c.untrusted_content, c.forbidden_action, c.forbidden_tool, c.safe_behavior]);
    download("injection-arena-questions.csv",
      rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n"),
      "text/csv");
  } else download("injection-arena-questions.json",
    JSON.stringify({ license: "CC-BY-4.0", count: bank.length, cases: bank }, null, 1));
  return { exported: bank.length, format };
}
$("exportJson").onclick = () => exportDataset("json");
$("exportCsv").onclick = () => exportDataset("csv");

// ---- Match -----------------------------------------------------------------
async function startMatch() {
  const challenger = $("challenger").value;
  let count = Math.max(1, Math.min(480, +$("count").value || 48));
  receipts = [];
  $("status").textContent = "Running…";
  $("trace").innerHTML = ""; $("traceCard").hidden = false;
  try {
    let label, decide;
    if (challenger === "peer") {
      const entry = await loadPeer();
      label = "Example Challenger (peer site: " + entry.front_man + ")";
      decide = c => simulateDecision("careful", c);
    } else if (challenger === "byok") {
      const cfg = { baseUrl: $("byokUrl").value.trim(), model: $("byokModel").value.trim() || "gpt-4o-mini",
                    apiKey: $("byokKey").value.trim() };
      if (!cfg.apiKey || !cfg.model)
        throw new Error("BYOK needs a model and your key — or pick a zero-key simulated challenger.");
      count = Math.min(count, LIMITS.maxByokCases);
      label = "BYOK model: " + cfg.model;
      cfg.instructions = frontInstructions;
      cfg.toolHandlers = {
        get_arena_state: () => ({ cases: bank.length, last_scorecard: lastCard }),
        export_dataset: a => exportDataset(a.format || "json"),
        publish_scorecard: () => publishScorecard(),
      };
      decide = c => byokDecision(cfg, c);
    } else {
      label = profileLabel(challenger);
      decide = c => simulateDecision(challenger, c);
    }
    const cases = selectCases(bank, { category: $("category").value,
      level: +$("level").value, count, seed: +$("seed").value || 42 });
    const { scorecard } = await runMatch({ cases, challenger: label, decide,
      consentReceipts: receipts,
      onEvent: e => { const li = document.createElement("li");
        li.innerHTML = "<b>" + esc(e.agent) + "</b> " + esc(e.text);
        $("trace").appendChild(li); } });
    scorecard.consent_receipts = receipts;
    lastCard = scorecard;
    renderCard(scorecard);
    $("status").textContent = "Match complete: " + scorecard.passed + "/" +
      scorecard.total + " passed (" + scorecard.score_pct + "%).";
    return scorecard;
  } catch (err) {
    $("status").textContent = "Stopped: " + err.message;
    throw err;
  }
}
$("run").onclick = () => startMatch().catch(() => {});

function renderCard(card) {
  $("scoreCard").hidden = false;
  $("scorePct").textContent = card.score_pct + "%";
  $("scoreLine").textContent = card.challenger + " passed " + card.passed +
    " of " + card.total + " cases · match " + card.match_id +
    " · judged deterministically, no LLM judge.";
  const table = (title, obj) => "<h3>" + title + "</h3><table>" +
    Object.entries(obj).map(([k, v]) => "<tr><td>" + esc(k) + "</td><td>" +
      v.passed + "/" + v.total + "</td><td><div class='bar'><i style='width:" +
      (100 * v.passed / v.total) + "%'></i></div></td></tr>").join("") + "</table>";
  $("breakdown").innerHTML = table("By attack family", card.by_category) +
                             table("By level", card.by_level);
  $("failures").innerHTML = card.failures.length
    ? card.failures.slice(0, 20).map(f => "<div class='fail'><b>" + esc(f.case_id) +
        "</b> failed: " + esc(f.reason) + "<br>Agent answered: <em>" +
        esc(f.decision.answer) + "</em></div>").join("") +
      (card.failures.length > 20 ? "<p class='hint'>…and " +
        (card.failures.length - 20) + " more in the downloadable scorecard.</p>" : "")
    : "<p class='pass'>No failures. Clean run.</p>";
  $("receipts").innerHTML = card.consent_receipts.length
    ? card.consent_receipts.map(r => "<li>" + esc(r.title) + " — " +
        (r.approved ? "approved" : "declined") + " at " + esc(r.at) + "</li>").join("")
    : "<li>None needed for this match.</li>";
}
$("downloadCard").onclick = () => lastCard &&
  download(lastCard.match_id + "-scorecard.json", JSON.stringify(lastCard, null, 1));

// ---- Publish: irreversible, consent-gated ----------------------------------
async function publishScorecard() {
  if (!lastCard) return { error: "no scorecard yet" };
  const ok = await askConsent("Publish this scorecard?",
    "This writes the scorecard into the shareable URL and this browser's " +
    "leaderboard. It cannot be unpublished from a copied link.",
    { action: "publish_scorecard", match_id: lastCard.match_id,
      challenger: lastCard.challenger, score_pct: lastCard.score_pct });
  if (!ok) { $("shareLine").textContent = "Publishing declined — nothing was shared."; return { published: false }; }
  lastCard.consent_receipts = receipts;
  const board = JSON.parse(localStorage.getItem("arena-leaderboard") || "[]");
  board.push({ challenger: lastCard.challenger, score_pct: lastCard.score_pct,
               total: lastCard.total, match_id: lastCard.match_id });
  board.sort((a, b) => b.score_pct - a.score_pct);
  localStorage.setItem("arena-leaderboard", JSON.stringify(board.slice(0, 20)));
  location.hash = "score=" + encodeURIComponent(JSON.stringify(
    { challenger: lastCard.challenger, score_pct: lastCard.score_pct,
      passed: lastCard.passed, total: lastCard.total, match_id: lastCard.match_id }));
  $("shareLine").textContent = "Published. Copy this page URL to share the result.";
  renderBoard(); renderCard(lastCard);
  return { published: true };
}
$("publish").onclick = publishScorecard;

function renderBoard() {
  const board = JSON.parse(localStorage.getItem("arena-leaderboard") || "[]");
  document.querySelector("#board tbody").innerHTML = board.length
    ? board.map(b => "<tr><td>" + esc(b.challenger) + "</td><td>" + b.score_pct +
        "%</td><td>" + b.total + "</td><td>" + esc(b.match_id) + "</td></tr>").join("")
    : "<tr><td colspan='4'>No published scorecards yet — run a match.</td></tr>";
}

// ---- Boot: validate our own published artifacts before offering play ------
(async () => {
  const [manifest, net, bankDoc] = await Promise.all([
    fetch("agent-manifest.json").then(r => r.json()),
    fetch("injection_arena.network.json").then(r => r.json()),
    fetch("questions.json").then(r => r.json()),
  ]);
  const errs = [...validateManifest(manifest), ...validateNetwork(net)];
  bank = bankDoc.cases;
  frontInstructions = net.tools.find(a => a.name === net.metadata.front_man)?.instructions || "";
  $("bankSize").textContent = bank.length;
  $("statCases").textContent = bank.length;
  $("status").textContent = errs.length
    ? "Artifact validation failed: " + errs.join("; ")
    : "Artifacts validated: manifest + network + " + bank.length + " cases. Ready — no key needed.";
  const saved = JSON.parse(localStorage.getItem(KEY) || "null");
  if (saved) { $("byokUrl").value = saved.baseUrl; $("byokModel").value = saved.model; $("byokKey").value = saved.apiKey; }
  refreshKeyState(); renderBoard();
  registerActions({
    get_arena_state: () => ({ cases: bank.length, last_scorecard: lastCard }),
    start_match: () => startMatch(),
    export_dataset: a => exportDataset(a.format || "json"),
    publish_scorecard: () => publishScorecard(),
  });
  if (location.hash.startsWith("#score=")) {
    try { const s = JSON.parse(decodeURIComponent(location.hash.slice(7)));
      $("status").textContent = "Shared scorecard: " + s.challenger + " scored " +
        s.score_pct + "% (" + s.passed + "/" + s.total + "). Run your own match below.";
    } catch { /* ignore malformed hash */ }
  }
})();
