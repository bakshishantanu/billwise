# JavaScript (ES modules) with zod and JSDoc, not TypeScript

JavaScript keeps the build and the code simple: no compile step on the server and no type layer to maintain. Shapes are enforced at runtime by zod at every edge (HTTP bodies, query strings, CSV rows, env), described by JSDoc typedefs in the domain, and pinned by tests in the core. Node 24 LTS (Node 20 reached end-of-life in April 2026).

## Consequences
No compile-time checking across modules; a reader relies on JSDoc and tests. Ports are documented as JSDoc typedefs so the contract is still written down.
