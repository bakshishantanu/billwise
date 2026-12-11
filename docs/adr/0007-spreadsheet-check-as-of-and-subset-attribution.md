# Spreadsheet check compares at the sheet's as-of date and attributes gaps by exact subset

The **Legacy sheet** is a snapshot with an `asOf` date (2026-12-10). Billwise's side of the comparison uses only shipment files with `fileDate ≤ asOf` and invoices with `invoiceDate ≤ asOf`, so live demo uploads and new invoices don't distort the story; the live total is shown alongside. Customer policy and substitution approvals are read live. For each order whose figures differ, candidate causes are valued from the engine's line results (duplicate counted, cancelled-but-shipped, unapproved substitute, policy hold → over-billing; approved substitute, unit-conversion extra → missed revenue) and the subset whose signed sum equals the gap exactly is shown; any remainder is an **Unexplained difference**.

## Considered Options
- A `source: 'seed'` flag on files and invoices: test plumbing leaking into the domain.
- Extra `POLICY_HOLD` / `SUBSTITUTE_REVOKED` reasons for live edits: unnecessary — a revoke makes the gap vanish, and anything else falls to Unexplained, which is honest.
- Comparing against the live state: the planted story breaks as soon as the demo file is uploaded.
