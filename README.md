# Billwise

[![CI](https://github.com/bakshishantanu/billwise/actions/workflows/ci.yml/badge.svg)](https://github.com/bakshishantanu/billwise/actions/workflows/ci.yml)

**What can we invoice today, and why not the rest?**

Meridian Lab Supply (a fictional reseller) sells lab and IT equipment that its suppliers ship straight to the customer. So billing only knows what was delivered from the suppliers' shipment files. Those files repeat rows, use other units, and contain parts nobody ordered. Checking them by hand in a spreadsheet billed some goods too early and missed others.

Billwise does that check. It matches the shipment files against sales orders, purchase orders and past invoices, and shows what can be invoiced right now. Everything it holds back has a reason in plain words, an amount, and someone who acts next.

![Neha uploads a supplier file, a held order becomes ready, and she invoices it](docs/images/demo.gif)

## Try it

You need [Docker](https://docs.docker.com/get-docker/), and nothing else.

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

- **Dashboard.** The total that can be invoiced, what is held and why, and every order with search, filters and sorting.
- **Order page.** Each line can be opened to see where its figures come from: the purchase order, every shipment row (with file and row number) and the invoices.
- **Imports.** Upload up to ten supplier files. Each gets a report. One bad row rejects the whole file, so nothing is half imported.
- **Substitute approvals.** When a customer agrees to another part than the one ordered, record who agreed and when. What shipped of it can then be invoiced. An approval can be revoked until its goods are invoiced.
- **Exceptions.** What purchasing must sort out with suppliers, one tab per problem: goods shipped against a cancelled line, unapproved substitutes, shipment rows that match no PO line, over-shipments, duplicates, and PO lines still to come, by supplier. Mark an item handled with a note of what was done; it moves to the Handled tab and stays there.
- **Invoices.** Check the invoice first; quantities can be lowered, never raised. Invoice numbers have no gaps, and a double-click can't create two.
- **Spreadsheet check.** Billwise against the old spreadsheet, with a cause for every rupee of difference.
- **My orders.** Sales reps see whether their orders have shipped and been billed, and if not, why.

| Where a figure comes from | Spreadsheet check |
|---|---|
| ![SO-5002: the resent shipment is marked as a duplicate and ignored](docs/images/order-trace.png) | ![The old spreadsheet and Billwise side by side](docs/images/spreadsheet-check.png) |
| <p align="center"><strong>An order on hold</strong></p> | <p align="center"><strong>An invoice, created</strong></p> |
| ![SO-5001: the customer does not accept partial invoices](docs/images/order-on-hold.png) | ![Invoice INV-1003](docs/images/invoice-created.png) |
| <p align="center"><strong>The dashboard</strong></p> | <p align="center"><strong>Recording a substitute approval</strong></p> |
| ![What can be invoiced now, what is held and why, and every sales order](docs/images/dashboard.png) | ![The customer of SO-5011 agrees to another UPS than the one ordered](docs/images/substitute-approval.png) |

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
| `GET /dashboard` | Totals, and what is held and why |
| `GET /orders`, `GET /orders/:so` | Order list (`status`, `customer`, `rep`, `supplier`, `q`, `sort`, `page`); one order with its full trace |
| `GET /orders/:so/invoice-preview` | What an invoice would contain |
| `POST /invoices` | Create an invoice; needs an `Idempotency-Key` header |
| `GET /invoices`, `GET /invoices/:number` | Invoice list; one invoice |
| `GET /substitutions`, `POST /substitutions` | Substitute approvals; record one |
| `POST /substitutions/:id/revoke` | Take an approval back, unless its goods are invoiced |
| `POST /imports` | Upload files; answers `202` and imports in the background |
| `GET /imports`, `GET /imports/:id` | File history; one report |
| `GET /exceptions` | The six exception queues, worked out on each read, and what was handled |
| `POST /exceptions/:kind/:refId/handle` | Mark one item handled, with a note |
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

- **Not built yet:** a page to change customer billing rules; today they come from the demo data. New invoices and approvals are logged, but there is no page to read the log.
- **One server only.** The import queue lives in memory. If the server restarts during an import, that file is marked as failed and must be uploaded again.
- **Made for dozens of orders, not thousands.** The order list works out every order before it filters.
- **Sign-in lasts 8 hours and can't be cancelled earlier.** The token is kept in the browser tab, where a script on the page could read it. Billwise loads no scripts from other sites.
- **Desktop first.** It works on a narrow screen, but isn't designed for phones.
- **Left out on purpose:** PDF invoices, e-mail, tax (amounts are before GST), payments and credit notes.

## Built with Code0

Parts of Billwise were built and checked with the Code0 extension for VS Code. The [Code0 log](docs/code0-log.md) has the prompt, the result and the checks for each task.

## More to read

- [Product requirements](docs/PRD.md): the problem, the users and the rules
- [Design](docs/specs/billwise-design.md): how each part behaves, and the demo figures
- [Glossary](docs/GLOSSARY.md): what each word means in Billwise
- [Decision records](docs/adr): what was chosen, and why
- [Interface design](DESIGN.md): colours, type and motion
