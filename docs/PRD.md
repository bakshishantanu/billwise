# Billwise — Product Requirements Document

> **Shipment-to-invoice reconciliation for a B2B reseller.**
> A MERN-stack application.
>
> This document is the single source of truth for brainstorming and planning. It is self-contained: the project constraints and the engineering ideas we care about are all stated here.
>
> All companies, people, customers, suppliers, products and prices below are fictional.

---

## 1. Project constraints

These constraints shape every decision below.

### 1.1 Stack
The application uses the **MERN stack**: **MongoDB**, **Express.js**, **React.js**, **Node.js**.

### 1.2 Engineering expectations
**Application**
- Solve a practical problem, with clearly defined core features and user workflows.
- A functional React frontend; backend APIs in Node.js and Express; MongoDB for storage.
- Appropriate validation and error handling; functional and easy to use.

**Code quality**
- Structured, maintainable architecture; clean, readable code; consistent conventions.
- Proper API handling and database integration; common errors handled appropriately.

**Testing and debugging**
- Test the major workflows; validate API responses and database operations.
- Document known limitations.

### 1.3 AI-assisted development with Code0
- Development uses the **Code0 VS Code extension** (marketplace: `https://marketplace.visualstudio.com/items?itemName=frigga.code0`) for activities such as understanding the application, building components, creating APIs, database integration, debugging, refactoring or testing.
- **3–5 development activities** where Code0 was used are documented: how it helped, what was independently verified, and the final outcome.
- Notes are kept **while building** (prompt, what Code0 produced, what was changed or checked, result), not reconstructed afterwards.

### 1.4 Repository and README
- A **public GitHub repository**.
- The README contains:
  1. Project name and description.
  2. Features and functionality.
  3. Technologies used.
  4. Application architecture.
  5. Setup and installation instructions.
  6. Instructions to run the application.
  7. Screenshots or a short demo.
  8. AI development experience: how Code0 was used.
  9. 3–5 specific tasks where Code0 was used.

### 1.5 Guiding principle
**Prefer a smaller system we fully understand over a larger one we can't explain.** Every component must be explainable line by line, and every technology must earn its place.

---

## 2. Product overview

### 2.1 The company
**Meridian Lab Supply** is a small reseller in Pune, India. It sells laboratory and IT equipment to public institutions: universities, government hospitals and research institutes.

Meridian holds no stock. When a customer places an order, Meridian places matching purchase orders with its **suppliers**, who ship directly to the customer. Every morning each supplier sends Meridian a **shipment file** (CSV) listing what it shipped the day before.

### 2.2 The problem
Neha, Meridian's billing executive, spends most of every Monday comparing the suppliers' shipment files against the sales orders, the purchase orders and the invoices already sent, to work out what can be invoiced. They track it in a spreadsheet.

This goes wrong in two directions:
- **Billing too early or wrongly.** Customers' accounts-payable teams reject invoices that bill items not yet eligible: duplicates, cancelled items, or partial invoices from customers that forbid them. A rejected invoice usually means waiting another month to be paid.
- **Billing too late or not at all.** Items that could be billed are missed because the data is confusing: different units, substitute part numbers, split shipments.

Inside the company this has become a running argument. Rohan (sales) says billing is too slow. Neha says billing too early causes rejections. **Both are partly right**, and the owner, Vikram, wants it settled with a tool that applies the rules consistently and explains every decision.

### 2.3 The product
**Billwise** is one place where:
- **Billing** uploads each morning's supplier files and sees **exactly what can be invoiced right now**, with the reason for every line that can't be.
- **Billing** creates invoices **safely**: no duplicates, no over-billing, customer policies enforced.
- **Sales reps** look up the status of **their own orders** without asking billing.
- **Purchasing** sees supplier problems that need action (items shipped against cancelled lines, substitutions, unmatched or duplicate shipments).
- **The owner** sees one trustworthy billable total, and how it differs from the old spreadsheet.

### 2.4 Goals and success measures
| Goal | Measure |
|---|---|
| Faster billing | Morning reconciliation goes from hours to minutes (upload, review, invoice) |
| Fewer rejected invoices | No invoice ever includes duplicate, cancelled, over-shipped or policy-violating quantities |
| No missed revenue | Every legitimately billable unit appears as billable, including unit conversions and approved substitutes |
| Transparency | Every non-billable quantity has a reason code, a plain-language explanation and an owner |
| Self-service for sales | Reps answer "where's my order / has it been billed?" themselves |
| Settle the spreadsheet question | Billwise shows the correct billable total, the old sheet's total, and each difference with its reason |

---

## 3. Users, roles and permissions

### 3.1 Personas
| Person | Role | Needs |
|---|---|---|
| **Vikram Rao** | `owner` | One trustworthy number, what's blocked and why; full read access; can manage users and settings. |
| **Neha Kulkarni** | `billing` | Primary user. Upload files, review billable lines, create invoices, understand blockers. Has been burned by a duplicate invoice and by a rejected partial invoice. |
| **Farhan Shaikh** | `purchasing` | Supplier issues: cancelled-but-shipped items needing returns, substitutions, unmatched or duplicate shipments, outstanding PO lines. |
| **Rohan Desai** | `sales_rep` | Their own orders only: shipped? billed? blocked by what? Wants faster billing. |
| **Kavya Iyer** | `sales_rep` | Their own orders only. |
| **Sana Qureshi** | `sales_rep` | Their own orders only. |

### 3.2 Permission matrix
| Capability | owner | billing | purchasing | sales_rep |
|---|---|---|---|---|
| View dashboard (all orders) | ✓ | ✓ | ✓ | — |
| View own orders only | — | — | — | ✓ |
| Upload supplier files | ✓ | ✓ | ✓ | — |
| Create invoices | ✓ | ✓ | — | — |
| Override a hold (with a reason, logged) | ✓ | — | — | — |
| Record or revoke a substitution approval | ✓ | ✓ | ✓ | — |
| View the supplier exceptions queue | ✓ | ✓ | ✓ | — |
| Manage customer billing policies | ✓ | ✓ | — | — |
| View audit log | ✓ | ✓ | — | — |

Scoping must be enforced **on the server**, not just hidden in the UI: a rep calling the API for another rep's order gets `403` or `404`.

---

## 4. Domain glossary
- **Customer:** a public institution that buys from Meridian.
- **AP (accounts payable):** the customer's team that pays (or rejects) invoices.
- **Sales order (SO):** an order a customer placed with Meridian. Has lines (part, qty, unit, unit price, status).
- **Customer PO reference:** the customer's own order number, quoted on invoices.
- **Purchase order (PO):** an order Meridian placed with a supplier. Each PO line points to exactly one SO line.
- **Supplier:** a wholesaler that ships directly to Meridian's customers. Each one sends daily shipment files in its own style.
- **Shipment line:** one row in a supplier file: which PO line shipped, which part, how many, in which unit, when, and with which tracking number.
- **Invoice:** a bill Meridian sends a customer for shipped items.
- **Billable quantity:** the number of units on an SO line that may be invoiced right now.
- **Hold / blocker:** a reason some quantity can't be billed yet.
- **Legacy sheet:** Neha's old spreadsheet of "billable now" per order, used for comparison.

---

## 5. Domain model (entities and relationships)

```
Customer 1──* SalesOrder 1──* SalesOrderLine
SalesOrderLine 1──* PurchaseOrderLine (via po_number + po_line → so_number + so_line)
PurchaseOrderLine 1──* ShipmentLine (via po_number + po_line)
SalesOrderLine 1──* InvoiceLine
Supplier 1──* PurchaseOrder, 1──* ShipmentFile 1──* ShipmentLine
User (rep) 1──* SalesOrder
```

| Entity | Key fields |
|---|---|
| **User** | name, email, role, (password hash if real auth) |
| **Customer** | code, name, billing contact, billing notes (free text), **billing policy** (structured: `allowPartialInvoices`, payment terms) |
| **Supplier** | code, name, part-number convention, file format notes |
| **SalesOrder** | so_number, customer, customer PO reference, rep, lines[] (line no, part, description, qty, unit, unit price, status `open`/`cancelled`, note) |
| **PurchaseOrder** | po_number, supplier, lines[] (po_line, so_number, so_line, supplier part, part, qty, unit of measure, unit cost) |
| **UnitConversion** | part / supplier part, from-unit, to-unit, factor (e.g. 1 `BX` = 10 `EA`) |
| **SubstitutionApproval** | SO line, ordered part, approved substitute part, approved by (customer contact), date, recorded by, source note, active/revoked |
| **ShipmentFile** | file name, supplier, file date, content hash, uploaded by, uploaded at, import status, import report |
| **ShipmentLine** | file, supplier, shipment id, ship line, po_number, po_line, part shipped, qty, unit, ship date, carrier, tracking, `duplicateOf` (if ignored) |
| **Invoice** | invoice number (sequential), SO, customer, lines[] (SO line, qty, unit price, amount, note), total, created by, created at, idempotency key |
| **LegacySheetRow** | so_number, billable amount, note (for comparison) |
| **AuditEvent** | actor, action, entity, before/after, timestamp |

**Notes**
- Shipments mention **only PO numbers and lines**, never SO numbers. The link to the SO always goes through the PO line.
- One SO can be split across several POs and suppliers.
- PO line numbers aren't always 1..n. Always match on the exact (po_number, po_line) pair.
- Invoice amounts use the **SO unit price** (the selling price), never the PO unit cost.
- Store money in **integer paise** (no floating-point currency maths).
- Invoice numbers must be **unique and sequential** (an atomic counter in MongoDB).

---

## 6. Billing eligibility rules (the core of the product)

The rules engine is pure domain logic: no database, no HTTP. It is easy to unit-test and easy to change.

A quantity on a sales-order line is **billable now** only if **all** of the following hold:

| # | Rule | Detail |
|---|---|---|
| R1 | **Shipped** | It appears on a matched, non-duplicate shipment line (shipment → PO line → SO line). |
| R2 | **Not already invoiced** | billable = min(shipped, ordered) − already invoiced. Never negative. |
| R3 | **Line is active** | Cancelled SO lines are never billable, even if the supplier shipped them. That case becomes a purchasing exception (a return is needed). |
| R4 | **Right item** | Shipped part = ordered part, **or** an active substitution approval exists for that SO line. Otherwise it is held for review. |
| R5 | **Units converted** | The shipped quantity is converted into the SO's unit using UnitConversion (e.g. 20 `BX` × 10 = 200 `EA`). A missing conversion means "held: unknown unit". |
| R6 | **Customer policy allows it** | If the customer forbids partial invoices, nothing on the order is billable until **every active line** is fully shipped. Then it is billed as **one invoice for the whole order**. |
| R7 | **Capped at ordered** | Shipped > ordered raises an over-shipment exception; only the ordered qty can be billed. |

### 6.1 Shipment deduplication
Suppliers sometimes resend rows (for example after a system outage) with a **new shipment ID** but the **same tracking number, ship date, PO line, part and quantity**.
- Duplicate key: `supplier + tracking + po_number + po_line + part_shipped + qty + ship_date`. **Not** `shipment_id`.
- Warning sign: a row's `ship_date` is earlier than the file date and its tracking number has already been seen.
- Duplicates are stored and shown (with `duplicateOf`) but never counted.
- Uploading the **same file twice** (same content hash) does nothing and says so.

Why this matters: a duplicate can make a partly shipped line look **exactly complete** (12 + 12 duplicate = 24 of 24 ordered). An over-shipment check alone won't catch it.

### 6.2 Invoice safety
- Invoice creation is **idempotent**: the client sends an idempotency key, so a double-click or retry returns the same invoice.
- The server **recomputes billable quantities at commit time** and rejects anything above them (inside a MongoDB transaction).
- Quantities can be lowered in the preview, never raised.
- One invoice per sales order per action, quoting the customer PO reference.
- Substitutions are noted on the invoice line ("ordered X, shipped approved substitute X-B") so it matches what the customer's receiving desk logged.
- After an invoice is created, the billable figures recalculate immediately.

---

## 7. Status and blocker codes

Every SO line gets a status. Every non-billable quantity gets a **reason code**, a **plain-language explanation** and an **owner** (who acts next).

| Code | Meaning | Who acts |
|---|---|---|
| `BILLABLE` | Shipped, not invoiced, all rules pass | Billing: invoice it |
| `INVOICED` | Already billed | — |
| `NOT_SHIPPED` | Ordered, nothing shipped yet | Purchasing chases the supplier |
| `PARTIALLY_SHIPPED` | Some shipped (billable unless policy forbids), rest pending | Purchasing |
| `HELD_CUSTOMER_POLICY` | Customer forbids partial invoices and the order isn't complete | Wait; rep informed |
| `CANCELLED_BUT_SHIPPED` | Supplier shipped a cancelled line | Purchasing: arrange a return; never bill |
| `SUBSTITUTION_APPROVED` | Different part shipped, approval on record | Billable, with a note |
| `SUBSTITUTION_UNAPPROVED` | Part mismatch, no approval | Billing or purchasing review |
| `DUPLICATE_SHIPMENT_IGNORED` | Row repeats an already counted shipment | Information / audit |
| `UOM_CONVERTED` | Shipped in a different unit, converted | Information |
| `UNKNOWN_UOM` | No conversion rule for this unit | Billing or purchasing: add a rule |
| `OVER_SHIPPED` | Shipped more than ordered | Purchasing |
| `UNMATCHED_SHIPMENT` | Row points to an unknown PO / PO line | Purchasing |
| `MISSING_BILLING_CONTACT` | Customer has no billing contact (warning only) | Billing |

Example explanation: *"Deccan Institute of Science does not accept partial invoices. Line 2 (6 × USB-C dock) has not shipped yet, so the 40 Chromebooks already shipped are held. ₹X will become billable as one invoice once the docks ship."*

---

## 8. User flows

### Flow A: Morning reconciliation (billing)
1. Neha signs in and lands on the **Billing dashboard**.
2. They open **Upload files** and drag in today's supplier CSVs (one or several).
3. Each file is checked (header, supplier, date) and imported **in the background**. The UI shows progress, then an **import report** per file: rows read, matched, duplicates ignored, warnings (unknown PO, unknown unit, part mismatch, over-shipment), errors with row numbers.
4. The dashboard refreshes: **billable now** total, orders ready, amounts held by reason.
5. Neha filters to "Ready to invoice", opens an order and reviews the line-by-line trace.
6. They click **Create invoice**, check the preview and confirm. An invoice is created with the next number.
7. Optionally, they select several ready orders and create one invoice per order in bulk.
8. Anything still held stays on the dashboard with its reason and owner.

### Flow B: "Why can't I bill this?" (billing, owner)
1. Open an order, or a line with a blocker chip.
2. See the **trace**: SO line → PO line (supplier, supplier part, unit) → shipment rows (file, shipment id, ship date, tracking, qty, "ignored: duplicate of …") → invoice lines.
3. Read the plain-language explanation and who acts next.
4. Where relevant, act: record a substitution approval, or ask purchasing to arrange a return.

### Flow C: Sales rep self-service
1. Rohan signs in and sees **My orders** only.
2. Each order shows a simple status: *Waiting on supplier / Partly shipped / Ready to bill / Billed / On hold (reason)*, plus amounts billed, billable and outstanding.
3. Opening an order shows per-line status and the explanation (read-only).
4. This answers "Can we bill the Chromebooks yet?" without messaging billing.

### Flow D: Supplier exceptions (purchasing)
1. Farhan opens **Exceptions**.
2. Queues: cancelled-but-shipped (return needed), unapproved substitutions, unmatched shipments, over-shipments, duplicates detected, outstanding PO lines by supplier.
3. They mark items as handled (with a note), or record an approved substitution.

### Flow E: Legacy sheet comparison (owner)
1. Vikram opens **Spreadsheet check**.
2. Side by side: the legacy sheet's total vs Billwise's total, then each order where they differ, with the amount and the reason (duplicate counted, cancelled line billed, unit not converted, approved substitute missed, policy hold).
3. A summary splits the difference into **over-billing risk** (would have been rejected) and **missed revenue** (could have been billed). This settles the Rohan-vs-Neha argument with evidence.

### Flow F: Customer policy management (billing, owner)
1. Open a customer and see the contact and free-text billing notes.
2. Set the structured policy (e.g. "No partial invoices", payment terms).
3. Billable figures recalculate.

### Flow G: Audit
- Every import, invoice, override, approval and policy change is logged and viewable.

---

## 9. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| F1 | Authentication with the seeded users; role-based access; reps scoped to their own orders on the server | Must |
| F2 | Seed script loads the sample dataset (customers, suppliers, SOs, POs, past invoices, historic shipment files, legacy sheet, conversions, approvals, users) | Must |
| F3 | Upload one or more supplier CSVs; validate; import in the background; import report; same file uploaded twice = no-op; file history | Must |
| F4 | Rules engine computes per-line billable qty, status, reason codes and explanations | Must |
| F5 | Billing dashboard: KPIs, order list with filters (status, customer, rep, supplier), search, sort, pagination | Must |
| F6 | Order detail with the full trace and explanations | Must |
| F7 | Invoice creation: preview, idempotent, transactional, sequential numbering; invoice list and detail | Must |
| F8 | Rep "My orders" view | Must |
| F9 | Legacy sheet comparison view | Must (it's the headline problem-solving demo) |
| F10 | Purchasing exceptions queue | Should |
| F11 | Substitution approvals: record and revoke | Should |
| F12 | Customer billing policy editing | Should |
| F13 | Audit log | Should |
| F14 | Bulk invoice creation | Could |
| F15 | CSV export of dashboard / invoices | Could |
| F16 | Owner override of a hold with a reason | Could |

### Out of scope
Emailing invoices, PDF generation, payments, tax/GST calculations (amounts are pre-tax), credit notes, mobile layouts, multiple companies (multi-tenancy), live supplier integrations.

---

## 10. Engineering approach

Everything below should serve the product and be explainable. These are candidates, not obligations.

### 10.1 Stack (fixed)
- **Frontend:** React (Vite). TypeScript optional; it's a judgement call against the 72-hour limit. A component library or Tailwind for a clean, professional UI. React Query (or similar) for server state. React Router.
- **Backend:** Node.js + Express.
- **Database:** MongoDB (Mongoose). Transactions need a replica set, which affects the local and Docker setup.

### 10.2 Architecture
- **Hexagonal (ports and adapters):**
  - **Domain:** the pure rules engine (eligibility, dedupe, unit conversion, policy) and value objects (Money, Quantity).
  - **Application:** use cases such as ImportShipmentFile, ComputeBillability, CreateInvoice, CompareLegacySheet, RecordSubstitution.
  - **Ports:** repository interfaces, file parser, job queue, clock, ID/sequence generator.
  - **Adapters:** Express controllers, Mongoose repositories, CSV parser, queue implementation.
- **Modular by business area:** auth/users, catalog (customers, suppliers), orders (SO/PO), shipments (import), billing (eligibility and invoices), exceptions, audit.
- The rules engine being framework-free is the main **code quality + testing + explainability** story.

### 10.3 Cross-cutting ideas (pick what fits)
| Concern | Idea | Why it fits Billwise |
|---|---|---|
| Authentication | JWT access + refresh tokens, bcrypt-hashed passwords for seeded users | Real roles; reps scoped |
| Authorisation | Role/permission middleware + data scoping in use cases | Reps see only their orders |
| Validation | Schema validation (e.g. zod/Joi) on every request and every CSV row | Bad supplier files are expected |
| Security | helmet, CORS allow-list, upload size/type limits, NoSQL-injection-safe queries, central error handler | Uploads are untrusted input |
| Rate limiting | express-rate-limit (Redis store optional) on auth and upload endpoints | Protects login and uploads |
| Caching | Cache the computed dashboard summary; invalidate on import/invoice | Dashboard is read-heavy, recomputed only on change |
| Background processing | Import and reconcile files as jobs (e.g. BullMQ + Redis, or a simple Mongo-backed job queue) with status polling | Large files shouldn't block requests |
| Load balancing | NGINX in front of 2+ API instances (Docker Compose) | Optional showcase; needs stateless API + shared Redis |
| Data consistency | Unique indexes (invoice number, file hash, shipment dedupe key), transactions for invoice creation, atomic counter | Directly prevents duplicate billing |
| Containerisation | Docker Compose: mongo (replica set), redis, api ×N, worker, nginx, web | One-command local run |
| Docs | README (the 9 sections in §1.4), OpenAPI/Swagger, architecture diagram, ER diagram | Makes the project easy to understand and run |

**Caution:** Redis, BullMQ, NGINX and multiple instances add setup and explanation cost. The core (rules engine, import, invoices, role views, tests) comes first; infrastructure is layered on only if time allows and only if it can be explained.

---

## 11. Sample dataset design

We create our own original dataset. It must be realistic and contain **deliberately planted problems**, so the rules engine and the legacy sheet comparison have real things to catch.

### 11.1 Cast
**Customers** (examples):
| Customer | Policy / note | Scenario role |
|---|---|---|
| Deccan Institute of Science | **No partial invoices**: one invoice per order, once everything has shipped | Policy hold (the "bill it now!" argument) |
| Sahyadri General Hospital | Net 30 | Past duplicate-invoice incident (motivates idempotency) |
| Konkan Agricultural University | Contact approved a substitute by phone | Approved substitution |
| Pune Municipal Labs | — | Cancelled line shipped anyway |
| Western Ghats Research Centre | — | Unit conversion (boxes) |
| Indrayani Public School Board | Billing contact changed recently | Information note |
| Bhima Water Testing Authority | — | Partial shipment, normal billing |
| City Central Library | **No billing contact on file** | Warning |

**Suppliers**
- **Aravali Distribution:** uses the manufacturer part number; ships some items in boxes (`BX`); has an "outage week" that produces duplicate rows with new shipment IDs.
- **Vega Scientific:** prefixes supplier parts (`VG-…`); uses different carriers and tracking formats.

**Users:** Vikram (owner), Neha (billing), Farhan (purchasing), Rohan, Kavya, Sana (sales reps).

### 11.2 Scenarios to plant
| # | Scenario | Effect on legacy sheet | Correct behaviour |
|---|---|---|---|
| S1 | Outage duplicates: resent rows with new shipment IDs, same tracking, ship date earlier than file date | Sheet over-counts (e.g. 24 of 24 instead of 12) | Dedupe; bill only real quantity |
| S2 | Cancelled SO line, PO not cancelled, supplier ships it | Sheet bills it | Not billable; purchasing exception |
| S3 | Ordered in `EA`, shipped in `BX` of 10 | Sheet bills 20 instead of 200 | Convert; bill the full amount |
| S4 | Supplier ships substitute part `X-B`, customer approved | Sheet leaves it out ("?") | Billable with a note |
| S5 | No-partial-invoice customer, one line shipped in full, another not | Sheet correctly holds (rep wants to bill) | Hold with explanation; one invoice once complete |
| S6 | Ordinary partial shipment (customer allows partial) | Sheet correct | Bill shipped qty |
| S7 | Lines already partly invoiced, rest shipped later | Sheet correct | Bill only the remainder |
| S8 | Split order across two suppliers | Sheet correct | Merge correctly |
| S9 | Nothing shipped yet | Sheet correct ($0) | `NOT_SHIPPED` |
| S10 | Fully invoiced orders | Sheet correct ($0) | `INVOICED` |
| S11 | Customer with no billing contact | — | Warning |
| S12 | Messy formatting: quoted descriptions with commas, prices like `50.2`, out-of-order archive rows, gaps in PO line numbers | — | Robust parsing |

Some sheet rows must be **right** too, so the comparison shows where the sheet is accurate as well as where it's wrong. The planted errors should produce both **over-billing** (S1, S2) and **missed revenue** (S3, S4), so "both are partly right" is visible in the numbers.

### 11.3 Demo files for live upload
Keep a few files out of the seed for live demos:
- A file that ships the missing items for the no-partial customer, which then flips to billable as one invoice.
- A file containing an unknown PO, an unknown unit and an over-shipment, to show the validation and import report.
- Re-uploading an already loaded file, to show it's ignored.

### 11.4 Data shape (CSV columns)
- **Shipment file:** `file_date, supplier, shipment_id, ship_line, po_number, po_line, part_shipped, qty, uom, ship_date, carrier, tracking`. Named `<supplier>_<YYYY-MM-DD>.csv`.
- **Sales orders:** `so_number, customer_code, customer_po, rep, so_line, part, description, qty, unit, unit_price, line_status, line_note`.
- **Purchase orders:** `po_number, supplier, po_line, so_number, so_line, supplier_part, part, qty, uom, unit_cost`.
- **Invoices sent:** `invoice_no, so_number, so_line, qty, unit_price, amount, invoice_date`.
- **Legacy sheet:** `so_number, customer, billable_now, note`.
- **Customers / suppliers / users:** JSON.

---

## 12. Testing strategy
- **Unit tests (domain):** each rule R1–R7, dedupe, unit conversion, substitution, policy hold, the over-shipment cap, Money arithmetic.
- **Golden test:** seeding the full dataset produces the exact expected billable total and per-order figures, and the legacy-sheet differences match the planted scenarios.
- **Integration / API tests (supertest + test MongoDB):** upload → import report; the same file twice → no-op; invalid file → clear error, nothing partly imported; create invoice → numbering and billable recalculation; duplicate request with the same idempotency key → one invoice; rep accessing another rep's order → denied; validation errors → consistent error format.
- **Frontend:** a few component tests for key views (optional), plus a manual walkthrough of flows A–E.
- **Documented limitations** in the README.

---

## 13. Code0 usage plan
Candidate activities to document (pick 3–5, record as we go):
1. Understanding and refining the domain: having Code0 help derive or check eligibility rules and edge cases.
2. Generating the rules engine's unit tests from the rule table, then verifying them against hand-calculated expectations.
3. Building the CSV import pipeline and validation; verifying with malformed files.
4. Building React views (dashboard, order trace); verifying UX and states by hand.
5. Debugging (e.g. dedupe or transaction issues); verifying the fix with a failing-then-passing test.

For each: the prompt or goal, what Code0 produced, what we checked or changed ourselves, the outcome.

---

## 14. Risks and open questions (for brainstorming)
1. **Scope vs 72 hours:** which "Should/Could" items and which infrastructure pieces (Redis, BullMQ, NGINX, multiple instances) make the cut?
2. **Mongo transactions** need a replica set: Docker Compose with a single-node replica set, or `mongodb-memory-server` (replica-set mode) for tests and local runs?
3. **Auth:** real JWT login with seeded passwords (shows more skill) vs a simple user switcher (faster)? Leaning towards real JWT.
4. **TypeScript or JavaScript?**
5. **Background jobs:** BullMQ + Redis vs a Mongo-backed queue vs in-process.
6. **UI kit:** Tailwind + shadcn/ui, MUI, or Mantine.
7. **Exact dataset:** sizes, totals and the specific planted numbers (to be designed so the golden test and the legacy comparison tell a clear story).
8. **Demo:** screenshots vs a short screen recording for the README.
