const $ = (s, r = document) => r.querySelector(s), KEY = "narrative-v1", X = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const EX = { caseId: "2026-000123", study: "ABC-301", patientId: "0104-007", age: "62", sex: "female", country: "India", reporter: "the investigator", reportDate: "2026-06-02",
  history: "type 2 diabetes and high blood pressure", conmeds: "metformin 1,000 mg twice daily and amlodipine 5 mg once daily", drug: "Study drug X", dose: "50 mg", route: "by mouth", frequency: "once daily", indication: "moderate plaque psoriasis",
  drugStart: "2026-03-10", event: "acute pancreatitis", eventDetail: "severe upper abdominal pain radiating to the back, with vomiting", onset: "2026-05-28", serious: ["hospital", "important"],
  tests: "lipase 1,240 U/L (upper limit 60) and a CT scan showing pancreatic inflammation", action: "withdrawn", actionDate: "2026-05-28", treatment: "intravenous fluids, nil by mouth and pain relief",
  dechallenge: "improved", rechallenge: "notDone", outcome: "recovered", outcomeDate: "2026-06-09", autopsy: "", invCausality: "possibly related", sponsorCausality: "possibly related", comment: "" };
const BLANK = () => Object.fromEntries(Object.keys(EX).map((k) => [k, k === "serious" ? [] : k === "outcome" ? "unknown" : k === "action" ? "unknown" : k === "dechallenge" || k === "rechallenge" ? "notDone" : ""]));
const NAR0 = { previous: "y", afterDrug: "y", dechallenge: "y", rechallenge: "u", otherCause: "n", placebo: "u", toxic: "u", doseRelated: "u", pastExposure: "n", objective: "y" };
const WHO0 = { timing: "plausible", otherCause: "no", dechallenge: "improved", rechallenge: "notDone", known: true, levels: true, enough: true };
const BASE = () => ({ c: { ...EX, serious: [...EX.serious] }, nar: { ...NAR0 }, who: { ...WHO0 }, table: "", tab: "one", worker: "", agreed: false, model: "claude-sonnet-5-6" });
const clean = (o) => { const s = BASE(); if (o.c && typeof o.c === "object") for (const k of Object.keys(EX)) { if (k === "serious") { if (Array.isArray(o.c.serious)) s.c.serious = o.c.serious.filter((x) => SERIOUS.some((q) => q[0] === x)); } else if (typeof o.c[k] === "string") s.c[k] = o.c[k].slice(0, 2000); }
  if (o.nar && typeof o.nar === "object") for (const q of NARANJO) if (["y", "n", "u"].includes(o.nar[q.id])) s.nar[q.id] = o.nar[q.id];
  if (o.who && typeof o.who === "object") for (const k in WHO0) if (typeof o.who[k] === typeof WHO0[k]) s.who[k] = o.who[k];
  if (typeof o.table === "string") s.table = o.table.slice(0, 100000); if (o.tab === "one" || o.tab === "many") s.tab = o.tab;
  if (typeof o.worker === "string") s.worker = o.worker.slice(0, 300); s.agreed = o.agreed === true; if (["claude-haiku-5-5", "claude-sonnet-5-6", "claude-opus-5-6"].includes(o.model)) s.model = o.model; return s; };
let S; try { S = clean(JSON.parse(localStorage.getItem(KEY)) || {}); } catch { S = BASE(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private window */ } };
let view = null, timer = 0;
const F2 = (k, label, hint) => `<label class="wide"><b>${X(label)}</b><small>${X(hint)}</small><input type="text" data-f="${k}" id="i-${k}" value="${X(S[k])}" autocomplete="off" spellcheck="false"></label>`;
const F = (k, label, hint, type = "text", wide = false) => `<label class="${wide ? "wide" : ""}"><b>${X(label)}</b><small>${X(hint)}</small>${type === "area" ? `<textarea data-c="${k}" id="i-${k}" autocomplete="off">${X(S.c[k])}</textarea>` : `<input type="${type}" data-c="${k}" id="i-${k}" value="${X(S.c[k])}" autocomplete="off">`}</label>`;
const SEL = (k, label, hint, opts) => `<label><b>${X(label)}</b><small>${X(hint)}</small><select data-c="${k}" id="i-${k}">${opts.map(([v, t]) => `<option value="${v}" ${S.c[k] === v ? "selected" : ""}>${X(t)}</option>`).join("")}</select></label>`;

function page() {
  const one = S.tab === "one";
  $("#main").innerHTML = `<h1>Safety narrative drafter</h1>
  <div class="hero"><p class="cid" id="cid"></p><div><p id="lede"></p><div class="chips" id="chips"></div></div></div>
  <p class="priv">This is a public web page. The example is invented. Do not paste real patient data here — use your validated safety system for real cases.</p>
  <div class="row"><button class="btn" data-t="one" aria-pressed="${one}">One case</button><button class="btn" data-t="many" aria-pressed="${!one}">A table of cases</button></div>
  ${one ? `<section><h2>The case</h2><p class="soft">Fill in what you have. Anything left blank is said plainly in the narrative rather than guessed.</p>
  <h3>Patient and report</h3><div class="set">${F("caseId", "Case number", "")}${F("study", "Study", "")}${F("patientId", "Patient code", "Never a name")}${F("age", "Age", "Years")}${SEL("sex", "Sex", "", [["", "Not reported"], ["female", "Female"], ["male", "Male"]])}${F("country", "Country", "")}${F("reporter", "Reported by", "Such as the investigator")}${F("reportDate", "Date reported", "", "date")}</div>
  <h3>Medical background</h3><div class="set">${F("history", "Medical history", "Conditions before the study", "area", true)}${F("conmeds", "Other medicines", "With doses if known", "area", true)}</div>
  <h3>The study drug</h3><div class="set">${F("drug", "Study drug", "")}${F("dose", "Dose", "Such as 50 mg")}${F("route", "Route", "Such as by mouth")}${F("frequency", "How often", "Such as once daily")}${F("indication", "Given for", "")}${F("drugStart", "First dose", "", "date")}</div>
  <h3>The event</h3><div class="set">${F("event", "Event", "The reported term")}${F("onset", "Date it started", "", "date")}${F("eventDetail", "What happened", "Signs and symptoms", "area", true)}${F("tests", "Tests and results", "", "area", true)}</div>
  <p class="sm soft" style="margin-top:10px">Why is it serious?</p><div class="ticks">${SERIOUS.map(([k, t]) => `<label><input type="checkbox" data-s="${k}" ${S.c.serious.includes(k) ? "checked" : ""}>${X(t[0].toUpperCase() + t.slice(1))}</label>`).join("")}</div>
  <h3>What was done, and what happened next</h3><div class="set">${SEL("action", "Action with the study drug", "", ACTIONS.map(([k, t]) => [k, t[0].toUpperCase() + t.slice(1)]))}${F("actionDate", "Date of that action", "", "date")}${F("treatment", "Treatment given", "For the event")}${SEL("dechallenge", "After stopping the drug", "", [["notDone", "Not stopped"], ["improved", "The event improved"], ["unchanged", "No change"], ["unknown", "Not known"]])}${SEL("rechallenge", "If the drug was restarted", "", [["notDone", "Not restarted"], ["returned", "The event came back"], ["noReturn", "It did not come back"], ["unknown", "Not known"]])}${SEL("outcome", "Outcome", "", OUTCOMES.map(([k, t]) => [k, t[0].toUpperCase() + t.slice(1)]))}${F("outcomeDate", "Date of outcome", "", "date")}${S.c.outcome === "fatal" ? F("autopsy", "Autopsy", "What it showed") : ""}</div>
  <h3>Causality in the narrative</h3><div class="set">${F("invCausality", "Investigator's view", "Such as possibly related")}${F("sponsorCausality", "Sponsor's view", "")}${F("comment", "Anything to add", "Goes at the end", "area", true)}</div>
  <p class="err" id="err" role="alert"></p>
  <div class="row"><button class="btn" data-a="example">Put the example back</button><button class="btn" data-a="blank">Empty the form</button></div></section>
  <section><h2>The narrative</h2><p class="soft">Built from the fields above. Read every line and correct it.</p><div class="narr" id="narr"></div>
  <div class="row"><button class="btn" data-a="copy">Copy the narrative</button><button class="btn" data-a="copyall">Copy everything</button><span id="said" role="status" class="soft"></span></div>
  <div class="ai"><b>Improve the wording with a model (optional)</b>
  <p class="sm soft" style="margin-top:4px">Off unless you set this up. Everything above works without it. When you press a button here, the text is sent to your own Cloudflare worker, which calls the Anthropic API with your key. Never send real patient data.</p>
  <div class="set" style="margin-top:10px">${F2("worker", "Worker address", "Such as https://clinical-text-worker.your-name.workers.dev")}<label><b>Model</b><small>Dearer models write better</small><select data-f="model" id="i-model">${[["claude-haiku-5-5", "Haiku, cheapest"], ["claude-sonnet-5-6", "Sonnet, balanced"], ["claude-opus-5-6", "Opus, best"]].map(([v, t]) => `<option value="${v}" ${S.model === v ? "selected" : ""}>${t}</option>`).join("")}</select></label></div>
  <div class="ticks" style="margin-top:10px"><label><input type="checkbox" id="agreed" ${S.agreed ? "checked" : ""}>I understand the text leaves this page, and none of it is real patient data</label></div>
  <div class="row"><button class="btn" data-a="ai" data-task="narrative" ${S.worker.trim() && S.agreed ? "" : "disabled"}>Improve the narrative</button><button class="btn" data-a="ai" data-task="queries" ${S.worker.trim() && S.agreed ? "" : "disabled"}>Write the follow-up questions</button><span id="aisaid" class="soft sm" role="status"></span></div>
  <div id="aiout"></div></div></section>
  <section><h2>The case as a timeline</h2><div class="ch" id="tl"></div><div class="tw" id="tlt"></div></section>
  <section><h2>How likely is the drug to be the cause</h2><p class="soft">Two standard methods. Both are aids to judgement, not answers.</p>
  <div class="duo"><div><h3 style="margin-top:0">Naranjo</h3><div class="qs" id="nq"></div><p id="nscore" style="margin-top:12px"></p></div>
  <div><h3 style="margin-top:0">WHO-UMC</h3><div class="set" id="wq"></div><p id="wscore" style="margin-top:14px"></p></div></div></section>
  <section><h2>Is the case complete</h2><p class="soft">The four pieces a case needs before it can be reported, then the fields a reviewer will ask about.</p>
  <div class="list" id="minimum"></div><h3>Follow-up questions to send</h3><div id="queries"></div></section>`
  : `<section><h2>A table of cases</h2><p class="soft">One case a line, with the column names on the first line. Tabs or commas. Again: invented data only.</p>
  <p class="sm soft" style="margin-top:12px">Columns: ${COLS.join(", ")}. Seriousness can list several, separated by | — ${SERIOUS.map((s) => s[0]).join(", ")}. Outcome: ${OUTCOMES.map((o) => o[0]).join(", ")}. Action: ${ACTIONS.map((a) => a[0]).join(", ")}.</p>
  <textarea id="table" spellcheck="false" style="min-height:200px;font-family:ui-monospace,Menlo,monospace;font-size:.875rem" aria-label="A table of cases">${X(S.table)}</textarea>
  <div class="row"><button class="btn" data-a="exTable">Put an example table in</button><button class="btn" data-a="clearTable">Clear</button><button class="btn" data-a="copyBatch">Copy all narratives</button><span id="said" role="status" class="soft"></span></div>
  <p class="err" id="berr" role="alert"></p><div id="batch"></div></section>`}`;
  run();
}
function run() {
  save(); if (S.tab === "many") return batch();
  const c = S.c, e = problems(c);
  document.querySelectorAll("[data-c]").forEach((i) => i.setAttribute("aria-invalid", e.some(([k]) => i.id === `i-${k}`)));
  $("#err").textContent = [...new Set(e.map((v) => v[1]))].join(" ");
  const nr = naranjo(S.nar), wu = whoUmc(S.who), comp = completeness(c), q = queries(c), miss = comp.minimum.filter((m) => !m.found);
  view = { c, nr, wu, comp, q };
  $("#cid").innerHTML = `<span>Case</span>${X(c.caseId.trim() || "no number")}`;
  const crit = c.serious.length;
  $("#lede").textContent = e.length ? [...new Set(e.map((v) => v[1]))][0] : `${c.event.trim() || "An event"} in ${c.age ? `a ${c.age}-year-old` : "a patient"}${c.sex ? ` ${c.sex}` : ""}, ${crit ? `serious on ${crit} ground${crit === 1 ? "" : "s"}` : "with no seriousness criterion ticked"}.`;
  $("#chips").innerHTML = `<span class="chip ${crit ? "bad" : "warn"}">${crit ? `Serious: ${c.serious.map((k) => (SERIOUS.find((s) => s[0] === k) || [])[1]).join("; ")}` : "Seriousness not ticked"}</span><span class="chip">Naranjo ${nr.total}, ${nr.label}</span><span class="chip">WHO-UMC ${wu.label}</span><span class="chip ${miss.length ? "bad" : q.length ? "warn" : "ok"}">${miss.length ? `${miss.length} of the minimum four missing` : q.length ? `${q.length} follow-up question${q.length === 1 ? "" : "s"}` : "Complete"}</span>`;
  $("#narr").textContent = narrative(c);
  drawTimeline(); naranjoUi(); whoUi(); completenessUi();
}
function drawTimeline() {
  const t = timeline(S.c);
  if (t.pts.length < 2) { $("#tl").innerHTML = `<p class="soft" style="margin-top:12px">Add at least two dates to draw the timeline.</p>`; $("#tlt").innerHTML = ""; return; }
  const wide = innerWidth > 760, W = wide ? 1000 : 440, L = 20, R = 20, span = Math.max(1, t.span), need = wide ? 190 : 150;
  const x = (d) => L + (W - L - R) * d / span;
  // Labels are put on rows above and below the line, each far enough from the last on that row.
  const rows = [], place = [];
  for (const p of t.pts) { let r = 0; while (rows[r] !== undefined && x(p.day) - rows[r] < need) r++; rows[r] = x(p.day); place.push({ p, r }); }
  const nUp = Math.ceil(rows.length / 2), y = 24 + nUp * 34, H = y + Math.max(1, rows.length - nUp) * 34 + 8;
  let g = `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="var(--soft)" stroke-width="2"/>`;
  for (const { p, r } of place) {
    const up = r < nUp, lvl = up ? nUp - r : r - nUp + 1, yy = up ? y - 14 - (lvl - 1) * 34 : y + 14 + (lvl - 1) * 34;
    const px = x(p.day), end = px > W - 130, anc = end ? "end" : px < 110 ? "start" : "middle";
    g += `<line x1="${px}" x2="${px}" y1="${y}" y2="${yy}" stroke="var(--ac)"/><circle cx="${px}" cy="${y}" r="6" fill="var(--ac)"/>`;
    g += `<text class="s" x="${px}" y="${up ? yy - 16 : yy + 14}" text-anchor="${anc}">${X(p.name)}</text><text x="${px}" y="${up ? yy - 3 : yy + 27}" text-anchor="${anc}">${longDate(p.iso)}${p.studyDay !== null ? ` \u00b7 day ${p.studyDay}` : ""}</text>`;
  }
  $("#tl").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Timeline over ${span} days: ${t.pts.map((p) => `${p.name} on ${longDate(p.iso)}`).join(", ")}">${g}</svg>`;
  const lat = days(S.c.drugStart, S.c.onset), dur = days(S.c.onset, S.c.outcomeDate), toAct = days(S.c.onset, S.c.actionDate);
  $("#tlt").innerHTML = `<table><thead><tr><th class="l">Interval</th><th>Days</th><th class="l">In words</th></tr></thead><tbody>
  ${[["First dose to the event starting", lat], ["Event starting to the action taken", toAct], ["Event starting to the outcome", dur], ["First dose to the outcome", days(S.c.drugStart, S.c.outcomeDate)]].map(([n, v]) => `<tr><td class="l">${n}</td><td>${v === null ? "–" : v}</td><td class="l">${v === null ? "not known" : spanWords(v)}</td></tr>`).join("")}</tbody></table>`;
}
function naranjoUi() {
  const nr = view.nr;
  $("#nq").innerHTML = NARANJO.map((q) => { const a = S.nar[q.id] ?? "u";
    return `<div class="q"><span>${X(q.q)}</span><span class="seg">${[["y", "Yes"], ["n", "No"], ["u", "Not known"]].map(([v, t]) => `<button data-n="${q.id}" data-v="${v}" aria-pressed="${a === v}">${t}</button>`).join("")}</span><span class="pts">${(a === "y" ? q.y : a === "n" ? q.n : q.u) > 0 ? "+" : ""}${a === "y" ? q.y : a === "n" ? q.n : q.u}</span></div>`; }).join("");
  $("#nscore").innerHTML = `<b>Score ${nr.total}: ${nr.label}.</b> <span class="soft">9 or more is definite, 5 to 8 probable, 1 to 4 possible, 0 or less doubtful.</span>`;
}
function whoUi() {
  const w = S.who, sel = (k, label, opts) => `<label><b>${X(label)}</b><small></small><select data-w="${k}">${opts.map(([v, t]) => `<option value="${v}" ${String(w[k]) === String(v) ? "selected" : ""}>${X(t)}</option>`).join("")}</select></label>`;
  $("#wq").innerHTML = sel("timing", "Timing after the dose", [["plausible", "Fits a drug cause"], ["unlikely", "Does not fit"], ["unknown", "Not known"]])
    + sel("otherCause", "Could the illness or another drug explain it?", [["no", "No"], ["yes", "Yes"], ["unknown", "Not known"]])
    + sel("dechallenge", "On stopping the drug", [["improved", "It improved"], ["unchanged", "No change"], ["unknown", "Not known"], ["notDone", "Not stopped"]])
    + sel("rechallenge", "On restarting the drug", [["returned", "It came back"], ["noReturn", "It did not"], ["unknown", "Not known"], ["notDone", "Not restarted"]])
    + sel("known", "Is this a known reaction to the drug?", [[true, "Yes"], [false, "No or not known"]])
    + sel("levels", "Is there enough to judge at all?", [[true, "Yes"], [false, "More data needed"]])
    + sel("enough", "Is the report consistent and usable?", [[true, "Yes"], [false, "No, or it contradicts itself"]]);
  $("#wscore").innerHTML = `<b>${X(view.wu.label)}.</b> <span class="soft">${X(view.wu.why)}</span>`;
}
function completenessUi() {
  const { comp, q } = view;
  $("#minimum").innerHTML = [...comp.minimum.map((m) => ({ ...m, key: true })), ...comp.wanted].map((m) => `<div class="item ${m.found ? "yes" : "no"}"><i>${m.found ? "✓" : "✕"}</i><div><b>${X(m.name)}</b>${m.key ? ' <span class="sm soft">(required before reporting)</span>' : ""}</div></div>`).join("");
  $("#queries").innerHTML = q.length ? `<div class="narr" style="border-left-color:var(--ac2)">${q.map((x, i) => `${i + 1}. ${X(x)}`).join("\n")}</div>` : `<p style="margin-top:12px">Nothing is missing from the list.</p>`;
}
const EXTABLE = `caseId,age,sex,country,event,onset,drug,drugStart,dose,outcome,action,serious
2026-000123,62,female,India,acute pancreatitis,2026-05-28,Study drug X,2026-03-10,50 mg,recovered,withdrawn,hospital|important
2026-000124,45,male,Germany,maculopapular rash,2026-04-02,Study drug X,2026-03-18,50 mg,recovering,interrupted,important
2026-000125,71,female,Brazil,pulmonary embolism,2026-05-11,Study drug X,2026-02-02,100 mg,fatal,withdrawn,death|lifeThreat`;
function batch() {
  const blank = BLANK(), { rows, errs } = readTable(S.table, blank);
  $("#berr").textContent = errs.slice(0, 3).join(" ") + (errs.length > 3 ? ` And ${errs.length - 3} more.` : "");
  view = { rows };
  $("#cid").innerHTML = `<span>Cases</span>${rows.length}`;
  $("#lede").textContent = rows.length ? `${rows.length} narrative${rows.length === 1 ? "" : "s"} drafted from the table. Each one still needs a reviewer.` : "Paste a table, or press the button for an example.";
  const missing = rows.reduce((a, c) => a + queries(c).length, 0);
  $("#chips").innerHTML = rows.length ? `<span class="chip">${rows.length} case${rows.length === 1 ? "" : "s"}</span><span class="chip ${missing ? "warn" : "ok"}">${missing} follow-up question${missing === 1 ? "" : "s"} in all</span><span class="chip ${errs.length ? "bad" : "ok"}">${errs.length ? `${errs.length} line${errs.length === 1 ? "" : "s"} to check` : "No date problems"}</span>` : "";
  $("#batch").innerHTML = rows.map((c, i) => `<p class="bh">${X(c.caseId.trim() || `Case ${i + 1}`)}${c.event.trim() ? ` — ${X(c.event.trim())}` : ""}</p><div class="narr">${X(narrative(c))}</div>${queries(c).length ? `<p class="sm soft" style="margin-top:8px">${queries(c).length} follow-up question${queries(c).length === 1 ? "" : "s"}: ${X(queries(c).slice(0, 3).join(" "))}${queries(c).length > 3 ? " …" : ""}</p>` : ""}`).join("");
}
const copy = (t) => { if (!t) { $("#said").textContent = "Nothing to copy."; return; } navigator.clipboard.writeText(t).then(() => { $("#said").textContent = "Copied."; }, () => { $("#said").textContent = "Your browser blocked copying."; }); };
function everything() {
  const { c, nr, wu, q } = view;
  return [`Case ${c.caseId.trim() || "(no number)"}${c.study.trim() ? `, study ${c.study.trim()}` : ""}`, "", "NARRATIVE", narrative(c), "",
    "CAUSALITY", `Naranjo ${nr.total} (${nr.label}): ` + nr.lines.filter((l) => l.pts).map((l) => `${l.id} ${l.pts > 0 ? "+" : ""}${l.pts}`).join(", "), `WHO-UMC ${wu.label}. ${wu.why}`, "",
    q.length ? "FOLLOW-UP QUESTIONS" : "FOLLOW-UP: none", ...q.map((x, i) => `${i + 1}. ${x}`), "",
    "Drafted by a proof-of-concept tool. A qualified reviewer must check and approve it."].join("\n");
}
async function askModel(task, btn) {
  if (!S.worker.trim() || !S.agreed) return;
  const text = task === "queries" ? `${narrative(S.c)}\n\nMissing or unclear:\n${queries(S.c).map((q, i) => `${i + 1}. ${q}`).join("\n") || "nothing noted"}` : narrative(S.c);
  const url = S.worker.trim().replace(/\/+$/, "");
  $("#aisaid").textContent = "Asking the model…"; $("#aiout").innerHTML = "";
  document.querySelectorAll("[data-a=ai]").forEach((x) => { x.disabled = true; });
  const stop = new AbortController(), timer2 = setTimeout(() => stop.abort(), 60000);
  try {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ task, text, model: S.model }), signal: stop.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.text) { $("#aisaid").textContent = data.error || `The worker answered with ${res.status}.`; return; }
    $("#aisaid").textContent = `Done${data.usage ? ` · ${data.usage.input_tokens + data.usage.output_tokens} tokens` : ""}${data.used ? ` · ${data.used} of ${data.cap} today` : ""}.`;
    $("#aiout").innerHTML = `<div class="narr out" id="aitext"></div><div class="row"><button class="btn" data-a="useAi">Put this above</button><button class="btn" data-a="copyAi">Copy it</button></div><p class="sm soft" style="margin-top:8px">A model wrote this. Check every fact against the fields before you use it.</p>`;
    $("#aitext").textContent = data.text;
  } catch (err) {
    $("#aisaid").textContent = stop.signal.aborted ? "The worker took too long." : "Could not reach the worker. Check the address.";
  } finally { clearTimeout(timer2); document.querySelectorAll("[data-a=ai]").forEach((x) => { x.disabled = !(S.worker.trim() && S.agreed); }); }
}
const M = $("#main"), soon = (ms = 220) => { clearTimeout(timer); timer = setTimeout(run, ms); };
M.addEventListener("input", (ev) => { const t = ev.target;
  if (t.id === "table") { S.table = t.value; soon(300); } else if (t.dataset.f) { S[t.dataset.f] = t.value; save(); const on = S.worker.trim() && S.agreed; document.querySelectorAll("[data-a=ai]").forEach((b) => { b.disabled = !on; }); } else if (t.dataset.c) { S.c[t.dataset.c] = t.value; soon(); } });
M.addEventListener("change", (ev) => { const t = ev.target;
  if (t.id === "agreed") { S.agreed = t.checked; save(); document.querySelectorAll("[data-a=ai]").forEach((b) => { b.disabled = !(S.worker.trim() && S.agreed); }); return; }
  if (t.dataset.f) { S[t.dataset.f] = t.value; save(); return; }
  if (t.dataset.s) { const k = t.dataset.s; S.c.serious = t.checked ? [...new Set([...S.c.serious, k])] : S.c.serious.filter((x) => x !== k); soon(40); }
  else if (t.dataset.w) { const v = t.value; S.who[t.dataset.w] = v === "true" ? true : v === "false" ? false : v; soon(40); }
  else if (t.dataset.c === "outcome" || t.dataset.c === "sex") { S.c[t.dataset.c] = t.value; page(); }
  else if (t.dataset.c) { S.c[t.dataset.c] = t.value; soon(40); } });
M.addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.t) { S.tab = b.dataset.t; page(); return; }
  if (b.dataset.n) { S.nar[b.dataset.n] = b.dataset.v; save(); view.nr = naranjo(S.nar); naranjoUi(); run(); return; }
  const a = b.dataset.a;
  if (a === "example") { S.c = { ...EX, serious: [...EX.serious] }; page(); }
  if (a === "blank") { S.c = BLANK(); S.nar = Object.fromEntries(NARANJO.map((q) => [q.id, "u"])); S.who = { timing: "unknown", otherCause: "unknown", dechallenge: "notDone", rechallenge: "notDone", known: false, levels: false, enough: true }; page(); }
  if (a === "exTable") { S.table = EXTABLE; page(); }
  if (a === "clearTable") { S.table = ""; page(); }
  if (a === "copy") copy(narrative(S.c));
  if (a === "copyall") copy(everything());
  if (a === "copyBatch") copy((view.rows || []).map((c) => `${c.caseId.trim() || "case"}\n${narrative(c)}`).join("\n\n"));
  if (a === "ai") askModel(b.dataset.task, b);
  if (a === "useAi") { const el = $("#aitext"); if (el) { $("#narr").textContent = el.textContent; $("#aisaid").textContent = "Put above. The fields have not changed, so editing one will bring the draft back."; } }
  if (a === "copyAi") { const el = $("#aitext"); copy(el ? el.textContent : ""); }
});
let wd = innerWidth; addEventListener("resize", () => { if ((wd > 760) !== (innerWidth > 760) && S.tab === "one" && view) drawTimeline(); wd = innerWidth; });
page();
