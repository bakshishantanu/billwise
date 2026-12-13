# Modular monolith; hexagonal only where there is logic

Billwise is one Express app split into business modules (auth, catalog, orders, shipments, billing, substitutions, exceptions, audit). Every module keeps the same `domain / application / adapters` folders, and modules talk only through application functions wired in `app.js`. Ports and adapters matter most in **billing** and **shipments**, where most of the rules live: as pure `domain` functions, unit-tested without a database. A few billing use cases are unit-tested too, with small stand-ins for their ports written inside the test; there is no shared set of in-memory fakes. The import use case and the thin CRUD/read modules are tested against a memory replica set, mostly through the API. This keeps the rules engine framework-free and unit-testable without a set of fakes to maintain.

## Considered Options
- Plain layered (routes → controllers → services → models): fastest, but services call Mongoose directly so most tests need a DB and logic drifts into controllers.
- Whole-app hexagonal with no modules: seven business areas mixed in three folders; harder to explain per area.
- Hexagonal with fakes in every module: ~15 extra files with no logic behind them.
- Microservices / event-driven / CQRS: break the single invoice transaction or need infrastructure we cut (ADR-0003).
