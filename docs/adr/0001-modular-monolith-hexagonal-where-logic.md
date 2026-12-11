# Modular monolith; hexagonal only where there is logic

Billwise is one Express app split into business modules (auth, catalog, orders, shipments, billing, substitutions, exceptions, audit). Every module keeps the same `domain / application / adapters` folders, and modules talk only through application functions wired in `app.js`. Full ports-and-adapters with in-memory fakes is used only in **billing** and **shipments**, where the rules live; thin CRUD/read modules are tested through the API on a memory replica set. This keeps the rules engine framework-free and unit-testable without paying the file count of fakes for modules that have no logic.

## Considered Options
- Plain layered (routes → controllers → services → models): fastest, but services call Mongoose directly so most tests need a DB and logic drifts into controllers.
- Whole-app hexagonal with no modules: seven business areas mixed in three folders; harder to explain per area.
- Hexagonal with fakes in every module: ~15 extra files with no logic behind them.
- Microservices / event-driven / CQRS: break the single invoice transaction or need infrastructure we cut (ADR-0003).
