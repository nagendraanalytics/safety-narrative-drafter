"""Independent reference numbers, worked out a different way. Use: python3 tests/make_reference.py"""
import json, random
from datetime import date, timedelta
from pathlib import Path
out = {}
# Date arithmetic across month ends, leap years and year boundaries
pairs = [("2026-03-10","2026-05-28"),("2024-02-28","2024-03-01"),("2023-02-28","2023-03-01"),("2025-12-31","2026-01-01"),
         ("2026-01-01","2026-12-31"),("2026-05-28","2026-05-28"),("2026-06-09","2026-05-28"),("2020-02-29","2021-02-28")]
out["days"] = [[a, b, (date.fromisoformat(b) - date.fromisoformat(a)).days] for a, b in pairs]
out["studyDay"] = [[a, b, (lambda d: d + 1 if d >= 0 else d)((date.fromisoformat(b) - date.fromisoformat(a)).days)] for a, b in pairs]
out["badDates"] = ["2026-02-30", "2026-13-01", "26-01-01", "2026-1-1", "", "today", "2026-00-10", "1899-01-01"]
# Naranjo: the published weights, written out again here, scored on random answer sets
W = {"previous":(1,0,0),"afterDrug":(2,-1,0),"dechallenge":(1,0,0),"rechallenge":(2,-1,0),"otherCause":(-1,2,0),
     "placebo":(-1,1,0),"toxic":(1,0,0),"doseRelated":(1,0,0),"pastExposure":(1,0,0),"objective":(1,0,0)}
def score(ans):
    t = 0
    for k, (y, n, u) in W.items():
        a = ans.get(k, "u"); t += y if a == "y" else n if a == "n" else u
    return t
def label(t): return "Definite" if t >= 9 else "Probable" if t >= 5 else "Possible" if t >= 1 else "Doubtful"
R = random.Random(7); cases = []
for _ in range(60):
    ans = {k: R.choice("ynu") for k in W}
    cases.append({"answers": ans, "total": score(ans), "label": label(score(ans))})
cases.append({"answers": {k: "y" for k in W}, "total": score({k: "y" for k in W}), "label": label(score({k: "y" for k in W}))})
cases.append({"answers": {k: "n" for k in W}, "total": score({k: "n" for k in W}), "label": label(score({k: "n" for k in W}))})
cases.append({"answers": {k: "u" for k in W}, "total": 0, "label": "Doubtful"})
out["naranjo"] = cases
out["extremes"] = {"allYes": score({k: "y" for k in W}), "allNo": score({k: "n" for k in W})}
# WHO-UMC: every combination, decided by a separate reading of the rules
timing = ["plausible", "unlikely", "unknown"]; other = ["no", "yes", "unknown"]
de = ["improved", "unchanged", "unknown", "notDone"]; re_ = ["returned", "noReturn", "unknown", "notDone"]
rows = []
for t in timing:
    for o in other:
        for d in de:
            for r in re_:
                for k in (True, False):
                    for e in (True, False):
                        if not e: lab = "Unassessable"
                        elif t == "plausible" and o == "no" and d == "improved" and r == "returned": lab = "Certain"
                        elif t == "plausible" and o == "no" and d == "improved": lab = "Probable"
                        elif t == "plausible" and (o != "yes" or k): lab = "Possible"
                        elif t == "unlikely" or o == "yes": lab = "Unlikely"
                        else: lab = "Possible"
                        rows.append({"f": {"timing": t, "otherCause": o, "dechallenge": d, "rechallenge": r, "known": k, "levels": True, "enough": e}, "label": lab})
out["whoUmc"] = rows
out["whoCount"] = len(rows)
Path(__file__).with_name("reference.json").write_text(json.dumps(out, indent=1))
print("date pairs", len(out["days"]), "naranjo cases", len(cases), "who rows", len(rows), "extremes", out["extremes"])
