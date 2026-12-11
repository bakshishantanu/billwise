# Work split: Claude Code CLI builds the core; five Code0 tasks run off the critical path

Code0 (Frigga's VS Code workspace, v2.3.0) runs an agent CLI — here Claude Code — and adds repository indexing, Code Graph, Feature Mapping, Chat, a Git view and plans. The critical path (engine, import, invoices, auth, main views) is built with the Claude Code CLI directly. The author runs five logged Code0 tasks that nothing else waits on, each in its own worktree on a `code0/task-N` branch, each using at least one Code0 feature of its own, each verified independently (see `docs/code0-tasks.md`). Task 3 builds F10 (exceptions) rather than F13 (audit), because F13 must edit the transactions of core use cases. The README names which parts came from which tool.

## Consequences
Code0 setup (account, organisation, connected and indexed repo) is done on day one; a failure there would block all five documented Code0 activities.
