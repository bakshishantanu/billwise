# Code0 tasks: allotment and prompts

The project documents **3–5 development activities** with Code0 (PRD §1.3). This plan has **5**, so one can slip and we still have 4. Each task:

- is **off the critical path**: nothing Claude Code builds waits on it;
- touches **its own files** (listed), so it never collides with core work;
- has a **check you do yourself** before it counts;
- gets a log entry in `docs/code0-log.md`, written **during** the task (template at the end).

**What Code0 is** (from its marketplace page, v2.3.0): a VS Code workspace from Frigga Labs that runs an agent CLI you pick (Claude Code, Codex, Copilot CLI or Cursor). On top of that it adds a **Code Graph** (modules and dependencies), **Feature Mapping** (trace a feature through the code), context-aware **Chat**, a **Git** view, and **plans/tasks** with Auto Mode. It needs a Frigga account, an organisation, and a connected, **indexed** repository. Each task below uses at least one Code0 feature of its own, not just the underlying agent, so the README can say exactly what Code0 contributed.

---

## Task 0 (setup, tonight, not counted): make Code0 usable

**When:** Fri 11 Dec, before core work starts. **Time:** 30–45 min.

1. Install the extension (`frigga.code0`). Sign in, create the organisation.
2. Create the public GitHub repo (empty or with the scaffold), connect it in Code0, and wait for indexing to finish.
3. Pick the agent CLI (see round-2 Q1) and check it's on PATH and signed in.
4. Smoke test: open Chat and ask "Summarise this repository's structure." It must answer from the index.
5. Save a screenshot of the connected repo + Code Graph for the README.

If any step fails, tell Claude Code straight away. This is the one Code0 risk that can block all five tasks.

---

## Task 1: Edge-case tests for the rules engine

**When:** Sat 12 Dec morning (engine exists from Fri night). **Time:** ~1.5 h.
**Files:** `server/test/unit/billing/engine.edge.test.js` (new file only). No changes to `server/src/`.
**Code0 features:** Code Graph to show the billing domain's dependencies (it must import nothing outside itself), plus Plan mode.

**Prompt:**
```
Context: Billwise reconciles supplier shipments against sales orders. The pure rules
engine is server/src/modules/billing/domain/ (entry: computeOrderBillability). The rules
are R1–R7 in docs/PRD.md §6, the status precedence and reason codes are in
docs/specs/billwise-design.md §7.1, and the existing tests are in server/test/unit/billing/.

Task: Use the Code Graph to confirm billing/domain imports nothing outside itself and
report what you find. Then write NEW Vitest tests in
server/test/unit/billing/engine.edge.test.js for edge cases the existing tests do not
cover. At minimum:
- shipped exactly = ordered after a duplicate is excluded
- over-shipment on a line that is already partly invoiced
- a unit conversion giving a non-integer result (must be UNKNOWN_UOM)
- a part-specific conversion winning over a generic one
- a substitute approved and then revoked
- a no-partial customer whose only unshipped line is cancelled (order is complete)
- invoiced > shipped (bad historic data): billable must be 0, never negative
- every row of the status-precedence table
Plan first and list the cases before writing code. Do not change any file under src/.
For each test, write the expected value as a hand calculation in a comment.
If a test fails, stop and report it. Do not "fix" the engine.
```

**Your check:** recompute 3 of the expected values by hand. Run `npm test -w server`. Every failing test is either a real engine bug (send it to Claude Code; it can become Task 4) or a wrong expectation (fix the test and say so in the log).

---

## Task 2: Harden CSV import against malformed files

**When:** Sat 12 Dec afternoon (import pipeline exists from the morning). **Time:** ~1.5 h.
**Files:** `server/test/fixtures/malformed/*.csv` (new), `server/test/integration/imports.malformed.test.js` (new), and fixes limited to `server/src/modules/shipments/adapters/csv*` and `server/src/modules/shipments/domain/rowSchema*`.
**Code0 features:** Feature Mapping. Trace "upload a CSV" from the route to the database before changing anything.

**Prompt:**
```
Context: Billwise imports supplier shipment CSVs. Use Feature Mapping to trace the import
feature from POST /api/imports to the shipmentlines collection, and summarise the path
(files, functions, where validation happens) before changing anything.
Rules (docs/specs/billwise-design.md §7.2): the header is checked exactly (order-insensitive,
trimmed); any row error rejects the WHOLE file and the report lists every bad row number;
data warnings (unknown PO, unknown unit, part mismatch, over-shipment, duplicate) do NOT
reject the file.

Task: Create malformed fixtures in server/test/fixtures/malformed/ and an integration test
server/test/integration/imports.malformed.test.js covering: UTF-8 BOM; CRLF line endings;
blank lines including a trailing one; an extra column; a missing column; a header in a
different order; qty "1e3", "-4", "0", "12.5", "99999999999"; an invalid date "2026-13-01";
a file with only a header; a quoted field containing a comma and a newline; a file name
that doesn't match its rows' supplier/date.
Write the tests first and run them. Only where a test fails, fix the code, and only in
shipments/adapters/csv* or shipments/domain/rowSchema*. Do not touch billing or invoices.
For each fix, state the bug in one sentence.
```

**Your check:** open 3 fixtures and confirm they are malformed the way the test says. See each fixed test fail first (`git stash` the fix and re-run). Read every line of the diff under `src/`.

---

## Task 3: Build F10, the purchasing exceptions queue (API + page)

**When:** Sun 13 Dec morning. **Time:** ~3 h.
**Files:** `server/src/modules/exceptions/**` (new module), `client/src/features/exceptions/**`, one route line in `app.js` and one nav entry, `server/test/integration/exceptions.test.js`, `e2e/exceptions.spec.js`.
**Code0 features:** Plan mode with Auto Mode. Approve the plan, then let it run. Code Graph afterwards to check the new module only depends on billing/shipments through their application functions.

**Prompt:**
```
Context: Read docs/specs/billwise-design.md §6.2 (dependency rule), §7.6 (Exceptions) and
§8 (/exceptions route), and docs/PRD.md Flow D. Look at server/src/modules/billing/ as the
reference module shape (domain / application / adapters).

Task: Build the exceptions module end to end.
Server: GET /api/exceptions returns queues derived on each request (nothing pre-stored):
cancelled-but-shipped, unapproved substitutions, unmatched shipments, over-shipments,
duplicates detected, outstanding PO lines by supplier. Each item has a stable refId.
POST /api/exceptions/:kind/:refId/handle {note} stores an exceptionack (unique kind+refId),
and handled items are returned in a separate "handled" list, never deleted.
Permissions: owner, billing, purchasing (use requirePermission). Read billing results only
through billing's application functions (an injected port), never another module's
Mongoose models. Use the shared error format.
Client: /exceptions page with one Mantine tab per queue plus a Handled tab; a "Mark
handled" modal with a required note; loading, empty and error states; on the unapproved
substitutions tab, a "Record approval" button linking to the substitution form.
Tests: supertest integration tests (each queue against the seed: SO-5004 line 2 is
cancelled-but-shipped, SO-5011 is an unapproved substitute, the 12-04 outage row is a
duplicate) and one Playwright spec asserting the queue counts.
Plan first. Show me the plan before writing code.
```

**Your check:** run the API tests. Then in the app, as Farhan, mark one item handled and check it moves to Handled. Confirm a sales rep gets 403. Read the use-case file line by line, because this is the Code0 feature you'll be asked about.

---

## Task 4: Debug a real failure

**When:** whenever the first real bug shows up (Sat–Sun). Fallback below if none by **Sun 10:00**. **Time:** ~45 min.
**Files:** wherever the bug lives, plus one regression test.
**Code0 features:** Chat with repository context, plus the Git view (blame/diff) to find when the bug came in.

**Prompt (fill in the brackets):**
```
A test is failing: [test name and file]. Output: [paste the failure].
Expected: [what should happen and why, citing the rule, e.g. design §7.3 step 5].
Use the Git view (blame/history) to find which change introduced it. Explain the root
cause in 2–3 sentences before proposing any fix. Then write a regression test that fails
for that exact reason, show it failing, apply the smallest fix, and show it passing.
Do not change unrelated code.
```

**Fallback if no bug comes up (Feature Mapping trace):**
```
Use Feature Mapping to trace Flow A (upload a supplier file → dashboard refresh → create
invoice) through the code. For each step, list the file and function and the rule it
enforces (design §7). Flag anything that looks inconsistent with the design.
```
Then check each step of the trace against the code yourself and fix or report every flag that holds up.

**Your check:** the regression test fails without the fix and passes with it (`git stash`), and you can explain the root cause without notes.

---

## Task 5: Code review / explanation of the billing domain

**When:** at the first review checkpoint, Sat 12 Dec morning, before Task 1. **Time:** ~45 min.
**Files:** none changed by Code0. Fixes for real findings go to Claude Code (or you), each with a test.
**Code0 features:** Code Graph + Chat.

**Prompt:**
```
Explain server/src/modules/billing/domain/ to a reviewer: walk through
computeOrderBillability step by step for SO-5001 and SO-5005 using the seed data in
data/seed/ and the figures in docs/specs/billwise-design.md §9. Then review it: list
anything that contradicts PRD §6 (R1–R7) or design §7.1, any untested branch, and any
place money is not handled in integer paise. For every finding, cite file:line.
Do not edit files.
```

**Your check:** verify each claim against the code. Mark each finding *valid → fixed (link to test)*, *valid → won't fix (reason)* or *wrong (why)*. A wrong finding you caught is good evidence for the "independently verified" part of the README.

---

## Schedule summary

| Slot | Code0 task | Core work (Claude Code) meanwhile |
|---|---|---|
| Fri night | 0 Setup | scaffold, seed data, engine (TDD) |
| Sat morning | 5 Review billing domain → 1 Engine edge tests | import pipeline, auth, orders APIs |
| Sat afternoon | 2 Harden CSV import | invoices, spreadsheet check, golden test |
| Sat–Sun | 4 Debug (as it happens) | frontend |
| Sun morning | 3 F10 exceptions | F11 → F12, Playwright flows |
| Sun noon | write the README Code0 section from the log | README, diagrams |

## Log entry template (`docs/code0-log.md`)

```
## Task N — <title>
- Date/time:
- Goal:
- Code0 features used: (Code Graph / Feature Mapping / Chat / Plan / Git) + agent CLI:
- Prompt: (paste)
- What Code0 produced: (files, tests, findings; link the commit)
- What I checked myself: (hand calculations, failing-then-passing, lines read)
- What I changed or rejected, and why:
- Outcome:
```
