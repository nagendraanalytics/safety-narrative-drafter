import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import * as C from "../src/core.js";
const REF = JSON.parse(readFileSync(new URL("./reference.json", import.meta.url)));
const CASE = (o = {}) => ({ caseId: "2026-000123", study: "ABC-301", patientId: "0104-007", age: "62", sex: "female", country: "India", reporter: "the investigator", reportDate: "2026-06-02",
  history: "type 2 diabetes and high blood pressure", conmeds: "metformin and amlodipine", drug: "Study drug X", dose: "50 mg", route: "by mouth", frequency: "once daily", indication: "moderate plaque psoriasis",
  drugStart: "2026-03-10", event: "acute pancreatitis", eventDetail: "severe upper abdominal pain", onset: "2026-05-28", serious: ["hospital", "important"], tests: "lipase 1,240 U/L",
  action: "withdrawn", actionDate: "2026-05-28", treatment: "fluids and pain relief", dechallenge: "improved", rechallenge: "notDone", outcome: "recovered", outcomeDate: "2026-06-09",
  autopsy: "", invCausality: "possibly related", sponsorCausality: "possibly related", comment: "", ...o });

test("dates are counted the same way as Python's datetime", () => { for (const [a, b, n] of REF.days) assert.equal(C.days(a, b), n, `${a} to ${b}`);
  for (const [a, b, n] of REF.studyDay) assert.equal(C.studyDay(a, b), n, `study day ${a} to ${b}`); });
test("bad dates are refused, not guessed", () => { for (const s of REF.badDates) assert.equal(C.toDate(s), null, s); assert.equal(C.days("2026-02-30", "2026-03-01"), null); assert.equal(C.longDate("nonsense"), "an unknown date"); assert.ok(C.toDate("2024-02-29") !== null, "a real leap day is fine"); });
test("the Naranjo score matches the published weights on 63 answer sets", () => { for (const c of REF.naranjo) { const r = C.naranjo(c.answers); assert.equal(r.total, c.total, JSON.stringify(c.answers)); assert.equal(r.label, c.label); }
  assert.equal(C.naranjo({}).total, 0, "no answers scores nothing"); assert.equal(C.naranjo({}).label, "Doubtful");
  const all = Object.fromEntries(C.NARANJO.map((q) => [q.id, "y"])); assert.equal(C.naranjo(all).total, REF.extremes.allYes); });
test("the score lines add up to the total", () => { const a = { previous: "y", afterDrug: "y", dechallenge: "y", otherCause: "n", objective: "y" }, r = C.naranjo(a);
  assert.equal(r.lines.reduce((s, l) => s + l.pts, 0), r.total); assert.equal(r.lines.length, 10); });
test("WHO-UMC agrees with the truth table on all 576 combinations", () => { assert.equal(REF.whoUmc.length, 576); for (const row of REF.whoUmc) assert.equal(C.whoUmc(row.f).label, row.label, JSON.stringify(row.f)); });
test("WHO-UMC gives a reason every time, and Conditional when data are thin", () => { for (const row of REF.whoUmc.slice(0, 40)) assert.ok(C.whoUmc(row.f).why.length > 10);
  assert.equal(C.whoUmc({ timing: "unknown", otherCause: "unknown", dechallenge: "unknown", rechallenge: "notDone", known: false, levels: false, enough: true }).label, "Conditional"); });
test("the narrative carries every fact that was entered", () => { const c = CASE(), n = C.narrative(c);
  for (const bit of ["2026-000123", "ABC-301", "62-year-old", "female", "0104-007", "India", "the investigator", "type 2 diabetes", "metformin", "Study drug X", "50 mg", "by mouth", "once daily", "psoriasis", "10 March 2026", "28 May 2026", "acute pancreatitis", "lipase 1,240 U/L", "fluids and pain relief", "9 June 2026", "possibly related"]) assert.ok(n.includes(bit), `missing: ${bit}`);
  assert.ok(n.includes("study day 80"), n); assert.ok(n.includes("79 days after the first dose")); assert.ok(n.includes("12 days after onset")); assert.ok(/^Case 2026-000123 from study ABC-301 concerns/.test(n), n.slice(0, 60)); });
test("the narrative says plainly when something is not known", () => { const bare = C.narrative(CASE({ history: "", conmeds: "", treatment: "", outcome: "unknown", outcomeDate: "", action: "unknown", serious: [], tests: "", eventDetail: "", sponsorCausality: "", invCausality: "" }));
  assert.ok(bare.includes("No concomitant medications were reported")); assert.ok(bare.includes("medical history was not reported")); assert.ok(!/unknown on \d/.test(bare), "no date hangs off an unknown action"); assert.ok(bare.includes("No treatment was given")); assert.ok(bare.includes("the action taken is unknown".replace(/^./, (x) => x.toUpperCase()))); assert.ok(bare.includes("outcome of the event was unknown")); assert.ok(bare.includes("did not give a view on whether")); assert.ok(!/undefined|null|NaN/.test(bare), bare); });
test("the pronouns and plurals follow the patient", () => { assert.ok(C.narrative(CASE({ sex: "male" })).includes("His medical history")); assert.ok(C.narrative(CASE({ sex: "male" })).includes("He began"));
  assert.ok(C.narrative(CASE({ sex: "" })).includes("The patient began")); assert.ok(C.narrative(CASE({ conmeds: "metformin" })).includes("Concomitant medication included")); assert.ok(C.narrative(CASE({ conmeds: "metformin and aspirin" })).includes("Concomitant medications included")); });
test("a death case reads correctly", () => { const n = C.narrative(CASE({ outcome: "fatal", serious: ["death"], outcomeDate: "2026-06-09", autopsy: "showed pulmonary embolism" }));
  assert.ok(n.includes("resulted in death")); assert.ok(n.includes("outcome of the event was fatal")); assert.ok(n.includes("An autopsy showed pulmonary embolism"));
  assert.ok(C.narrative(CASE({ outcome: "fatal", serious: ["death"] })).includes("No autopsy information was provided")); });
test("the timeline is in order and counts from the first dose", () => { const t = C.timeline(CASE()); assert.equal(t.pts.length, 4); assert.equal(t.span, 91);
  assert.deepEqual(t.pts.map((p) => p.day), [0, 79, 79, 91]); assert.deepEqual(t.pts.map((p) => p.studyDay), [1, 80, 80, 92]);
  for (let i = 1; i < t.pts.length; i++) assert.ok(t.pts[i].t >= t.pts[i - 1].t); assert.equal(C.timeline(CASE({ drugStart: "", onset: "", actionDate: "", outcomeDate: "" })).pts.length, 0); });
test("the minimum four and the follow-up questions", () => { const full = C.completeness(CASE()); assert.ok(full.minimum.every((m) => m.found)); assert.equal(C.queries(CASE()).length, 0);
  const thin = CASE({ patientId: "", age: "", sex: "", reporter: "", drug: "", event: "", onset: "", drugStart: "", dose: "", outcome: "unknown", action: "unknown", serious: [], history: "", conmeds: "", treatment: "", invCausality: "" });
  assert.equal(C.completeness(thin).minimum.filter((m) => m.found).length, 0); assert.equal(C.queries(thin).length, C.WANTED.length);
  assert.ok(C.queries(CASE({ onset: "" })).some((q) => /date did the event start/.test(q))); });
test("dates that cannot be true are caught", () => { const k = (c) => C.problems(c).map((x) => x[0]);
  assert.deepEqual(k(CASE()), []); assert.ok(k(CASE({ onset: "2026-03-01" })).includes("onset"));
  assert.ok(k(CASE({ outcomeDate: "2026-05-01" })).includes("outcomeDate")); assert.ok(k(CASE({ actionDate: "2026-05-01" })).includes("actionDate"));
  assert.ok(k(CASE({ onset: "14/05/2026" })).includes("onset")); assert.ok(k(CASE({ age: "200" })).includes("age")); assert.ok(k(CASE({ age: "abc" })).includes("age"));
  assert.ok(k(CASE({ outcome: "fatal" })).includes("outcome"), "fatal without the death criterion"); assert.ok(k(CASE({ serious: ["death"] })).includes("outcome"), "death ticked but not fatal");
  assert.deepEqual(k(CASE({ outcome: "fatal", serious: ["death"] })), []); });
test("a pasted table becomes cases", () => { const blank = CASE({ caseId: "", event: "", onset: "", drug: "", drugStart: "" });
  const t = `caseId,age,sex,event,onset,drug,drugStart,outcome,action,serious\nA1,62,female,pancreatitis,2026-05-28,Drug X,2026-03-10,recovered,withdrawn,hospital|important\nA2,45,male,rash,2026-04-02,Drug X,2026-03-10,recovering,interrupted,important`;
  const { rows, errs } = C.readTable(t, blank); assert.equal(errs.length, 0); assert.equal(rows.length, 2);
  assert.equal(rows[0].caseId, "A1"); assert.deepEqual(rows[0].serious, ["hospital", "important"]); assert.equal(rows[1].action, "interrupted");
  assert.ok(C.narrative(rows[1]).includes("45-year-old male")); assert.ok(C.narrative(rows[1]).includes("rash"));
  assert.equal(C.readTable("nothing useful here\n1,2,3", blank).errs.length, 1);
  assert.equal(C.readTable(`caseId,onset,drugStart\nB1,2026-01-01,2026-02-02`, blank).errs.length, 1, "an impossible date is reported");
  assert.equal(C.readTable("", blank).rows.length, 0);
  assert.equal(C.readTable(`caseId,event\n"X, with comma",rash`, blank).rows[0].caseId, "X, with comma"); });
test("made-up values in a table do not slip through", () => { const blank = CASE(); const { rows } = C.readTable(`caseId,outcome,action,serious\nZ,explodes,teleported,nonsense|death`, blank);
  assert.equal(rows[0].outcome, "unknown"); assert.equal(rows[0].action, "unknown"); assert.deepEqual(rows[0].serious, ["death"]); });
