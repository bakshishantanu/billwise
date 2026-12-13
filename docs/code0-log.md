# Code0 log

One entry per development activity done with Code0, written while the work happened (template in [`code0-tasks.md`](code0-tasks.md)). The Task 1 and Task 5 entries were added afterwards, from their commits, PRs and Code0 plan notes, because the log file was started at Task 2. The "What I checked myself" parts were filled in on 13 Dec from the records of the sessions.

## Task 1 — Edge-case tests for the rules engine
- **Date/time:** Sat 12 Dec 2026, early morning, finished about 02:00 IST.
- **Goal:** pin down engine cases the existing rule and status tests did not cover, without changing any file under `server/src/`. If a test fails, stop and report rather than fix the engine.
- **Code0 features used:** Code0's dependency view of `server/src/modules/billing/domain/` to check that the domain imports nothing outside itself; Plan mode (cases listed in the plan before any code, plan approved in the Code0 panel, run as one task with evidence); Git (Code0 created the `code0/billing-engine-edge-tests` branch on approval). Agent CLI: Claude Code.
- **Prompt:** the Task 1 prompt in [`code0-tasks.md`](code0-tasks.md#task-1-edge-case-tests-for-the-rules-engine), unchanged.
- **What Code0 produced:**
  - Dependency check: every import in `billing/domain/` points to another file in the same folder (`money.js`, `unitConversion.js`, `countShipments.js`, `lineStatus.js`, `explain.js`), so the domain rule of design §6.2 holds.
  - `server/test/unit/billing/engine.edge.test.js`: 31 tests, each with its expected values worked out by hand in a comment. Cases: a duplicate removed by `classifyShipmentLines` so shipped equals ordered; over-shipment on a partly and on a fully invoiced line; a conversion giving a fraction (held as `UNKNOWN_UOM`, not rounded); a part-specific conversion winning over a generic one, both ways; a substitute approved, then revoked; a no-partial customer whose only unshipped line is cancelled; invoiced greater than shipped (billable 0, never negative); every row of the status-precedence table.
  - No engine code changed. `npm test -w server` 191/191 passed; `npm run lint` clean. Commit `1dac256 test(billing): cover engine edge cases`, merged as PR #1.
  - While working out the unknown-unit cases, Code0 pointed out that a held quantity in another unit was priced at the order's unit price (15 EA held on a box line valued as 15 boxes). It reported this instead of changing the engine.
- **What I checked myself:**
  - The engine only receives counted shipment lines, so I asked Code0 whether the duplicate case goes through `classifyShipmentLines` first. It does: the test sends three supplier lines through it and passes only the counted ones to the engine.
  - I asked to see the commit message, with its list of cases, before letting it commit.
  - After the merge, lint and the server tests were run again on `main` in a separate Claude Code session: 191 passed, and the only file added was the test file.
  - I took Code0's point about unknown-unit prices to that session too. It confirmed the bug in the code, and found the same mistake on cancelled lines, which Code0 had missed.
- **What I changed or rejected, and why:**
  - The unknown-unit pricing point was a real engine bug, so it went to Claude Code as a separate fix: held quantity is now converted into the order's unit before it is priced, and has no money value when no conversion rule exists (`3aa0286 fix(billing): value held quantity in the order's unit`, PR #3, rule added to design §7.1).
  - Code0's automatic commit on the task was redone before pushing: it was not in conventional-commit form, carried an attribution trailer and swept in untracked files.
- **Outcome:** the engine passed every edge case as written. One pricing bug was found next to the tests and fixed separately with its own tests.

## Task 5 — Code review / explanation of the billing domain
- **Date/time:** Sat 12 Dec 2026, about 03:50–04:15 IST. Run after Task 1 and after the PR #3 fix, not before Task 1 as first planned, so the review saw the updated engine.
- **Goal:** explain `billing/domain/` to a reviewer, then review it against PRD §6 (R1–R7) and design §7.1: contradictions, untested branches, and money not held in integer paise. No files edited by Code0.
- **Code0 features used:** Chat in Auto mode with Code0's repository index (code search, file reads, call tracing) across `billing/domain/` and its tests. Agent CLI: Claude Code. No plan; read-only.
- **Prompt:** the Task 5 prompt in [`code0-tasks.md`](code0-tasks.md#task-5-code-review--explanation-of-the-billing-domain).
- **What Code0 produced:**
  - A walkthrough of `computeOrderBillability`, then four findings with file:line references:
    1. Hold quantities, and a cancelled line's `shipped`, added up quantities in different units (e.g. 3 EA + 2 PK shown as "5").
    2. An order whose lines were all cancelled showed the rep status "Billed".
    3. The rep status ignored `CANCELLED_BUT_SHIPPED`, against the wording of design §7.1.
    4. Design row 1 said "counted shipped", but the code also counted wrong-part and unknown-unit shipments.
  - Untested branches were found by reading the tests, because coverage reports don't work (`@vitest/coverage-v8` is not installed).
- **What I checked myself:**
  - I ran the review twice. The PR #3 fix was being written during the first run, so its line numbers and figures were of code that was still changing. The findings above are from the second run, on merged code.
  - I had each finding checked against the code in a separate Claude Code session before anything was changed. All four held up.
  - Code0 warned that a careless fix for #4 would stop flagging a cancelled line that only received a wrong part. I passed that on, and a test now covers it.
  - After the fixes: 204 server tests passed, and the demo figures in design §9 had not moved.
- **What I changed or rejected, and why:** all four findings were valid; none was wrong.
  - #1 valid → fixed in code: holds carry a unit, and quantities in different units become separate holds.
  - #2 valid → fixed in code: an order with no active lines now shows "Cancelled".
  - #3 valid → fixed in the design wording: leaving cancelled lines out of the rep status is on purpose, so the code was kept and design §7.1 and the glossary now say so.
  - #4 valid → fixed in the design wording: the code was right to flag a cancelled line when anything at all was shipped against it. Design row 1 now says so.
  - All four landed in `16b8a6d fix(billing): keep held quantities in one unit and show all-cancelled orders as cancelled` (PR #4), with tests in `engine.rules.test.js`, `engine.status.test.js`, `explain.test.js` and `engine.edge.test.js`.
- **Outcome:** four real problems found by the review were fixed and tested (two in code, two in the design text). No money was handled outside integer paise.

## Task 2 — Harden CSV import against malformed files
- **Date/time:** Sat 12 Dec 2026, about 12:00–12:40 IST.
- **Goal:** prove the import rules of design §7.2 hold for messy supplier files. Tests first; fix code only where a test fails, and only in `shipments/adapters/csv*` or `shipments/domain/rowSchema*`.
- **Code0 features used:** Chat in Auto mode with Code0's repository index (code search and repo tree) to trace the import path before any change; Plan mode (plan written, approved in the Code0 panel, run task by task with evidence); Git (Code0 created the `code0/malformed-csv` branch on approval). Agent CLI: Claude Code. *Feature Mapping:* no button with that name was found in this version; the trace was done in Chat instead.
- **Prompt:**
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
- **What Code0 produced:**
  - The traced path: `POST /api/imports` (`app.js`: rate limit, `shipments:import` permission) → `importRoutes` → `receiveCsvFiles` (multer: ≤ 10 files, ≤ 2 MB, `.csv`) → `importShipmentFile` (hash, queue) → background `runImport`: `parseShipmentCsv` (CSV syntax) → `validateShipmentFile` in `rowSchema.js` (file name, header, row length, cells; all business validation) → `findSupplier` → transaction: `classifyShipmentLines` (duplicates, unknown POs as warnings) → `mongoShipmentLines.insert` into `shipmentlines`.
  - 12 fixtures in `server/test/fixtures/malformed/`, `server/test/integration/imports.malformed.test.js` (15 tests, including byte checks that the CRLF and BOM fixtures really contain their fault), and a `.gitattributes` line so git keeps the fixtures' bytes.
  - First run: 445 passed, 2 failed. One was the qty-ceiling test (expected, see below). The other was the CRLF byte check: Code0's file tool had written the fixture with LF endings, so the CRLF import test was passing without testing anything. The byte check caught it.
  - Fix (one bug): *a qty above 1,000,000 passed the row rules, because qty was only checked to be a positive whole number.* Change in `rowSchema.js` only: a 1,000,000 ceiling with the message "qty is more than 1,000,000; please check it." Design §7.2 updated.
  - Final: `npm test -w server` 447/447 passed; `npm run lint` clean. Commit `test(shipments): cover malformed supplier CSVs; cap qty at 1,000,000`.
- **What I checked myself:**
  - I chose the three quantities that test the ceiling: 1,000,000 is accepted, 1,000,001 and 99999999999 are rejected with their row numbers. The test failed before the fix (446 passed, 1 failed) and passed after it (447 passed).
  - After I converted `crlf.csv`, its byte check went from failing to passing, so the CRLF test now tests a real CRLF file.
  - The PR was merged only after both GitHub jobs (lint and tests, browser tests) had passed.
- **What I changed or rejected, and why:**
  - Code0 asked whether qty `99999999999` should be accepted (the design only said "positive integer") or rejected. I chose to reject: a ceiling of 1,000,000, with 1,000,000 itself accepted and 1,000,001 rejected, and the design doc updated to match.
  - I converted `crlf.csv` to real CRLF endings by hand (one PowerShell command), because Code0's file tool could not write them.
  - Code0's automatic commit on the task was redone before pushing: it was not in conventional-commit form and included files that didn't belong in it (`e2e/screenshots/`, and the plan note in `.code0/tasks/`, which was committed later on its own).
  - Accepted Code0's assumption that a header-only file is valid ("nothing shipped"), as the spec is silent.
- **Outcome:** every malformed case on the list was already handled as the design says except very large quantities, which are now rejected. The import has a regression test per case.

## Task 3 — Build F10, the purchasing exceptions queue (API + page)
- **Date/time:** Sun 13 Dec 2026. First build in the early morning (its commits are from about 03:20–03:35 IST); review fixes later the same day.
- **Goal:** build the exceptions module end to end. `GET /api/exceptions` works out six queues on every read, and `POST /api/exceptions/:kind/:refId/handle` marks an item handled with a note, for good. On the client, `/exceptions` has one tab per queue plus Handled. Billing figures are read only through billing's application functions.
- **Code0 features used:** Plan mode (plan written, approved in the Code0 panel, run with "Run all", task by task with evidence); Code0's repository index (code search, find references, definitions) to read the billing and shipments modules before planning and to check who reads `listOrderFigures` before changing it; Git (work on the `code0/exceptions-module` branch). Agent CLI: Claude Code. Code Graph, after the merge, to check what the new module depends on.
- **Prompt:** the Task 3 prompt in [`code0-tasks.md`](code0-tasks.md#task-3-build-f10-the-purchasing-exceptions-queue-api--page), unchanged.
- **What Code0 produced:**
  - Server: a new `exceptions` module (domain / application / adapters). `listOrderFigures` (billing) and `findUnmatchedShipmentLines` (shipments) are the only ways in, wired in `app.js`. Acknowledgements are stored with a unique index on kind + refId; each one writes an audit event in the same transaction. Routes are behind `requirePermission('exceptions:manage')`.
  - Client: the `/exceptions` page with counts on each tab, the "Mark handled" window with a required note, loading, empty and error states, and "Record approval" links to the substitution form.
  - Tests: unit tests for the queues, supertest integration tests against the seed (SO-5004 line 2 cancelled but shipped, SO-5011 an unapproved substitute, the 12-04 outage row a duplicate, 404 / 409 / 422, two equal requests at once, permissions), client tests, and Playwright specs for the counts and for marking an item handled.
- **What I checked myself:**
  - Before approving the plan I brought my copy of `main` up to date (it was 48 commits behind), so that the work started from the merged substitute approvals.
  - I held back the pull request until the branch had been through a strict review in a separate Claude Code session. That review found the 12 problems below. I sent them back to Code0, and had the branch reviewed again after the fixes: all 12 were fixed.
  - That second review also ran everything again: lint, 674 server tests, 176 client tests and 48 browser tests, all passing. The same run was repeated on `main` after the merge.
  - After the merge I opened Code0's Code Graph and checked the module's imports. `exceptions/domain` depends on nothing. `exceptions/application` depends only on its domain and `server/src/shared`; `exceptions/adapters` only on its domain and the shared `http` and `db` folders. Only `server/src` (`app.js`) depends on them, and it is what connects them to billing and shipments. The counts in the graph match the `import` lines in the code. The graph doesn't show types named in JSDoc comments, and the module does name some billing and shipments types there.

    ![Code0's Code Graph of the repository: server folders on the left, web client folders on the right](images/code0-graph.png)
- **What I changed or rejected, and why:**
  - Code0's automatic commits were redone before pushing: they were not in conventional-commit form, carried an attribution trailer, and swept an unrelated edit to this log into a feature commit.
  - A review of the first build found 12 problems, all fixed test-first on the same branch. The main one: outstanding PO lines used the SO line's figures, so PO-7013:1 (all 4 UPS units arrived, as another part) showed as outstanding. Each PO line now uses its own ordered and arrived quantities, converted to its unit, and says which rows it could not convert. The seed shows 5 outstanding PO lines, not 6. Others: the shipped parts of an unapproved substitute now come from the engine's hold; gone items on the Handled tab are still named; types per kind; smaller functions; one shared status message; labelled "Mark handled" buttons; the seven tabs kept on one row.
- **Outcome:** the exceptions page is built, with the queue figures derived on every read and a handled list that is never deleted.
