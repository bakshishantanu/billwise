# Work split: Claude Code builds the core; separate tasks are done in Code0

Code0 (a VS Code workspace, v2.3.0) runs an agent CLI, here Claude Code, and adds repository indexing, Code Graph, Feature Mapping, Chat, a Git view and plans. The core (engine, import, invoices, auth, main views) is built with the Claude Code CLI directly. Separate tasks that nothing else waits on are done in Code0, each on its own `code0/…` branch, using at least one Code0 feature of its own, and checked independently (see `docs/code0-tasks.md`). Task 3 builds F10 (exceptions) rather than F13 (audit), because F13 must edit the transactions of core use cases. The README names which parts came from which tool, and `docs/code0-log.md` has the details.

## Consequences
Code0 needs an account and a connected, indexed repository, so it is set up before the first task. The index follows what is pushed, so work is pushed before a Code0 task starts.
