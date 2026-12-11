# Billwise data files

All companies, people and numbers here are fictional. The figures they produce are fixed in `docs/specs/billwise-design.md` §9; change a file only together with that section. Money is written as decimal rupees (the loader turns it into integer paise); quantities are whole numbers.

## `seed/` — loaded by the seed script

- **`users.json`** — the six demo users and their roles (owner, billing, purchasing, three sales reps). No passwords: the seed script hashes the demo password when it loads them.
- **`customers.json`** — the eight customers with billing contact, free-text billing notes and structured billing policy. Plants **S5** (Deccan does not accept partial invoices), **S11** (City Central Library has no billing contact) and the Indrayani contact-change note.
- **`suppliers.json`** — Aravali (no part prefix, ships tips in `BX`) and Vega (prefixes every part with `VG-`).
- **`unit-conversions.json`** — one part-specific rule (`TIP-1000`: 1 BX = 10 EA, **S3**) and one generic rule (1 DZ = 12 EA).
- **`sales-orders.csv`** — the 11 sales orders, one row per SO line, PRD §11.4 columns. Plants **S12**: rows out of order (SO-5002 line 2 before line 1, SO-5006 before SO-5005, SO-5011 before SO-5010), quoted descriptions with commas, and the price `9450.5` on SO-5003 line 2. SO-5004 line 2 is `cancelled` (**S2**). `rep` is the rep's email.
- **`purchase-orders.csv`** — 13 POs, one row per PO line. Plants the **S12** line-number gaps: PO-7003 uses lines 10 and 20, PO-7006 lines 1 and 3. PO-7005 still has SO-5004's cancelled line (the PO was never cancelled). SO-5001 and SO-5008 are split across both suppliers (**S8**). Unit costs are about 8% below the selling price and are never billed.
- **`substitution-approvals.json`** — one active approval: SO-5003 line 1 may ship `PH-MTR-B` instead of `PH-MTR` (**S4**). There is deliberately none for SO-5011.
- **`invoices.csv`** — invoices already sent: INV-1001 (SO-5010, fully billed, **S10**) and INV-1002 (SO-5007, 1 spectrophotometer + 6 micropipettes = ₹2,96,703, **S7**).
- **`counters.json`** — the invoice counter starts at 1002, so the first invoice created in the app is INV-1003.
- **`legacy-sheet.csv`** + **`legacy-sheet-meta.json`** — Neha's old spreadsheet ("billable now" per order, with her notes) and its as-of date, 2026-12-10. Its total is ₹16,26,606.00; it is wrong on SO-5002, 5003, 5004, 5005 and 5011 and right on the rest.

### Shipment files (PRD §11.4 header, named `<supplier>_<file date>.csv`)

Imported in file-date order through the real import pipeline.

- **`aravali_2026-12-01.csv`** — SO-5001's 40 Chromebooks (two boxes on one tracking number), SO-5002's first 12 monitors (tracking `AD4410287`), SO-5003's 5 `PH-MTR-B` substitutes and 8 micropipettes, and SO-5007's first spectrophotometer and 6 micropipettes. Rows are out of order (**S12**).
- **`vega_2026-12-02.csv`** — all with the `VG-` prefix: SO-5004's centrifuges and its cancelled label printers (**S2**), SO-5006's 18 of 30 Chromebooks and 6 routers (**S6**), SO-5010's centrifuges, and SO-5011's 4 `VG-UPS-1K5` (wrong part, no approval).
- **`aravali_2026-12-04.csv`** — the **outage resend (S1)**: one row repeats the 12 monitors for PO-7003/10 under a new shipment ID with the same tracking `AD4410287` and ship date 2026-11-30 (before the file date). It must be ignored as a duplicate. The other rows are genuine: SO-5002's 10 UPS, SO-5005's 50 BX of tips (= 500 racks, **S3**), SO-5008's 8 monitors.
- **`aravali_2026-12-07.csv`** — the rest of SO-5007, shipped after INV-1002: 1 spectrophotometer and 4 micropipettes (**S7**).
- **`vega_2026-12-08.csv`** — SO-5008's 3 label printers, from the second supplier (**S8**).

SO-5009 has no shipments at all (**S9**). PTD-90 on SO-5005 and the docks on SO-5001 have not shipped.

## `demo/` — kept out of the seed, uploaded live

- **`vega_2026-12-11.csv`** — the 6 USB-C docks for SO-5001. Deccan's order becomes complete and ₹11,77,200.00 becomes billable as one invoice.
- **`aravali_2026-12-11.csv`** — three data warnings, no errors: PO-7999/1 (unknown PO, `UNMATCHED_SHIPMENT`), PO-7006/3 PTD-90 ×2 `PK` (no conversion rule, `UNKNOWN_UOM`), PO-7003/20 UPS-1K ×2 (over-shipment: 12 of 10; billable stays capped).
- **`invalid/vega_2026-12-12.csv`** — a valid name but a non-numeric qty (`two`) on row 3 (counting the header as row 1). The whole file must be rejected with that row number. It sits in its own folder so nobody uploads it by accident.
- The "already imported" demo re-uploads `seed/aravali_2026-12-01.csv`; it is not copied here.
