# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Neha, billing (primary).** Opens Billwise every morning on an office desktop, uploads the suppliers' shipment files, reads what can be invoiced, and creates the invoices. Knows the old spreadsheet by heart, and has been burned by a duplicate invoice and by a rejected partial one. Their job: invoice everything that can be invoiced today, and nothing else.

**Vikram, owner.** Wants one billable total they can trust, what is blocked and why, and proof of where the old spreadsheet was wrong.

**Farhan, purchasing.** Chases suppliers: goods shipped against cancelled lines, wrong parts, shipments that never came.

**Rohan, Kavya and Sana, sales reps.** See only their own sales orders. They ask one thing: "Has it shipped, has it been billed, and if not, why?"

## Product Purpose

Billwise matches supplier shipment files against sales orders, purchase orders and past invoices for Meridian Lab Supply, a reseller of laboratory and IT equipment to public institutions. It says exactly what can be invoiced right now and gives a reason for everything that can't.

It replaces a Monday spent comparing files in a spreadsheet, which billed some goods too early (the customer rejects the invoice and pays a month later) and missed others altogether.

Success means: the morning's work takes minutes; no invoice ever contains a duplicate, cancelled, over-shipped or policy-breaking quantity; nothing billable is missed; and nobody has to ask billing "why can't we bill this yet?".

## Positioning

Every rupee Billwise shows can be traced to a row in a shipment file, and every rupee it holds back has a reason and an owner.

## Operating Context

- Morning: upload one or more supplier CSV files, read the import report, open the dashboard, open the orders that are ready, invoice them.
- During the day: look up one sales order to answer "why can't I bill this?".
- Documents people already work with: the suppliers' CSV shipment files, customers' purchase order numbers, sales orders, invoices numbered `INV-1003`, and the old spreadsheet (the **Legacy sheet**), frozen on 10 December 2026.
- Daytime use in a bright office, on desktop screens, for long stretches.

## Capabilities and Constraints

- Words come from `docs/GLOSSARY.md`: Sales order, SO line, Purchase order, Shipment line, Billable quantity, Hold, Flag, Warning, Owner, Invoice.
- Money is Indian rupees in Indian grouping with two decimals (`₹17,41,806.00`). Amounts are before tax. Dates read `10 Dec 2026`.
- All billing figures are computed by the server. The interface shows them and never works them out itself.
- Four roles see different pages: owner, billing, purchasing, sales rep. The server enforces it.
- An invoice quantity can be lowered before invoicing, never raised. Customers who refuse partial invoices get one invoice for the whole order.
- Desktop first. Phones are not a target, but nothing may be cut off or unreachable on a narrow screen.
- Existing stack: React, Mantine, TanStack Query, React Router. Everything ships with the app: no CDN, no inline scripts.
- Out of scope: PDF invoices, e-mail, GST, payments, credit notes.

## Evidence on Hand

The demo dataset (`data/seed/`, `data/demo/`) holds 11 sales orders for fictional customers: ₹17,41,806.00 billable on 7 orders, ₹11,93,800.00 held, ₹3,46,503.00 invoiced this month. The old spreadsheet over-bills ₹2,18,800.00 and misses ₹3,34,000.00. There are no testimonials, logos or usage statistics; don't invent any.

## Product Principles

1. **The answer first, the proof one click away.** Lead with what can be invoiced; keep the trace within reach.
2. **Never hide a held rupee.** A hold is shown with its amount, its reason and who acts next.
3. **Say it in plain words.** The server's explanations are shown as written, not shortened into codes.
4. **Make the unsafe thing impossible, and say why.** A disabled action explains itself.
5. **Speak the spreadsheet's language.** People who think in rows and columns should feel at home on the first morning.

## Accessibility & Inclusion

Target WCAG 2.2 AA. Everything works with the keyboard alone; a status never depends on colour alone; reduced motion is respected.
