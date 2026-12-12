# Billwise — Design

**Date:** 2026-12-11 · **Status:** approved (revised after grilling, rev 2) · **Source spec:** [`../PRD.md`](../PRD.md) (the PRD). **Vocabulary:** [`../GLOSSARY.md`](../GLOSSARY.md). **Decision records:** [`../adr/`](../adr/). **Code0 tasks:** [`../code0-tasks.md`](../code0-tasks.md). This document settles the PRD's open questions (§14) and fixes the decisions a builder needs. Where it is silent, the PRD applies. Rev 2 changes are listed in §14.

---

## 1. Intent

Billwise is a MERN application (public GitHub repo, AI-assisted development with Code0 documented). It reconciles supplier shipment CSVs against sales orders, purchase orders and past invoices for the fictional reseller Meridian Lab Supply. It tells billing exactly what can be invoiced now and gives every other quantity a reason code, a plain-language explanation and an owner. It also lets billing create invoices safely, gives sales reps a view of their own orders, and shows where the old spreadsheet is wrong.

**Why it exists:** to show a domain-heavy problem solved with a clean, explainable MERN implementation, real tests, and honestly documented AI-tool usage. "Prefer a smaller system we fully understand over a larger one we can't explain."

**What success looks like:** a reviewer clones the repo, runs one command, signs in as Neha, uploads a demo file, watches a held order become billable, creates an invoice, and opens the spreadsheet check. That check shows the legacy sheet over-bills ₹2,18,800 and misses ₹3,34,000. The reviewer can read the rules engine and its tests in ten minutes.

## 2. Goals, non-goals, anti-goals

**Goals:** PRD F1–F13. Musts F1–F9 first, then Shoulds: F11 substitutions → F12 customer policy (Claude Code), in parallel with F10 exceptions queue (author via Code0, Task 3) → F13 audit log last. F13 is the first to drop. **Hard checkpoint Sun 13 Dec 10:00:** if F1–F9 and their e2e flows are not working, stop every Should not already in progress and move to the README.

**Non-goals (deliberately out, named in the README's limitations):**
- F14 bulk invoicing, F15 CSV export, F16 owner override.
- Redis, BullMQ, NGINX, multiple API instances, dashboard caching (the data is small; computing on each request is cheap and always correct).
- Refresh tokens.
- Any create/edit UI for sales orders, purchase orders, customers, suppliers or users. That data comes from the seed. Only the customer *billing policy* is editable.
- Everything in PRD §9 "Out of scope" (PDF, email, GST, payments, credit notes, mobile, multi-tenancy).

**Anti-goals (failures even if it "works"):**
- Any path by which an invoice includes a duplicate, cancelled, unapproved-substitute, over-shipped or policy-violating quantity.
- Any number shown in the UI that the rules engine did not compute (no client-side billing maths).
- Code the author can't explain line by line.
- A README Code0 section written from memory or claiming Code0 did work it didn't.

## 3. Constraints

- **Deadline:** Sun 13 Dec 2026, 20:10 IST. Target submission is **18:00**, leaving a 2-hour buffer.
- **Stack:** MongoDB, Express, React, Node. **JavaScript (ES modules)**, not TypeScript (ADR-0002). Shapes are checked with zod at the edges, JSDoc typedefs in the domain, and tests in the core.
- **Code0** ("CodeZero AI IDE", Frigga Labs, v2.3.0) is a VS Code workspace that runs an agent CLI of the user's choice (here: **Claude Code**) and adds repository indexing, Code Graph, Feature Mapping, context-aware Chat, a Git view and plans (Auto Mode). It needs a Frigga account, an organisation and a **connected, indexed repository**, so setup happens on day one (§12, Task 0). Five tasks are run by the author *in Code0*, logged as they go (§12, ADR-0008).
- **Workflow rules (author's):** tests first (TDD) for backend and domain code; frontend checked with Playwright flows that assert on page content and save screenshots (ADR-0009); a commit summary and description at the end of each feature. Git: Claude Code works on short feature branches merged to `main` in sequence; **each Code0 task runs in its own worktree on a `code0/task-N` branch**; the frontend stream (§11) runs in its own worktree.
- **Review time is scheduled:** a 30–45 min author review checkpoint after each core module (engine, import, invoices, spreadsheet check). No code is merged that the author hasn't read.
- **Sleep is scheduled:** ≥ 6 h Fri night and ≥ 6 h Sat night; Claude Code works only while the author is awake to review.

## 4. Approaches considered

| Option | Trade-off | Verdict |
|---|---|---|
| **Modular monolith, hexagonal inside each module** | Same folder shape in every module. Use cases receive their repositories as parameters. In-memory fakes exist **only for billing and shipments** (the logic-heavy modules); thin modules are tested through the API. Each business area is one folder to read and explain. (ADR-0001) | **Chosen** |
| Plain layered (routes → controllers → services → models) + separate rules folder | Fastest and most familiar. Services call Mongoose directly, so most tests need a DB, and logic drifts into controllers. Weaker on code quality and testability. | Rejected |
| Whole-app hexagonal, no modules | Clear core, but seven business areas mixed in three folders. Harder to explain per area and to work per feature/worktree. | Rejected |
| Microservices / SOA | Breaks the single invoice transaction; brings back the infrastructure we cut. | Dropped early |
| Event-driven | Needs a broker; the Mongo import job covers background work. | Dropped early |
| CQRS (full split) | Ceremony without payoff at this data size. | Dropped early |
| Microkernel | A plugin core is overkill. All suppliers share one CSV schema; per-supplier differences are a small config entry (§7.2). | Dropped early |
| Onion / Clean | Hexagonal with more rings; in JS the extra layers mostly add files. | Dropped early |

## 5. Decisions (settled)

| # | Topic (PRD §14) | Decision |
|---|---|---|
| 1 | Scope | Option B: F1–F13; no Redis, BullMQ, NGINX, multi-instance or caching. |
| 2 | Mongo transactions | Docker Compose runs a **single-node replica set** (`rs0`). Tests and the e2e web server use **`mongodb-memory-server` in replica-set mode** (no Docker needed). (ADR-0004) |
| 3 | Auth | Real login: bcrypt-hashed seeded passwords; one **JWT access token, 8 h expiry, no refresh**, sent as `Authorization: Bearer`, kept in `sessionStorage`. Trade-off (XSS exposure vs cookie CSRF handling) documented. (ADR-0005) |
| 4 | Language | JavaScript, ES modules, **Node 24 LTS** (Node 20 is end-of-life since April 2026). |
| 5 | Background jobs | Mongo-backed import job + **one in-process serial queue** (§7.3, ADR-0003). |
| 6 | UI kit | **Mantine**, current major at install time (core, dropzone, notifications, form). |
| 7 | Dataset | Fixed in §9 with exact numbers. |
| 8 | Demo | Screenshots of each flow (saved by the Playwright flows) + one short GIF of Flow A. Hosted demo link (Atlas M0 + Render/Fly) only as a stretch in the 18:00 buffer, after the repo is pushed. |
| 9 | Architecture | Modular monolith, hexagonal per module, fakes only where there is logic (§6, ADR-0001). |
| 10 | CI | GitHub Actions on push: unit + integration + golden tests on Node 24; Playwright Chromium too only if the job stays under 5 min. Badge in README. |
| 11 | Repo docs | The PRD lives in the repo at `docs/PRD.md`; specs at `docs/specs/`; glossary `docs/GLOSSARY.md`; ADRs `docs/adr/`. |

Further choices (can be changed): Vitest for server and client tests (one runner, native ESM); supertest for API tests; Playwright for e2e flows; TanStack Query; React Router; `csv-parse` for CSV; `multer` (memory storage) for uploads; `helmet`, a CORS allow-list and `express-rate-limit` (memory store) on login and upload; pino for logging; npm workspaces.

## 6. Architecture

### 6.1 Repository layout
```
billwise/                      (repo root)
  package.json                 npm workspaces: server, client, e2e
  docker-compose.yml           mongo (rs0, healthcheck runs rs.initiate() if needed) + app (runs `seed --if-empty`, then starts)
  .github/workflows/ci.yml     unit + integration + golden on Node 24
  Dockerfile                   builds client, runs server which also serves client/dist
  data/seed/                   CSV + JSON seed files (§9)
  data/demo/                   files kept out of the seed for live upload
  server/
    src/
      app.js                   builds the Express app (composition root wires adapters → use cases)
      server.js                starts http + DB, recovers stuck import jobs
      shared/                  config (zod-validated env), errors, http (error handler, auth & permission middleware, validate()), db (connection, withTransaction), clock, logger
      modules/
        auth/        domain (roles→permissions) · application (login) · adapters (http, mongo UserRepo)
        catalog/     customers, suppliers, unit conversions, billing policy (F12)
        orders/      sales orders, purchase orders (read-only) · rep scoping
        shipments/   domain (dedupe key, row validation, part normalisation) · application (ImportShipmentFile, GetImportJob, ListFiles) · adapters (http upload, csv parser, mongo repos)
        billing/     domain (rules engine, Money, Quantity, explanations) · application (ComputeOrderBillability, Dashboard, PreviewInvoice, CreateInvoice, CompareLegacySheet) · adapters (http, mongo InvoiceRepo, counter)
        substitutions/ record/revoke approvals (F11)
        exceptions/  derived queues + "handled" acknowledgements (F10)
        audit/       AuditLog port + mongo adapter; GET log (F13)
    seed/seed.js               loads data/seed; historic shipment files go through ImportShipmentFile (proves the pipeline). Flags: `--if-empty` (Docker start), `npm run seed:reset` (fresh demo)
    test/                      unit (domain), integration (API + memory replset), golden; fakes/ only for billing and shipments ports
  client/src/
    app/ (router, query client, auth context, layout with role-based nav)
    features/ auth, dashboard, orders, invoices, imports, exceptions, customers, spreadsheet-check, audit, my-orders
    shared/ (api client, money/qty formatters, StatusBadge, ReasonChip)
  e2e/                         Playwright flows A–F: DOM/number assertions + saved screenshots; webServer boots API on memory replset + seed (no Docker)
  docs/                        PRD.md, GLOSSARY.md, adr/, specs/, plans/, code0-tasks.md, code0-log.md, architecture + ER diagrams (Mermaid)
```

### 6.2 Dependency rule
`domain` imports nothing outside itself (no Mongoose, Express or Date.now). `application` imports its own domain and **ports**, which are plain objects passed in. Ports are documented with JSDoc typedefs. In-memory fakes under `test/fakes` exist only for the **billing** and **shipments** ports; thin modules (auth, catalog, orders, substitutions, exceptions, audit) are tested through the API on the memory replica set. `adapters` import Express or Mongoose and call use cases. Modules talk to each other only through application functions. For example, billing reads orders through an `OrderReader` port wired in `app.js`, never another module's Mongoose models. The time comes from an injected `clock`.

### 6.3 Data model (Mongoose)
Lines are embedded where they are owned by one parent (SO, PO, Invoice). Shipment lines get their own collection because of their volume and their indexes.

| Collection | Key indexes |
|---|---|
| users | `email` unique |
| customers | `code` unique — fields: name, billingContact `{name,email}` or null, billingNotes, policy `{allowPartialInvoices, paymentTermsDays}` |
| suppliers | `code` unique — fields: name, partPrefix (`VG-` or ``), notes |
| salesorders | `soNumber` unique; `repId`; `customerCode` |
| purchaseorders | `poNumber` unique; `lines.soNumber` |
| unitconversions | unique `(part, fromUnit, toUnit)`; `part: null` = generic rule |
| substitutionapprovals | `(soNumber, soLine, substitutePart)` unique while `active`: revoked ones stay, and a part can be approved again |
| shipmentfiles | `contentHash` unique — status `queued/processing/completed/failed`, report |
| shipmentlines | `dedupeKey` (non-unique); `(poNumber, poLine)`; `fileId`; fields include `duplicateOf`, `matchStatus` (`matched/unmatched`), `rowNumber` |
| invoices | `invoiceNumber` unique; `idempotencyKey` unique; `soNumber` — stored whole: customer `{code,name}`, lines with part, description and unit, `createdBy`, `createdAt` (both null for invoices sent before Billwise) |
| counters | `_id: 'invoice'`, `seq` |
| legacysheetrows | `soNumber` unique — the sheet's `asOf` date (2026-12-10) is stored once in a `legacysheet` meta document (or config) |
| exceptionacks | unique `(kind, refId)` — note, handledBy, handledAt |
| auditevents | `(at desc)`, `entity` |

Money is stored as **integer paise** everywhere. Decimal strings such as `"9450.5"` are parsed to paise by string splitting, never by `parseFloat × 100`. Quantities are integers.

## 7. Core behaviour

### 7.1 Rules engine (`billing/domain`)
`computeOrderBillability({ order, customer, poLines, shipmentLines, invoiceLines, approvals, conversions })` is a pure function. It returns a per-line result plus order totals. Only counted shipment lines are passed in: matched and not duplicates.

Per SO line:
1. **Collect** shipment lines whose `(poNumber, poLine)` points to a PO line for this SO line (R1).
2. **Part check (R4)** for each shipment line:
   - The shipped part matches if it equals the PO line's `part` or `supplierPart`, or equals `part` after removing the supplier's `partPrefix`.
   - Otherwise, an **active** approval for this SO line whose `substitutePart` equals the shipped part (after removing the prefix) marks it `SUBSTITUTION_APPROVED` and adds the note "ordered X, shipped approved substitute Y".
   - Otherwise its quantity is held as `SUBSTITUTION_UNAPPROVED`.
3. **Units (R5):** if the shipment unit equals the SO line unit, use it as is. Otherwise use a part-specific conversion first, then a generic one, and flag `UOM_CONVERTED`. If there's no rule, or the result isn't a whole number, hold the quantity as `UNKNOWN_UOM`.
4. `shipped` = sum of the counted, converted quantities, always in the SO unit. `invoiced` = sum of invoice lines for this SO line.
5. **Cancelled (R3):** everything shipped against a cancelled line is held as `CANCELLED_BUT_SHIPPED`, whatever its part or unit: the right part, a wrong part, or a unit with no rule. If anything was shipped against it, the status is `CANCELLED_BUT_SHIPPED`; otherwise `CANCELLED` (an added information status, missing from the PRD's list). Billable is 0, and `shipped` still counts only the right part in the SO unit (step 4).
6. `billable = max(0, min(shipped, ordered) − invoiced)` (R2, R7). If `shipped > ordered`, flag `OVER_SHIPPED` with the excess.
7. **Line status** — exactly one per line, first match wins:

   | # | Condition | Line status |
   |---|---|---|
   | 1 | line cancelled and anything shipped against it (step 5) | `CANCELLED_BUT_SHIPPED` |
   | 2 | line cancelled | `CANCELLED` |
   | 3 | invoiced ≥ ordered | `INVOICED` |
   | 4 | order-level policy hold applies (below) and this line has held qty | `HELD_CUSTOMER_POLICY` |
   | 5 | billable = 0 and the line has hold qty (`SUBSTITUTION_UNAPPROVED`, `UNKNOWN_UOM`) | the first of these two codes the line holds, in this order (their quantities can be in different units, so they are not compared) |
   | 6 | shipped = 0 | `NOT_SHIPPED` |
   | 7 | shipped < ordered | `PARTIALLY_SHIPPED` |
   | 8 | otherwise | `BILLABLE` |

   Each row has its own table test. Holds and flags on a line are listed as chips regardless of its status.

**Vocabulary (see `docs/GLOSSARY.md`):**
- **Line status:** one per line, from the table above.
- **Hold:** `{ code, qty, unit, amountPaise, owner, explanation }` for quantity that is not billable: `HELD_CUSTOMER_POLICY`, `SUBSTITUTION_UNAPPROVED`, `UNKNOWN_UOM`, `CANCELLED_BUT_SHIPPED`. A `SUBSTITUTION_UNAPPROVED` hold also has `shippedParts`, as on the supplier's papers.
- **Flag:** information with no held quantity: `UOM_CONVERTED`, `SUBSTITUTION_APPROVED`, `OVER_SHIPPED` (with the excess), `DUPLICATE_SHIPMENT_IGNORED`.
- **Warning:** order level: `MISSING_BILLING_CONTACT`.
- `UNMATCHED_SHIPMENT` belongs to a shipment line, not an SO line: it appears only in the import report and the exceptions queue.

Order level:
- **Policy (R6):** if `!allowPartialInvoices`, the order is *complete* only when every active line has `shipped (counted) ≥ ordered`. If it isn't complete, each line's billable quantity moves to held under `HELD_CUSTOMER_POLICY`.
- **Warning:** `MISSING_BILLING_CONTACT` if the customer has no billing contact. It doesn't block billing.
- **Totals:** billable amount, invoiced amount, outstanding amount, held amount by reason code. Amounts use the **SO unit price**.
- **Valuing held quantity:** a hold is valued only in the SO line's unit. Quantity in another unit is first put in the SO unit through its conversion rule, even when the result is a fraction (15 EA on a line in BX of 10 EA = 1.5 BX × price, rounded to the nearest paisa). When no rule links the two units, the hold's `amountPaise` is `null` (value unknown). Such holds are left out of the held amounts, counted in `totals.unvaluedHolds`, and rank as 0 when choosing the rep-facing *On hold* reason. This applies to `UNKNOWN_UOM`, `SUBSTITUTION_UNAPPROVED` and `CANCELLED_BUT_SHIPPED` alike.
- **Units of held quantity:** a hold's `qty` is in its `unit`: the SO unit when the quantity converts, otherwise the unit it was shipped in. Quantities in different units are never added up: each unit gets its own hold, so a cancelled EA line that received 3 EA and 2 PK has two `CANCELLED_BUT_SHIPPED` holds (3 EA, 2 PK), never "5".
- **Rep-facing status:** one of *Waiting on supplier / Partly shipped / Ready to bill / Billed / On hold (reason) / Cancelled*. A line whose status is `HELD_CUSTOMER_POLICY`, `SUBSTITUTION_UNAPPROVED` or `UNKNOWN_UOM` (e.g. SO-5011, wrong part shipped) shows *On hold (wrong part shipped)*, never *Waiting on supplier*. Cancelled lines are left out of the rep-facing status: *On hold* means money waiting to be billed, and cancelled goods are never billed. Their return is purchasing's job, shown in the exceptions queue and on the line's chips. An order with no active lines (every line cancelled) is *Cancelled*, not *Billed*.

**Explanations:** each hold gets `{ code, qty, unit, amountPaise, owner, explanation }`; each flag gets `{ code, qty?, explanation }`. A pure `explain()` module builds the sentence from templates. For example: *"Deccan Institute of Science does not accept partial invoices. Line 2 (6 × USB-C dock) has not shipped yet, so the 40 × Chromebook 14″ already shipped are held. ₹11,77,200.00 will become billable as one invoice once the docks ship."*

### 7.2 Supplier files
- All suppliers share one CSV header (PRD §11.4), checked exactly (order-insensitive, trimmed).
- The file name must be `<supplierCode>_<YYYY-MM-DD>.csv`, in lowercase, e.g. `aravali_2026-12-11.csv`. Its supplier and date must match every row's `supplier` and `file_date`.
- Per-supplier differences live in the supplier record (`partPrefix`), not in separate parsers.
- **Row validation (zod):** required fields; `qty` a positive integer, at most 1,000,000 (a larger one is a row error: "qty is more than 1,000,000; please check it."); dates valid ISO; `uom` non-empty. Any row error **rejects the whole file**: nothing is imported, and the report lists every bad row number with its message.
- **Data warnings** don't reject the file. The rows are stored, flagged and counted in the report: unknown PO or PO line (`UNMATCHED_SHIPMENT`), unknown unit, part mismatch, over-shipment, duplicate.

### 7.3 Import job (F3)
1. `POST /api/imports` (multipart, field `files`, ≤ 10 files, ≤ 2 MB each, `.csv` only).
2. For each file: compute the SHA-256 hash. If a ShipmentFile with that hash exists, the response for that file is `{ status: 'already_imported', fileId }` and nothing else happens.
3. Otherwise create a ShipmentFile with status `queued`. The endpoint returns **202** with the job ids.
4. The job is appended to **one in-process serial queue** (a promise chain): jobs run **one at a time, in upload order**, across all requests (ADR-0003). Serial order is required for correctness: dedupe reads earlier counted lines, and two concurrent import transactions would each miss the other's rows, counting an outage resend twice. When its turn comes the status goes to `processing`; the file is parsed and validated. Rows are written in **one transaction**: insert the lines, then set the status to `completed` with the report. Consequence: exactly one API instance may run (README limitation).
5. Dedupe runs inside the transaction. `dedupeKey = supplier|tracking|poNumber|poLine|partShipped|qty|shipDate`. A row whose key matches an earlier counted line, in an earlier file or earlier in the same file, gets `duplicateOf` and is never counted. The report also flags the warning sign: ship date before the file date, with a tracking number already seen.
6. Any failure sets the status to `failed` with an error message, and no lines are kept.
7. The client polls `GET /api/imports/:id` every second until the job finishes.
8. On server start, jobs stuck in `queued` or `processing` are marked `failed` ("server restarted, please re-upload"). This limitation is documented.

### 7.4 Invoices (F7)
- `GET /api/orders/:soNumber/invoice-preview` lists the billable lines with their quantity and amount, the substitution notes and the customer PO reference. If the order has no billable quantity it returns `409 NOTHING_BILLABLE`.
- `POST /api/invoices` with the header `Idempotency-Key: <uuid>` (generated when the preview modal opens) and the body `{ soNumber, lines: [{ soLine, qty }] }`.
- If an invoice with this key already exists: return it with **200** when the request is the same (same SO number, same `{ soLine, qty }` pairs in any order), or **409 `IDEMPOTENCY_KEY_REUSED`** when it isn't.
- Otherwise, inside a `withTransaction`:
  1. `counters.findOneAndUpdate({ _id: 'invoice' }, { $inc: { seq: 1 } })` in the session gives the number `INV-<seq>`. No counter document is an error; the sequence never restarts.
  2. Re-read the order data and **recompute** billability (these reads don't use the session).
  3. If any requested `qty` exceeds the **recomputed** billable quantity, or a requested line is no longer billable, return **409 `BILLABLE_CHANGED`** with the fresh preview as the one item in `details` (billability changed since the preview: another tab, an import, a policy change). For a no-partial customer, the request must include every billable line at its full billable quantity (422 otherwise).
  4. Insert the invoice: the customer's code and name; lines with the part, description, unit, SO unit price, amount and note; the total; the customer PO reference; who created it and when. Reading an invoice uses only this record, never the live order.
  5. Write an audit event. Commit. Return **201**.
- A malformed request never gets that far: no lines, `qty` not a whole number ≥ 1, the same line twice, or a missing or non-UUID key is **422 `VALIDATION_FAILED`**.
- **The number comes first because the counter is the lock.** Two creates at once both write the counter document; the second waits, and is retried from the top after the first commits, so step 2 sees every earlier invoice. With the counter last, both could read the same quantity as billable and bill it twice. A failed check leaves no gap, because the transaction undoes the increment.
- If the transaction fails, the server looks for an invoice with this key once more: a concurrent request with the same key may have won, and then both get that invoice.
- The client invalidates the order, dashboard and invoices queries after success.
- **Preview modal:** on `409 BILLABLE_CHANGED` it shows "Figures changed — review again", replaces the lines with the fresh preview and **generates a new idempotency key**. For a no-partial customer, quantity inputs are **locked**. When the order has nothing billable, the "Create invoice" button is disabled with the reason in a tooltip.

### 7.5 Spreadsheet check (F9)
`CompareLegacySheet` computes Billwise's billable amount per SO and compares it with `legacysheetrows`. The legacy sheet is a static snapshot taken *before* the demo uploads.

Each difference is attributed using the engine's line results:
- **Over-billing risk** (the sheet bills what can't be billed): duplicate counted, cancelled line billed, unapproved substitute billed.
- **Missed revenue** (the sheet leaves out what can be billed): unit not converted, approved substitute missed.

The legacy sheet has an **as-of date** (`asOf = 2026-12-10`). Billwise's side of the comparison is computed from shipment files with `fileDate ≤ asOf` and invoices with `invoiceDate ≤ asOf` only, so demo uploads (dated 2026-12-11) and invoices created during the demo fall out naturally. The shipments module applies the date to shipment lines (`countAsOf`): when the line that counts today is in a later-dated file, the first of its duplicates dated on or before `asOf` counts instead, so a shipment is never lost because files were uploaded out of order. The live dashboard total is shown alongside it. (ADR-0007; replaces the earlier `source: 'seed'` flag.)

Customer policy and substitution approvals are read live. No extra reason codes exist for live edits: revoking the SO-5003 approval makes Billwise equal the sheet, so the row disappears; policy-held qty is already a candidate component; any other effect falls into "Unexplained difference", which is shown.

**Attribution algorithm** (ADR-0007). For each order where the figures differ:
1. Build **candidate components** from the engine's line results, each valued at the SO unit price. Over-billing: duplicate qty, cancelled-but-shipped qty, unapproved-substitute qty, policy-held qty. Missed revenue: approved-substitute qty, and UOM extra = converted qty − raw shipped qty.
2. Pick the subset of components whose signed sum equals the difference exactly. Orders have at most a handful of flags, so brute force is fine.
3. Anything left over is shown as **"Unexplained difference"**. It is never hidden.

The sheet's own `note` is shown verbatim next to the row. The golden test asserts the components for SO-5002, 5003, 5004, 5005 and 5011, and that no seed order has an unexplained remainder.

### 7.6 Exceptions (F10), substitutions (F11), policy (F12), audit (F13)
- **Exceptions** are derived on each request from the engine and the shipment lines. Queues: cancelled-but-shipped, unapproved substitutions, unmatched shipments, over-shipments, duplicates detected, outstanding PO lines by supplier. Built by the author in Code0 (Task 3). **Stable `refId`s:** line-based queues (cancelled-but-shipped, unapproved substitution, over-shipped) use `<soNumber>:<soLine>` (e.g. `SO-5004:2`); row-based queues (unmatched, duplicate) use the shipment line `_id`; outstanding PO lines use `<poNumber>:<poLine>` (e.g. `PO-7002:1`). An acknowledgement stays attached if the item later changes (documented limitation). "Mark handled" stores an `exceptionack` with a note. Handled items move to a "Handled" tab and don't disappear. Recording a substitution approval from the unapproved queue is one click into F11's form.
- **Substitutions:** `POST /api/substitutions` takes `{ soNumber, soLine, substitutePart, approvedBy, approvedOn, sourceNote }`. `POST /api/substitutions/:id/revoke` revokes one. A revoke is refused if the approved quantity has already been invoiced (409), to keep the invoice history consistent. A revoke and an invoice of the same goods can't both succeed: the revoke writes to the invoice counter in its transaction, so one of the two has to start again and sees the other's result. The substitute is stored without the supplier's prefix, in capitals. Both changes are written to the audit log.
- **Policy:** `PATCH /api/customers/:code/policy` takes `{ allowPartialInvoices, paymentTermsDays }`. Billability is recomputed on the next read.
- **Audit:** an `AuditLog` port. Every use case that changes something writes `{ actorId, action, entity, entityId, before, after, at }` inside its transaction where there is one. `GET /api/audit` is paginated and filterable by action.

### 7.7 Auth and authorisation (F1)
- `POST /api/auth/login` takes `{ email, password }` and returns `{ token, user }`. Rate limit: 10 requests per minute per IP. `GET /api/auth/me`.
- A `permissions.js` file in the auth domain maps each role to its permissions (PRD §3.2). The `requirePermission('invoice:create')` middleware checks them.
- **Rep scoping lives in the use cases, not the routes.** Order queries for `sales_rep` always add `repId = user.id`. Fetching another rep's order returns **404**.
- Seeded password for every demo user: `Billwise@2026`. It's documented in the README as demo-only.

### 7.8 API surface
```
POST /api/auth/login            GET  /api/auth/me
GET  /api/dashboard             (KPIs + held-by-reason)
GET  /api/orders                ?status&customer&rep&supplier&q&sort&page&pageSize   (reps: own only)
GET  /api/orders/:so            (lines, statuses, explanations, full trace)
GET  /api/orders/:so/invoice-preview
POST /api/invoices              GET /api/invoices   GET /api/invoices/:number
POST /api/imports               GET /api/imports/:id   GET /api/imports (file history)
GET  /api/exceptions            POST /api/exceptions/:kind/:refId/handle
GET  /api/substitutions         POST /api/substitutions   POST /api/substitutions/:id/revoke
GET  /api/customers             GET /api/customers/:code  PATCH /api/customers/:code/policy
GET  /api/spreadsheet-check
GET  /api/audit
GET  /api/health
```
Error format everywhere: `{ "error": { "code": "VALIDATION_FAILED", "message": "...", "details": [...] } }`. One central error handler maps domain errors to HTTP codes. Unknown errors become a 500 with a generic message; the details are logged.

Pagination format: `{ items, page, pageSize, total }`.

**Order list query:** the use case loads all orders the user may see (a few dozen at this scale), computes billability, then filters, sorts and paginates in memory. Status filters depend on computed values, so they can't be pushed into Mongo cleanly. This is a documented limitation, with the scaling path: persist a billability projection refreshed on import or invoice.

## 8. Frontend

| Route | Roles | Content |
|---|---|---|
| `/login` | all | Email/password. Shows the demo accounts in a collapsible hint. |
| `/` | owner, billing, purchasing | Dashboard: KPI cards (billable now, ready orders, held by reason, invoiced this month); order table with filters, search, sort and pagination; reason chips. |
| `/orders/:so` | all (reps: own) | Header (customer, PO ref, rep, policy badge, warnings). A line table with status and explanation. Each line expands into its trace: PO line → shipment rows (file, shipment id, ship date, tracking, qty, "ignored: duplicate of …") → invoice lines. A "Create invoice" button (billing, owner) opens the preview modal, where quantities can be lowered but not raised. |
| `/my-orders` | sales_rep | Their orders with the rep-facing status and billed/billable/outstanding amounts. Opens a read-only order view. |
| `/imports` | owner, billing, purchasing | Dropzone. Per-file progress and import report (rows read, matched, duplicates, warnings, errors with row numbers). File history. |
| `/invoices`, `/invoices/:n` | owner, billing | List and detail. |
| `/substitutions` | owner, billing, purchasing | Every approval, revoked ones too; record one, revoke one. `?order=SO-5011&line=1&part=VG-UPS-1K5` opens the form with that filled in; the order page links there from a wrong part. |
| `/exceptions` | owner, billing, purchasing | Tabs per queue; mark handled; record a substitution. |
| `/customers`, `/customers/:code` | owner, billing (edit) | Contact, notes, policy form. |
| `/spreadsheet-check` | owner, billing | Two totals side by side, a difference split (over-billing risk vs missed revenue), and per-order rows with reasons. |
| `/audit` | owner, billing | Paginated event table. |

The UI is desktop-only. Every data view handles loading, empty and error states. Money is formatted in the Indian style (₹1,77,200.00).

## 9. Seed dataset (exact)

**Users** (password `Billwise@2026`): vikram@meridianlab.example (owner), neha@ (billing), farhan@ (purchasing), rohan@, kavya@, sana@ (sales_rep).

**Suppliers:** `ARAVALI` Aravali Distribution (prefix none, ships some items in `BX`); `VEGA` Vega Scientific (prefix `VG-`, tracking like `VS-88213-IN` vs Aravali `AD1234567`).

**Unit conversion:** `TIP-1000`: 1 `BX` = 10 `EA`. Generic rule: 1 `DZ` = 12 `EA`.

**Prices (SO unit price, ₹):** CHR-14 Chromebook 14″ 28,500.00 · DCK-USBC USB-C dock 6,200.00 · MON-24 24″ monitor 13,750.00 · UPS-1K UPS 1 kVA 7,800.00 · PH-MTR pH meter 18,200.00 · PIP-200 micropipette 20–200 µL 9,450.50 · CEN-MINI mini centrifuge 24,900.00 · LBL-PRN label printer 11,300.00 · TIP-1000 pipette tips 1000 µL, price per rack (1 rack = 1 `EA`; 1 `BX` = 10 racks) 540.00 · PTD-90 petri dish 90 mm 42.00 · RTR-WIFI Wi-Fi router 4,650.00 · MSC-01 compound microscope 1,85,000.00 · SPC-UV UV-Vis spectrophotometer 2,40,000.00. PO unit costs are about 8% below the price (the builder picks them; they're never billed).

**Customers:** as in PRD §11.1. Policies: Deccan `allowPartialInvoices: false`; everyone else `true`. City Central Library has `billingContact: null`. Indrayani's billingNotes says the contact changed on 2026-11-15.

| SO | Customer | Rep | Lines (ordered) | PO → supplier | Counted shipments (seed) | Scenario | Billwise billable | Legacy sheet |
|---|---|---|---|---|---|---|---|---|
| SO-5001 | Deccan Inst. of Science | Rohan | 1: CHR-14 ×40 · 2: DCK-USBC ×6 | PO-7001 ARAVALI (l1) · PO-7002 VEGA (l2) | 40 CHR-14; docks none | S5 policy hold + split | **0** (11,40,000 held) | 0 ✓ |
| SO-5002 | Sahyadri General Hosp. | Kavya | 1: MON-24 ×24 · 2: UPS-1K ×10 | PO-7003 ARAVALI lines **10, 20** | 12 MON-24 (+ one outage duplicate of 12, ignored) · 10 UPS-1K | S1 duplicate, S12 PO line gaps | **2,43,000** | 4,08,000 ✗ +1,65,000 dup counted |
| SO-5003 | Konkan Agri. Univ. | Sana | 1: PH-MTR ×5 · 2: PIP-200 ×8 | PO-7004 ARAVALI | 5 **PH-MTR-B** (approved) · 8 PIP-200 | S4 approved substitute, S12 price `9450.5` | **1,66,604** | 75,604 ✗ −91,000 substitute missed |
| SO-5004 | Pune Municipal Labs | Rohan | 1: CEN-MINI ×4 · 2: LBL-PRN ×2 **cancelled** | PO-7005 VEGA (both lines, not cancelled) | 4 VG-CEN-MINI · 2 VG-LBL-PRN | S2 cancelled-but-shipped | **99,600** | 1,22,200 ✗ +22,600 cancelled billed |
| SO-5005 | Western Ghats Research | Kavya | 1: TIP-1000 ×500 EA · 2: PTD-90 ×200 EA | PO-7006 ARAVALI lines **1, 3** | 50 BX TIP-1000 (=500 EA); PTD-90 none | S3 unit conversion | **2,70,000** | 27,000 ✗ −2,43,000 BX not converted |
| SO-5006 | Bhima Water Testing | Rohan | 1: CHR-14 ×30 · 2: RTR-WIFI ×6 | PO-7007 VEGA | 18 VG-CHR-14 · 6 VG-RTR-WIFI | S6 normal partial | **5,40,900** | 5,40,900 ✓ |
| SO-5007 | Indrayani School Board | Sana | 1: SPC-UV ×2 · 2: PIP-200 ×10 | PO-7008 ARAVALI | 2 SPC-UV (1 + 1 later) · 10 PIP-200 (6 + 4 later) | S7 partly invoiced (INV-1002: 1 SPC-UV + 6 PIP-200 = 2,96,703) | **2,77,802** | 2,77,802 ✓ |
| SO-5008 | City Central Library | Kavya | 1: MON-24 ×8 · 2: LBL-PRN ×3 | PO-7009 ARAVALI (l1) · PO-7010 VEGA (l2) | 8 MON-24 · 3 VG-LBL-PRN | S8 split suppliers, S11 no contact | **1,43,900** (warning) | 1,43,900 ✓ |
| SO-5009 | Sahyadri General Hosp. | Kavya | 1: MSC-01 ×2 | PO-7011 VEGA | none | S9 not shipped | **0** | 0 ✓ |
| SO-5010 | Konkan Agri. Univ. | Sana | 1: CEN-MINI ×2 | PO-7012 VEGA | 2 VG-CEN-MINI | S10 fully invoiced (INV-1001: 49,800) | **0** | 0 ✓ |
| SO-5011 | Western Ghats Research | Rohan | 1: UPS-1K ×4 | PO-7013 VEGA | 4 **VG-UPS-1K5** (no approval) | unapproved substitute | **0** (31,200 held) | 31,200 ✗ +31,200 wrong part billed |

**Golden numbers (seed state):**
- Billwise billable total **₹17,41,806.00**. Legacy sheet total **₹16,26,606.00**.
- Over-billing risk **₹2,18,800** (1,65,000 + 22,600 + 31,200). Missed revenue **₹3,34,000** (91,000 + 2,43,000). Net **+₹1,15,200**.
- Both Neha and Rohan are right, in numbers.

**Seed shipment files** (imported through the real pipeline; the builder spreads the rows across them):
- `aravali_2026-12-01.csv`, `vega_2026-12-02.csv`, `aravali_2026-12-07.csv` (the later SO-5007 rows), `vega_2026-12-08.csv`.
- `aravali_2026-12-04.csv` is the **outage resend**: new shipment ID, same tracking `AD4410287`, `ship_date 2026-11-30` (earlier than the file date) for PO-7003/10 MON-24 ×12.
- S12 mess: out-of-order rows, quoted descriptions with commas (in the SO CSV), the price `9450.5`.

**Seed invoices:** INV-1001 (SO-5010), INV-1002 (SO-5007). The counter starts at 1002, so the next invoice is INV-1003.

**Demo files (`data/demo/`, not seeded):**
1. `vega_2026-12-11.csv`: PO-7002/1 VG-DCK-USBC ×6. SO-5001 becomes complete: **₹11,77,200** billable as one invoice. The dashboard total goes to ₹29,19,006.
2. `aravali_2026-12-11.csv`, three warnings:
   - PO-7999/1: unknown PO (`UNMATCHED_SHIPMENT`).
   - PO-7006/3 PTD-90 ×2 `PK`: unknown unit.
   - PO-7003/20 UPS-1K ×2: over-shipment (12 of 10). Billable stays capped.
3. `aravali_2026-12-01.csv` again: "already imported", nothing changes.
4. `data/demo/invalid/vega_2026-12-12.csv` (validly named, kept in its own subfolder): a non-numeric qty on row 3. The whole file is rejected with the row number.

## 10. Testing

- **Domain unit tests (TDD, Vitest):** R1–R7 each, plus dedupe key, part normalisation and prefix, conversion (part-specific, generic, missing, non-integer), approved/revoked substitution, policy hold and release, over-ship cap, `CANCELLED` vs `CANCELLED_BUT_SHIPPED`, Money parsing (`"50.2"` → 5020, `"9450.5"` → 945050) and formatting, explanation text.
- **Line status precedence:** one table test per row of §7.1 step 7, including SO-5011 → `SUBSTITUTION_UNAPPROVED` and SO-5001 line 1 → `HELD_CUSTOMER_POLICY`.
- **Golden test:** seed into a memory replica set, then assert every per-SO figure and every total in §9, plus the spreadsheet-check split. After the demo upload, the spreadsheet check's Billwise-as-of total must still be ₹17,41,806.00.
- **Serial import queue:** uploading `aravali_2026-12-01.csv` and its outage resend in the **same request** counts the MON-24 row once.
- **API tests (supertest + memory replset):**
  - Login: good login, bad password, rate limit.
  - Permissions: each role against a protected route; a rep reading another rep's order gets 404.
  - Imports: upload gives 202, then the report; the same file twice is a no-op; an invalid file is rejected with nothing written; the duplicate row is ignored.
  - Invoices: preview; create gives INV-1003 and the billable figure drops to 0; the same key returns the same invoice; the same key with a different body gives 409 `IDEMPOTENCY_KEY_REUSED`; qty above the recomputed billable gives 409 `BILLABLE_CHANGED` with a fresh preview; a partial invoice for a no-partial customer gives 422; two parallel creates give one invoice.
  - Exceptions (Code0 Task 3): each queue against the seed; mark handled moves an item to Handled; a sales rep gets 403.
  - Policy change recomputes the figures; substitution revoke rules.
  - The error format is consistent.
- **E2E (Playwright):** flows A–F against the seeded app. Playwright's `webServer` boots the API on `mongodb-memory-server` (replica set) and seeds it, so `npm test` needs no Docker. Flows **assert on DOM text and figures** (e.g. "₹11,77,200.00") and **save** screenshots with `page.screenshot` for the README. Pixel comparison (`toHaveScreenshot`) is opt-in via `npm run e2e:visual` and is not part of `npm test` (ADR-0009).
- **CI:** GitHub Actions runs unit + integration + golden on every push (Node 24).
- **Known limitations** listed in the README.

## 11. Delivery schedule (~52 h from now)

Claude Code builds the core (the critical path). From Sat 14:00 a **second Claude Code session** builds the frontend in its own worktree against the API contract in §7.8, so the frontend is not squeezed into one evening. The author runs the Code0 tasks (§12) on work nothing else waits on, reviews each core module at a checkpoint, and sleeps ≥ 6 h each night (no Claude Code work while the author sleeps).

| When | Core work (Claude Code) | Frontend (2nd Claude Code session) | Author |
|---|---|---|---|
| Fri 11 Dec evening | `git init` in `for_claude/`, scaffold commit; workspaces, Compose (`rs0` + `seed --if-empty`), CI; seed data files and golden numbers; domain engine via TDD | — | **Code0 Task 0** (account, org, create public GitHub repo, connect + index). Review checkpoint: engine |
| Fri night | — | — | Sleep ≥ 6 h |
| Sat 12 Dec morning | Shipments import pipeline (serial queue) + tests; auth + permissions; orders read APIs | — | **Code0 Task 5** (review billing domain) → **Task 1** (engine edge tests). Review checkpoint: import |
| Sat 12 Dec afternoon | Invoices (transaction, idempotency, counter, `BILLABLE_CHANGED`); spreadsheet check (as-of); seed script + golden test passing | From 14:00: login, layout + role nav, dashboard, order trace, invoice modal | **Code0 Task 2** (harden CSV import). Review checkpoint: invoices |
| Sat 12 Dec evening | Join/merge frontend; imports page, my-orders, spreadsheet check page | imports, my-orders, invoices pages | Review checkpoint: spreadsheet check. **Task 4** whenever a real bug appears |
| Sat night | — | — | Sleep ≥ 6 h |
| Sun 13 Dec morning | F11 → F12; Playwright flows A–F (DOM assertions + saved screenshots). **10:00 hard checkpoint** (§2) | — | **Code0 Task 3** (F10 exceptions, API + page). Task 4 fallback if no bug by 10:00 |
| Sun 13 Dec 12:00–18:00 | F13 only if everything else is green; README §1–7 draft, Mermaid architecture + ER diagrams, GIF; clean-clone test; push | — | Write README §8–9 (Code0) **yourself** from `code0-log.md`; Claude Code only checks for errors |
| 18:00–20:10 | Buffer. Stretch: hosted demo (Atlas M0 + Render/Fly) | | Submit |

Each feature ends with a commit summary and description. Code0 tasks merge from `code0/task-N` branches after the author's check.

## 12. Code0 plan

Full briefs with ready-to-paste prompts, file boundaries, Code0 features used and the author's checks are in [`../code0-tasks.md`](../code0-tasks.md). Summary:

- **Tool:** Code0 running **Claude Code** as its agent CLI. Each task must use at least one Code0 feature of its own (Code Graph, Feature Mapping, Chat with repo context, Git view, Plan/Auto Mode), named in its log entry, so the README can say exactly what Code0 added (ADR-0008).
- **Task 0 (setup, not counted):** Fri night: account, organisation, public GitHub repo connected and indexed, smoke test.
- **Task 1:** edge-case tests for the rules engine (Code Graph + Plan). Sat morning.
- **Task 2:** harden CSV import against malformed files (Feature Mapping first). Sat afternoon.
- **Task 3:** build **F10 exceptions** end to end, API + page (Plan + Auto Mode). Sun morning. F10, not F13, because F13 must edit the transactions of core use cases.
- **Task 4:** debug a real failure (Chat + Git blame). Fallback if none by Sun 10:00: Feature Mapping trace of Flow A, checked against the code.
- **Task 5:** explain and review the billing domain (Code Graph + Chat). Sat morning, as the first review checkpoint.

`docs/code0-log.md` gets one entry per task **during** the task: date, goal, Code0 features used, prompt, what Code0 produced, what the author checked or changed, outcome. Code0 output goes through the same tests and review as everything else. The README says honestly which parts the Claude Code CLI built directly and which were built in Code0, and the author writes those sections.

## 13. Left to the builder

- PO unit costs; carriers; tracking numbers, apart from the outage one; descriptions and customer PO references; how rows are split across the seed files. The §9 figures must still hold.
- File and function names inside modules, as long as the layering in §6.2 holds.
- Mantine theme and exact layout.
- The exact wording of explanation templates, keeping the PRD §7 example's content.
- KPI card selection beyond "billable now" and "held by reason".

## 14. Changes in rev 2 (after grilling, 2026-12-11)

1. Node 20 → **Node 24 LTS**; Mantine "current major", not v7.
2. Line status gets an explicit **precedence table** (§7.1 step 7); `HELD_CUSTOMER_POLICY` and hold codes become statuses; a held-only line is never `NOT_SHIPPED`.
3. Vocabulary split into **line status / hold / flag / warning**; `UNMATCHED_SHIPMENT` is shipment-level only.
4. Imports run in **one in-process serial queue**; single API instance is a stated limitation.
5. Spreadsheet check uses the sheet's **as-of date** instead of a `source: 'seed'` flag; `POLICY_HOLD` / `SUBSTITUTE_REVOKED` extra reasons removed.
6. In-memory fakes only for **billing and shipments**.
7. E2E asserts on **DOM text, not pixels**; pixel checks opt-in; e2e and integration tests need no Docker.
8. Docker: healthcheck initiates `rs0`; app runs `seed --if-empty`; `seed:reset` script.
9. Invoice commit returns **409 `BILLABLE_CHANGED`** with a fresh preview; modal regenerates the key, locks quantities for no-partial customers, disables the button with a reason.
10. Exception items get **stable `refId`s**.
11. **GitHub Actions CI** added.
12. PRD copied into the repo (`docs/PRD.md`); docs flattened to `docs/specs/`; glossary and ADRs added.
13. Code0 described accurately (runs an agent CLI; needs an indexed repo); **setup on Fri night**; Claude Code is the agent inside Code0; Code0 tasks in their own worktrees; **Task 3 = F10**, F13 drops first; Task 4 has a fallback.
14. Schedule: author **review checkpoints**, a **second Claude Code session** for the frontend from Sat 14:00, a **Sun 10:00 hard checkpoint**, the author writes README §8–9, sleep is scheduled, hosted demo is a buffer-only stretch.
