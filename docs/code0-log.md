# Code0 log

One entry per development activity done with Code0, written while the work happened (template in [`code0-tasks.md`](code0-tasks.md)).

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
- **What I checked myself:** *(fill in: which 3 fixtures I opened and what I saw; the qty test failing with the fix stashed and passing with it; reading the `src/` diff)*
- **What I changed or rejected, and why:**
  - Code0 asked whether qty `99999999999` should be accepted (the design only said "positive integer") or rejected. I chose to reject: a ceiling of 1,000,000, with 1,000,000 itself accepted and 1,000,001 rejected, and the design doc updated to match.
  - I converted `crlf.csv` to real CRLF endings by hand (one PowerShell command), because Code0's file tool could not write them.
  - Code0's automatic commit on the task was redone before pushing: it was not in conventional-commit form and included unrelated files (`e2e/screenshots/`, `.code0/tasks/`).
  - Accepted Code0's assumption that a header-only file is valid ("nothing shipped"), as the spec is silent.
- **Outcome:** every malformed case on the list was already handled as the design says except very large quantities, which are now rejected. The import has a regression test per case.
