# Billwise

[![CI](https://github.com/bakshishantanu/billwise/actions/workflows/ci.yml/badge.svg)](https://github.com/bakshishantanu/billwise/actions/workflows/ci.yml)

**What can we invoice today, and why not the rest?**

Meridian Lab Supply (a fictional reseller) sells lab and IT equipment that its suppliers ship straight to the customer. So billing only knows what was delivered from the suppliers' shipment files. Those files repeat rows, use other units, and contain parts nobody ordered. Checking them by hand in a spreadsheet billed some goods too early and missed others.

Billwise does that check. It matches the shipment files against sales orders, purchase orders and past invoices, and shows what can be invoiced right now. Everything it holds back has a reason in plain words, an amount, and someone who acts next.

![Neha sees what can be invoiced and why one order is held, uploads a supplier file, invoices the order, and finds it all in the audit log](docs/images/demo.gif)

## Try it

**[Open the live demo](https://billwise-3q09.onrender.com)**, choose Demo accounts, and pick a user. If nobody has used it for a while, it takes about a minute to wake up. All visitors share it and its data is reset every night, so the figures may differ from the ones below.

To run your own copy, you need [Docker](https://docs.docker.com/get-docker/), and nothing else.

```sh
git clone https://github.com/bakshishantanu/billwise.git
cd billwise
docker compose up --build
```

Open <http://localhost:4000>. The demo data is loaded on the first start. Every demo user has the password `Billwise@2026`:

| User | Role | Sees |
|---|---|---|
| `neha@meridianlab.example` | Billing | Everything |
| `vikram@meridianlab.example` | Owner | Everything |
| `farhan@meridianlab.example` | Purchasing | Dashboard, orders, imports, substitute approvals and exceptions |
| `rohan@`, `kavya@` or `sana@meridianlab.example` | Sales rep | Only their own orders |

### A five-minute tour

1. Sign in as Neha. **₹17,41,806.00** can be invoiced, on 7 orders.
2. Open **SO-5001**. ₹11,40,000.00 is on hold: this customer refuses partial invoices, and the docks haven't shipped.
3. Open **SO-5002** and then its first line. The supplier sent the same 12 monitors twice. Billwise counted them once.
4. On **Imports**, upload [`data/demo/vega_2026-12-11.csv`](data/demo/vega_2026-12-11.csv). It has the missing docks.
5. Open SO-5001 again. The whole order is ready: create the invoice for **₹11,77,200.00**.
6. Open **Spreadsheet check**. The old spreadsheet billed ₹2,18,800.00 too much and missed ₹3,34,000.00.

To start over, run `docker compose run --rm app npm run seed:reset`.

More files to try, in [`data/demo/`](data/demo): `aravali_2026-12-11.csv` is accepted with three warnings, and `invalid/vega_2026-12-12.csv` is rejected with the number of the bad row. Uploading any file a second time changes nothing.

## What it does

- **Dashboard.** The total that can be invoiced, what is held and why, and every order with search, filters and sorting. The chart button beside the filters shows which customer to invoice first, as bars or as a table; a click on a customer shows their orders.
- **Order page.** Each line can be opened to see where its figures come from: the purchase order, every shipment row (with file and row number) and the invoices.
- **Imports.** Upload up to ten supplier files. Each gets a report. One bad row rejects the whole file, so nothing is half imported.
- **Substitute approvals.** When a customer agrees to another part than the one ordered, record who agreed and when. What shipped of it can then be invoiced. An approval can be revoked until its goods are invoiced.
- **Exceptions.** What purchasing must sort out with suppliers, one tab per problem: goods shipped against a cancelled line, unapproved substitutes, shipment rows that match no PO line, over-shipments, duplicates, and PO lines still to come, by supplier. Mark an item handled with a note of what was done; it moves to the Handled tab and stays there.
- **Invoices.** Check the invoice first; quantities can be lowered, never raised. Invoice numbers have no gaps, and a double-click can't create two.
- **Customers.** Each customer's billing contact, notes and billing policy. Billing and the owner can change whether partial invoices are accepted, and the payment terms. What can be invoiced changes at once.
- **Audit log.** Who changed what, and when, in one sentence each: invoices, substitute approvals, handled exceptions, billing policies and imported files. For billing and the owner. It can be filtered, never edited.
- **Spreadsheet check.** Billwise against the old spreadsheet, with a cause for every rupee of difference.
- **My orders.** Sales reps see whether their orders have shipped and been billed, and if not, why.

| The dashboard | Whom to invoice first |
|---|---|
| ![What can be invoiced now, what is held and why, and every sales order](docs/images/dashboard.png) | ![The chart of what is ready to invoice, by customer, largest amount first](docs/images/ready-by-customer.png) |
| <p align="center"><strong>An order on hold</strong></p> | <p align="center"><strong>Where a figure comes from</strong></p> |
| ![SO-5001: the customer does not accept partial invoices](docs/images/order-on-hold.png) | ![SO-5002: the resent shipment is marked as a duplicate and ignored](docs/images/order-trace.png) |
| <p align="center"><strong>A supplier file, uploaded</strong></p> | <p align="center"><strong>An invoice, created</strong></p> |
| ![The report on one supplier file, above the list of all files](docs/images/supplier-file.png) | ![Invoice INV-1003](docs/images/invoice-created.png) |
| <p align="center"><strong>Recording a substitute approval</strong></p> | <p align="center"><strong>Exceptions, for purchasing</strong></p> |
| ![The customer of SO-5011 agrees to another UPS than the one ordered](docs/images/substitute-approval.png) | ![PO lines still to come, by supplier, each with a button to mark it handled](docs/images/exceptions.png) |
| <p align="center"><strong>Spreadsheet check</strong></p> | <p align="center"><strong>Audit log</strong></p> |
| ![The old spreadsheet and Billwise side by side](docs/images/spreadsheet-check.png) | ![Who changed what, and when: invoices, imports, an approval, a handled exception and a billing policy](docs/images/audit-log.png) |

### The billing rules

A quantity can be invoiced only if all of these hold:

| Rule | What it catches in the demo data |
|---|---|
| It shipped, and is counted once | SO-5002: the same 12 monitors sent twice, with a new shipment number |
| It isn't invoiced yet | SO-5007: part of the order was already invoiced |
| The order line isn't cancelled | SO-5004: 2 label printers shipped after the line was cancelled |
| It is the part that was ordered, or an approved substitute | SO-5003: approved. SO-5011: not approved |
| Its unit can be converted | SO-5005: 50 boxes of tips are 500 racks |
| The customer accepts it | SO-5001: no partial invoices |
| It isn't more than was ordered | `aravali_2026-12-11.csv`: 12 UPS units shipped for an order of 10 |

The exact rules are in the [product requirements](docs/PRD.md#6-billing-eligibility-rules-the-core-of-the-product), and the code is in [`server/src/modules/billing/domain/`](server/src/modules/billing/domain).

## How it is built

MongoDB, Express, React and Node.js (MERN), in plain JavaScript.

| Part | Built with |
|---|---|
| Web client | React 19, Vite, Mantine, TanStack Query, React Router |
| API | Node.js 24, Express 5, zod, JSON Web Tokens, pino |
| Database | MongoDB 8 with Mongoose |
| Tests | Vitest, Supertest, Testing Library, Playwright |
| Running it | Docker Compose, GitHub Actions |

### Architecture

Billwise is one Express app, split into modules. In Docker it also serves the web client.

![The web client calls one Express app. Its shipments and billing modules use the supporting modules, and all of it is stored in MongoDB](docs/images/architecture.svg)

Each module has the same three layers, and dependencies only point inwards:

| Layer | Holds | May use |
|---|---|---|
| `domain` | Rules as plain functions | Nothing outside itself |
| `application` | Use cases, such as "create invoice" | Its domain, and whatever is passed in |
| `adapters` | Express routes, Mongoose models, the CSV reader | Express, Mongoose |

Modules never read each other's database models. They call each other's use cases, and [`server/src/app.js`](server/src/app.js) is the one place that connects them. So the billing rules can be tested without a database or a server.

Four decisions shape the rest:

- **Billable figures are never stored.** They are worked out on every read, so an import or invoice can't leave an old figure behind. ([ADR 6](docs/adr/0006-billability-computed-on-read.md))
- **Creating an invoice is one transaction.** It takes the next number, works out the figures again, saves the invoice and logs it: all of it, or nothing. ([ADR 4](docs/adr/0004-single-node-replica-set-for-transactions.md))
- **Files are imported one at a time.** Two at once could each miss the other's rows and count a resent shipment twice. ([ADR 3](docs/adr/0003-no-redis-in-process-serial-import-queue.md))
- **Money is whole paise.** No decimals, so no rounding errors.

The [decision records](docs/adr) explain these and the others, with the options that lost.

### Data model

![How customers, sales orders, purchase orders, shipments and invoices are linked](docs/images/data-model.svg)

Sales orders, purchase orders and invoices hold their lines inside them. Each purchase order line names the sales order line it was bought for, and each shipment line names its purchase order line. That chain is how a shipped box leads to an amount on an invoice.

### API

Everything is under `/api`, needs a token from `POST /api/auth/login`, and checks the user's role. Only sign-in and the health check are open.

| Endpoint | Does |
|---|---|
| `POST /auth/login`, `GET /auth/me` | Sign in; who am I |
| `GET /dashboard` | Totals, what is ready to invoice by customer, and what is held and why |
| `GET /orders`, `GET /orders/:so` | Order list (`status`, `customer`, `rep`, `supplier`, `q`, `sort`, `page`); one order with its full trace |
| `GET /orders/:so/invoice-preview` | What an invoice would contain |
| `POST /invoices` | Create an invoice; needs an `Idempotency-Key` header |
| `GET /invoices`, `GET /invoices/:number` | Invoice list; one invoice |
| `GET /substitutions`, `POST /substitutions` | Substitute approvals; record one |
| `POST /substitutions/:id/revoke` | Take an approval back, unless its goods are invoiced |
| `GET /customers`, `GET /customers/:code` | Customer list; one customer with its contact, notes and billing policy |
| `PATCH /customers/:code/policy` | Change the billing policy: partial invoices, and payment terms in days |
| `POST /imports` | Upload files; answers `202` and imports in the background |
| `GET /imports`, `GET /imports/:id` | File history; one report |
| `GET /exceptions` | The six exception queues, worked out on each read, and what was handled |
| `POST /exceptions/:kind/:refId/handle` | Mark one item handled, with a note |
| `GET /audit` | Who changed what, newest first (`action`, `page`); read only |
| `GET /spreadsheet-check` | Billwise against the old spreadsheet |
| `GET /health` | Is the server up |

Every error has the same form: `{ "error": { "code", "message", "details" } }`.

## Working on it

You need Node.js 24, and Docker for the database.

```sh
npm install                     # server, client and browser tests
cp .env.example .env            # the defaults work as they are
docker compose up -d --wait mongo
npm run seed                    # demo data, once
npm run dev                     # client on http://localhost:5173, API on :4000
```

If the app from `docker compose up` is still running, stop it first with `docker compose stop app`: both use port 4000.

| Command | Does |
|---|---|
| `npm test` | Server and client tests |
| `npm run test:e2e` | Browser tests; run `npx playwright install chromium` once before |
| `npm run lint` | Code checks |
| `npm run build` | Build the client |
| `npm run seed:reset` | **Deletes all Billwise data** and loads the demo data again |

The tests need no Docker: they start their own MongoDB in memory. It is downloaded once, by `npm install` or the first test run. On Windows that is over 900 MB; to leave it out of the install, set `MONGOMS_DISABLE_POSTINSTALL=1` first.

```
server/   API: src/modules/<module>/{domain,application,adapters}, seed command, tests
client/   web client: src/features/<page>, src/shared, src/app
e2e/      browser tests
data/     demo data, and files to upload
docs/     requirements, design, glossary, decision records
```

### Tests

- **Billing rules:** plain functions, tested without a database. The edge cases are worked out by hand in the tests.
- **API:** every endpoint against a real MongoDB, including two people invoicing the same order at once, and an approval revoked while its goods are being invoiced.
- **Golden test:** loads the demo data and checks every order and total against figures fixed beforehand.
- **Browser:** the flow above, every page for its role, and the keyboard. They check figures and text, not pixels.

Each push runs all of these on GitHub, and also starts the Docker setup from nothing.

## Known limits

- **The audit log starts empty.** It keeps what users change. The demo data is loaded by a script, so it isn't in the log. Rejected files aren't either: they are in the import history.
- **One server only.** The import queue lives in memory. If the server restarts during an import, that file is marked as failed and must be uploaded again. At most 30 files can wait at once; after that, uploads are refused until there is room.
- **Made for dozens of orders, not thousands.** The order list works out every order before it filters.
- **Sign-in lasts 8 hours and can't be cancelled earlier.** The token is kept in the browser tab, where a script on the page could read it. Billwise loads no scripts from other sites.
- **Desktop first.** It works on a narrow screen, but isn't designed for phones.
- **Left out on purpose:** PDF invoices, e-mail, tax (amounts are before GST), payments and credit notes.

## Built with Code0

[Code0](https://marketplace.visualstudio.com/items?itemName=frigga.code0) is a VS Code extension. It indexes the repository, and runs an AI coding agent that can use that index; here the agent is Claude Code. The core of Billwise (the first version of the billing rules, the import, invoices and most of the web client) was built with Claude Code directly. The four tasks below were done in Code0.

How it was used:

- **Index:** Code0 is connected to this repository, and its index follows what is pushed. It searched the index to find who calls what before it planned a change.
- **Plan first:** for tasks that change code, Code0 wrote a plan and waited. It touched nothing until the plan was approved, then worked through it step by step, with test results for each. The plan notes are in [`.code0/tasks/`](.code0/tasks).
- **Chat:** for questions and review, with no files changed.
- **Limits:** the prompts for tests and review said which files Code0 could change, if any, and what to leave alone.

### 1. Edge cases for the billing rules

- **How it helped:** it confirmed that the billing rules depend on nothing outside their own folder. Then it wrote 31 tests for cases the first tests had missed, such as a substitute approved and later revoked, with the expected figures worked out in comments.
- **What was checked:** that duplicates go through the real duplicate check in the test, and not past it. All 191 server tests were run again after the merge.
- **Outcome:** the rules passed every case. On the way, Code0 noticed that 15 loose pieces on an order for boxes of ten were valued as 15 boxes. That was a real bug, and it was fixed separately. ([tests](https://github.com/bakshishantanu/billwise/pull/1), [fix](https://github.com/bakshishantanu/billwise/pull/3))

### 2. Supplier files that are badly made

- **How it helped:** it traced an upload from the API to the database, then wrote 12 awkward files and 15 tests: missing columns, impossible dates, odd line endings, quantities like `1e3`.
- **What was checked:** one test was passing without testing anything, because its file had been saved with the wrong line endings. A byte check showed it, and the file was corrected by hand.
- **Outcome:** one gap. A quantity of 99,999,999,999 was accepted, and Code0 suggested leaving it. The decision went the other way: anything above 1,000,000 is now rejected with its row number. ([pull request](https://github.com/bakshishantanu/billwise/pull/8))

### 3. The Exceptions page, from API to screen

- **How it helped:** it built a whole feature from one approved plan: the six queues, "Mark handled", the page and its tests.
- **What was checked:** the branch had a strict review before any pull request. It found 12 problems. The worst: purchase order lines still to come were counted with the sales order's figures, so one that had fully arrived was still listed. After the merge, Code0's [graph of the code](docs/images/code0-graph.png) showed that the new module imports nothing from billing or shipments; only `app.js` connects them.
- **Outcome:** Code0 fixed all 12, with a failing test first for each change in behaviour. A second review ran all 898 tests again before the merge. ([pull request](https://github.com/bakshishantanu/billwise/pull/28))

### 4. A review of the billing rules

- **How it helped:** it explained the rules step by step for two orders, then compared the code with the requirements and listed what didn't match, with file and line.
- **What was checked:** the review was run twice, because the code changed during the first run. Each finding was then checked against the code before anything was changed.
- **Outcome:** four findings, all real. Two were bugs: quantities in different units were added together, and an order with every line cancelled showed as "Billed". In the other two the code was right and the design text was wrong. ([pull request](https://github.com/bakshishantanu/billwise/pull/4))

The [Code0 log](docs/code0-log.md) has the prompt, the result, and what was changed or rejected for each task.

## More to read

- [Product requirements](docs/PRD.md): the problem, the users and the rules
- [Design](docs/specs/billwise-design.md): how each part behaves, and the demo figures
- [Glossary](docs/GLOSSARY.md): what each word means in Billwise
- [Decision records](docs/adr): what was chosen, and why
- [Interface design](DESIGN.md): colours, type and motion
- [Deployment](docs/deployment.md): how the live demo runs on Render and MongoDB Atlas
