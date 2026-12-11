# Billability is computed on every read, never stored

Every endpoint that shows a billable figure (dashboard, order list, order detail, preview, invoice commit, spreadsheet check, exceptions) runs the pure rules engine over current data. Nothing derived is persisted, so no figure can go stale after an import, invoice, policy change or approval revoke. The order list loads all visible orders, computes, then filters, sorts and paginates in memory, because status filters depend on computed values.

## Consequences
Fine at dozens of orders; linear in data size. The scaling path is a billability projection refreshed on import and invoice, which this ADR would then be replaced by.
