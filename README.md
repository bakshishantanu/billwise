# Billwise

[![CI](https://github.com/bakshishantanu/billwise/actions/workflows/ci.yml/badge.svg)](https://github.com/bakshishantanu/billwise/actions/workflows/ci.yml)

Billwise reconciles supplier shipments against sales orders, purchase orders and past invoices for a B2B reseller whose suppliers ship directly to customers. Each morning billing uploads the suppliers' shipment files, and Billwise shows exactly what can be invoiced right now. Every quantity it holds back gets a reason code, a plain-language explanation and an owner. Billing can then create invoices safely (no duplicates, no over-billing, customer policies enforced), sales reps can check their own orders, and the owner can see where the old spreadsheet was wrong.

**Status:** work in progress. The repository currently holds the project skeleton: API, web client, tests and Docker setup. Business features are being added.

## Prerequisites

- **Node.js 24** (see `.nvmrc`).
- **Docker** (optional): only needed for `docker compose up`. Tests and end-to-end flows run without it, on an in-memory MongoDB.

## Commands

```sh
npm install          # install all workspaces (server, client, e2e)
npm run dev          # API on :4000 and web client on :5173 (needs MongoDB, see below)
npm test             # server and client tests
npm run test:e2e     # Playwright flows in Chromium (run `npx playwright install chromium` once)
npm run lint         # oxlint
npm run seed         # load the demo data into an empty database
npm run seed:reset   # delete all Billwise data and load the demo data again
docker compose up    # MongoDB replica set + the built app on http://localhost:4000, with demo data
```

For `npm run dev`, copy `.env.example` to `.env` and start a database with `docker compose up mongo`, then run `npm run seed` once. In Docker, start over with `docker compose run --rm app npm run seed:reset`.

## Docs

- [Product requirements](docs/PRD.md)
- [Design](docs/specs/billwise-design.md)
- [Glossary](docs/GLOSSARY.md)
- [Decision records](docs/adr/)
