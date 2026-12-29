# Safety narrative drafter

Drafts a serious adverse event narrative from case details, with a timeline, causality scores and a completeness check.

- **Narrative:** a chronological draft in the usual house style, built from the fields you fill in. Anything left blank is stated plainly rather than guessed.
- **Timeline:** the case drawn as a line, with the days between first dose, onset, action taken and outcome worked out.
- **Causality:** a Naranjo score with every line shown, and WHO-UMC with the reason for the category.
- **Completeness:** the four pieces a case needs before it can be reported, the fields a reviewer will ask about, and the follow-up questions to send.
- **A table of cases:** paste a table and get every narrative at once.

Everything runs in the browser by default: no server, no key, no network access and no AI call.

There is one optional extra. If you deploy the [clinical-text-worker](https://github.com/nagendraanalytics/clinical-text-worker) and paste its address into the page, an "improve the wording" button appears. It sends the draft to your own Cloudflare worker, which calls the Anthropic API with your key. The button stays switched off until you fill in the address and tick a box, and the page says plainly that the text is leaving. **The example is invented. This is a public page, so do not paste real patient data into it** — use your validated safety system for real cases.

## Checks

Date arithmetic is compared with Python's `datetime` across month ends, leap years and year boundaries, and impossible dates are refused rather than guessed. The Naranjo score is checked against the published weights re-entered separately, on 63 answer sets including all-yes and all-no. WHO-UMC is checked against a truth table of all 576 combinations of its inputs. The narrative is checked to carry every fact entered, to say plainly what is missing, and never to print `undefined` or `null`.

## Limits

The optional model step costs money on your own key, and a model can get things wrong in ways a template cannot. Treat anything it writes as a draft to check line by line against the fields.


A first draft only. Every narrative must be read, corrected and approved by a qualified safety reviewer. Causality scores are aids to discussion, not decisions. One suspect drug and one event per case; no MedDRA coding, no E2B(R3) file output, no lab tables, and English only.

## Change it

    python3 build.py                 # joins src/ into index.html
    node --test "tests/*.mjs"        # runs the checks
    python3 tests/make_reference.py  # rebuilds the reference numbers

GitHub Pages serves `index.html` from the main branch.
