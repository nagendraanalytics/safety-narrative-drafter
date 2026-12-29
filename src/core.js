// Safety case narratives, worked out in the browser. Dates are plain ISO strings.
export const DAY = 864e5;
export const toDate = (iso) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(iso ?? "").trim()); if (!m) return null; const d = Date.UTC(+m[1], m[2] - 1, +m[3]); return new Date(d).getUTCMonth() === m[2] - 1 && +m[1] > 1899 && +m[1] < 2200 ? d : null; };
export const days = (a, b) => { const x = toDate(a), y = toDate(b); return x === null || y === null ? null : Math.round((y - x) / DAY); };
// Day 1 is the first day of dosing, as study day is usually counted; there is no day 0.
export const studyDay = (start, when) => { const d = days(start, when); return d === null ? null : d >= 0 ? d + 1 : d; };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const longDate = (iso) => { const d = toDate(iso); if (d === null) return "an unknown date"; const x = new Date(d); return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]} ${x.getUTCFullYear()}`; };
export const spanWords = (n) => n === null ? "an unknown time" : n === 0 ? "the same day" : n === 1 ? "1 day" : n < 0 ? `${-n} days earlier` : n < 90 ? `${n} days` : n < 730 ? `${Math.round(n / 30.44)} months` : `${(n / 365.25).toFixed(1)} years`;

export const SERIOUS = [["death", "resulted in death"], ["lifeThreat", "was life-threatening"], ["hospital", "required hospital admission or made a stay longer"], ["disability", "caused lasting disability"], ["congenital", "was a birth defect"], ["important", "was medically important"]];
export const OUTCOMES = [["recovered", "recovered"], ["recovering", "recovering"], ["notRecovered", "not recovered"], ["sequelae", "recovered with lasting effects"], ["fatal", "fatal"], ["unknown", "unknown"]];
export const ACTIONS = [["withdrawn", "the study drug was permanently stopped"], ["interrupted", "the study drug was held"], ["reduced", "the dose was reduced"], ["increased", "the dose was increased"], ["unchanged", "no change was made to the study drug"], ["notApplicable", "no action was possible"], ["unknown", "the action taken is unknown"]];
export const CAUSALITY = ["Certain", "Probable", "Possible", "Unlikely", "Conditional", "Unassessable"];

// Naranjo (1981). Each answer scores yes / no / do not know.
export const NARANJO = [
  { id: "previous", q: "Are there earlier conclusive reports of this reaction?", y: 1, n: 0, u: 0 },
  { id: "afterDrug", q: "Did the event appear after the drug was given?", y: 2, n: -1, u: 0 },
  { id: "dechallenge", q: "Did it improve when the drug was stopped, or an antidote given?", y: 1, n: 0, u: 0 },
  { id: "rechallenge", q: "Did it come back when the drug was given again?", y: 2, n: -1, u: 0 },
  { id: "otherCause", q: "Could anything else alone have caused it?", y: -1, n: 2, u: 0 },
  { id: "placebo", q: "Did it come back when a placebo was given?", y: -1, n: 1, u: 0 },
  { id: "toxic", q: "Was the drug found in blood at a harmful level?", y: 1, n: 0, u: 0 },
  { id: "doseRelated", q: "Was it worse on more drug, or milder on less?", y: 1, n: 0, u: 0 },
  { id: "pastExposure", q: "Has the patient had the same reaction to this drug before?", y: 1, n: 0, u: 0 },
  { id: "objective", q: "Was the event confirmed by any objective evidence?", y: 1, n: 0, u: 0 },
];
export function naranjo(answers) {
  let total = 0; const lines = [];
  for (const q of NARANJO) { const a = answers[q.id] ?? "u", pts = a === "y" ? q.y : a === "n" ? q.n : q.u; total += pts; lines.push({ ...q, a, pts }); }
  const label = total >= 9 ? "Definite" : total >= 5 ? "Probable" : total >= 1 ? "Possible" : "Doubtful";
  return { total, label, lines };
}
// WHO-UMC, applied in order: the first set of conditions that fits decides it.
export function whoUmc(f) {
  const { timing, otherCause, dechallenge, rechallenge, known, levels, enough } = f;
  if (!enough) return { label: "Unassessable", why: "There is not enough information, or it contradicts itself." };
  if (timing === "plausible" && otherCause === "no" && dechallenge === "improved" && rechallenge === "returned") return { label: "Certain", why: "The timing fits, nothing else explains it, it improved when the drug stopped and came back when it was given again." };
  if (timing === "plausible" && otherCause === "no" && dechallenge === "improved") return { label: "Probable", why: "The timing fits, nothing else is a likely cause, and it improved when the drug stopped." };
  if (timing === "plausible" && (otherCause !== "yes" || known)) return { label: "Possible", why: `The timing fits${otherCause === "unknown" ? ", though another cause cannot be ruled out" : known ? ", and this reaction is known for the drug" : ""}.` };
  if (timing === "unlikely" || otherCause === "yes") return { label: "Unlikely", why: timing === "unlikely" ? "The timing makes the drug an improbable cause." : "Something else explains the event." };
  if (!levels) return { label: "Conditional", why: "More data are needed before this can be judged." };
  return { label: "Possible", why: "The timing fits and no other cause is established." };
}
// The four pieces a case must have before it can be reported at all (ICH E2B / regulatory minimum).
export const MINIMUM = [
  { id: "patient", name: "An identifiable patient", has: (c) => !!(c.patientId.trim() || c.age || c.sex) },
  { id: "reporter", name: "An identifiable reporter", has: (c) => !!c.reporter.trim() },
  { id: "product", name: "A suspect product", has: (c) => !!c.drug.trim() },
  { id: "event", name: "An adverse event", has: (c) => !!c.event.trim() },
];
export const WANTED = [
  { id: "onset", name: "Date the event started", ask: "On what date did the event start?", has: (c) => toDate(c.onset) !== null },
  { id: "drugStart", name: "Date the study drug started", ask: "On what date was the first dose given?", has: (c) => toDate(c.drugStart) !== null },
  { id: "dose", name: "Dose, route and how often", ask: "What dose, by what route and how often was it being taken?", has: (c) => !!c.dose.trim() },
  { id: "outcome", name: "Outcome of the event", ask: "What was the outcome of the event, and on what date?", has: (c) => c.outcome !== "unknown" },
  { id: "action", name: "Action taken with the drug", ask: "What was done with the study drug when the event started?", has: (c) => c.action !== "unknown" },
  { id: "serious", name: "Why it is serious", ask: "Which seriousness criteria does this case meet?", has: (c) => c.serious.length > 0 },
  { id: "history", name: "Relevant medical history", ask: "Does the patient have any relevant medical history, including none known?", has: (c) => !!c.history.trim() },
  { id: "conmeds", name: "Other medicines being taken", ask: "What other medicines was the patient taking, including none?", has: (c) => !!c.conmeds.trim() },
  { id: "treatment", name: "Treatment given for the event", ask: "Was any treatment given for the event?", has: (c) => !!c.treatment.trim() },
  { id: "causality", name: "The investigator's view on cause", ask: "Does the investigator consider the event related to the study drug?", has: (c) => !!c.invCausality.trim() },
  { id: "age", name: "Age", ask: "How old is the patient?", has: (c) => !!c.age },
  { id: "sex", name: "Sex", ask: "What is the patient's sex?", has: (c) => !!c.sex },
];
export const completeness = (c) => ({ minimum: MINIMUM.map((m) => ({ ...m, found: m.has(c) })), wanted: WANTED.map((w) => ({ ...w, found: w.has(c) })) });
export const queries = (c) => WANTED.filter((w) => !w.has(c)).map((w) => w.ask);

const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
const join = (xs) => xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`;
const pronoun = (sex) => sex === "female" ? ["she", "her"] : sex === "male" ? ["he", "his"] : ["the patient", "their"];

export function narrative(c) {
  const [he, his] = pronoun(c.sex), out = [];
  const who = [c.age ? `${c.age}-year-old` : null, c.sex === "female" ? "female" : c.sex === "male" ? "male" : null, "patient"].filter(Boolean).join(" ");
  const id = [c.caseId.trim() ? `case ${c.caseId.trim()}` : null, c.study.trim() ? `study ${c.study.trim()}` : null].filter(Boolean).join(" from ");
  out.push(`${id ? `${cap(id)} concerns a ` : "This report concerns a "}${who}${c.patientId.trim() ? ` (${c.patientId.trim()})` : ""}${c.country.trim() ? ` in ${c.country.trim()}` : ""}, reported by ${c.reporter.trim() || "an unspecified reporter"}${toDate(c.reportDate) ? ` on ${longDate(c.reportDate)}` : ""}.`);
  const hist = c.history.trim(), con = c.conmeds.trim();
  out.push(`${cap(his)} medical history ${hist ? `included ${hist}` : "was not reported"}.${con ? ` Concomitant medication${/,| and /.test(con) ? "s" : ""} included ${con}.` : " No concomitant medications were reported."}`);
  const dosing = [c.dose.trim(), c.route.trim(), c.frequency.trim()].filter(Boolean).join(" ");
  out.push(`${cap(he)} began ${c.drug.trim() || "the study drug"}${dosing ? ` ${dosing}` : ""} on ${longDate(c.drugStart)}${c.indication.trim() ? ` for ${c.indication.trim()}` : ""}.`);
  const sd = studyDay(c.drugStart, c.onset), lat = days(c.drugStart, c.onset);
  const crit = c.serious.map((k) => (SERIOUS.find((s) => s[0] === k) || ["", k])[1]);
  out.push(`On ${longDate(c.onset)}${sd !== null ? `, study day ${sd}${lat !== null && lat >= 0 ? ` and ${spanWords(lat)} after the first dose` : ""}` : ""}, ${he} experienced ${c.event.trim() || "an adverse event"}${c.eventDetail.trim() ? `: ${c.eventDetail.trim()}` : ""}.${crit.length ? ` The event was assessed as serious because it ${join(crit)}.` : ""}`);
  if (c.tests.trim()) out.push(`Investigations showed ${c.tests.trim()}.`);
  const act = (ACTIONS.find((a) => a[0] === c.action) || ["", "no action was recorded"])[1];
  out.push(`${cap(act)}${toDate(c.actionDate) && c.action !== "unknown" && c.action !== "notApplicable" ? ` on ${longDate(c.actionDate)}` : ""}.${c.treatment.trim() ? ` The event was treated with ${c.treatment.trim()}.` : " No treatment was given for the event."}`);
  if (c.dechallenge && c.dechallenge !== "notDone") out.push(c.dechallenge === "improved" ? `The event improved after the study drug was stopped.` : c.dechallenge === "unchanged" ? `The event did not change after the study drug was stopped.` : `The outcome of stopping the study drug is not known.`);
  if (c.rechallenge && c.rechallenge !== "notDone") out.push(c.rechallenge === "returned" ? `The event returned when the study drug was given again.` : c.rechallenge === "noReturn" ? `The event did not return when the study drug was given again.` : `The outcome of giving the study drug again is not known.`);
  const outc = (OUTCOMES.find((o) => o[0] === c.outcome) || ["", "unknown"])[1], dur = days(c.onset, c.outcomeDate);
  out.push(`The outcome of the event was ${outc}${toDate(c.outcomeDate) ? ` on ${longDate(c.outcomeDate)}${dur !== null && dur >= 0 ? `, ${spanWords(dur)} after onset` : ""}` : ""}.${c.outcome === "fatal" ? ` ${cap(c.autopsy.trim() ? `An autopsy ${c.autopsy.trim()}` : "No autopsy information was provided")}.` : ""}`);
  out.push(c.invCausality.trim() ? `The investigator assessed the event as ${c.invCausality.trim()} to ${c.drug.trim() || "the study drug"}.${c.sponsorCausality.trim() ? ` The sponsor assessed the event as ${c.sponsorCausality.trim()}.` : ""}`
    : `The investigator did not give a view on whether ${c.drug.trim() || "the study drug"} caused the event.${c.sponsorCausality.trim() ? ` The sponsor assessed the event as ${c.sponsorCausality.trim()}.` : ""}`);
  if (c.comment.trim()) out.push(c.comment.trim());
  return out.join(" ").replace(/\s{2,}/g, " ").replace(/\s+\./g, ".");
}
export function timeline(c) {
  const pts = [["First dose", c.drugStart], ["Event started", c.onset], ["Action taken", c.actionDate], ["Outcome", c.outcomeDate]]
    .map(([name, iso]) => ({ name, iso, t: toDate(iso) })).filter((p) => p.t !== null).sort((a, b) => a.t - b.t);
  if (!pts.length) return { pts: [], span: 0 };
  const a = pts[0].t, b = pts.at(-1).t, span = Math.round((b - a) / DAY);
  return { pts: pts.map((p) => ({ ...p, day: Math.round((p.t - a) / DAY), studyDay: studyDay(c.drugStart, p.iso) })), span, from: a, to: b };
}
export function problems(c) {
  const e = [], bad = (k, t) => e.push([k, t]);
  for (const [k, label] of [["drugStart", "the first dose"], ["onset", "the event starting"], ["actionDate", "the action taken"], ["outcomeDate", "the outcome"], ["reportDate", "the report"]])
    if (String(c[k] ?? "").trim() && toDate(c[k]) === null) bad(k, `Write the date for ${label} as 2026-05-14.`);
  if (c.age !== "" && !(Number.isInteger(+c.age) && +c.age >= 0 && +c.age <= 120)) bad("age", "Age should be a whole number from 0 to 120.");
  const d = (k) => toDate(c[k]);
  if (d("drugStart") && d("onset") && d("onset") < d("drugStart")) bad("onset", "The event starts before the first dose. Check the dates.");
  if (d("onset") && d("outcomeDate") && d("outcomeDate") < d("onset")) bad("outcomeDate", "The outcome is before the event started. Check the dates.");
  if (d("onset") && d("actionDate") && d("actionDate") < d("onset")) bad("actionDate", "The action was taken before the event started. Check the dates.");
  if (c.outcome === "fatal" && !c.serious.includes("death")) bad("outcome", "The outcome is fatal but death is not ticked as a seriousness criterion.");
  if (c.serious.includes("death") && c.outcome !== "fatal" && c.outcome !== "unknown") bad("outcome", "Death is ticked as a seriousness criterion but the outcome is not fatal.");
  return e;
}
// Batch: one case a line. Columns are named in the first line.
export const COLS = ["caseId", "patientId", "age", "sex", "country", "event", "onset", "drug", "drugStart", "dose", "outcome", "action", "serious"];
export function readTable(text, blank) {
  const lines = String(text).replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim()), out = [], errs = [];
  if (!lines.length) return { rows: [], errs: [] };
  const sep = lines[0].includes("\t") ? "\t" : ",";
  const head = split(lines[0], sep).map((h) => h.trim().toLowerCase().replace(/[^a-z]/g, ""));
  const map = COLS.map((c) => head.indexOf(c.toLowerCase()));
  if (map.every((i) => i < 0)) return { rows: [], errs: [`The first line should name the columns: ${COLS.join(", ")}.`] };
  lines.slice(1).forEach((line, i) => {
    const cells = split(line, sep), c = { ...blank };
    COLS.forEach((name, j) => { if (map[j] >= 0) { const v = (cells[map[j]] ?? "").trim();
      if (name === "serious") c.serious = v ? v.split(/[;|]/).map((s) => s.trim()).filter((s) => SERIOUS.some((q) => q[0] === s)) : [];
      else if (name === "outcome") c.outcome = OUTCOMES.some((o) => o[0] === v) ? v : "unknown";
      else if (name === "action") c.action = ACTIONS.some((a) => a[0] === v) ? v : "unknown";
      else c[name] = v; } });
    const p = problems(c); if (p.length) errs.push(`Line ${i + 2}: ${p[0][1]}`);
    out.push(c);
  });
  return { rows: out, errs };
}
function split(line, sep) { const out = []; let cur = "", q = false; for (let i = 0; i < line.length; i++) { const ch = line[i];
  if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
  else if (ch === '"' && !cur.trim()) { q = true; cur = ""; } else if (ch === sep) { out.push(cur); cur = ""; } else cur += ch; }
  out.push(cur); return out; }
