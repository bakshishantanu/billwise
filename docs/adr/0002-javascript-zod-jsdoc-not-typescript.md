# JavaScript (ES modules) with zod and JSDoc, not TypeScript

JavaScript keeps the build and the code simple: no compile step on the server and no type layer to maintain. Shapes are enforced at runtime at every edge, described by JSDoc typedefs in the domain, and pinned by tests in the core. zod checks HTTP requests (bodies, query strings, path parameters, headers) and the environment. CSV rows are checked by plain functions in `shipments/domain/rowSchema.js`, which keeps the domain free of outside imports and lets the import report name every bad row and column. Node 24 LTS (Node 20 reached end-of-life in April 2026).

## Consequences
No compile-time checking across modules; a reader relies on JSDoc and tests. Ports are documented as JSDoc typedefs so the contract is still written down.
