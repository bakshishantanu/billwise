# Single-node replica set everywhere, for transactions

Invoice creation (recompute, counter increment, insert, audit) and each file import must be all-or-nothing, which needs MongoDB transactions, which need a replica set. Docker Compose runs one `mongod` as replica set `rs0` (a healthcheck runs `rs.initiate()` if needed); tests and the Playwright web server use `mongodb-memory-server` in replica-set mode, so `npm test` needs no Docker.

## Considered Options
- Standalone mongod without transactions, relying on unique indexes alone: can leave a counter gap or a half-written import.
