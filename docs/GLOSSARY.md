# Billwise

Billwise decides, for the reseller Meridian Lab Supply, which shipped quantities on each **Sales order** may be invoiced right now, and why every other quantity can't be.

## Parties

**Customer**:
A public institution that buys from Meridian and pays its **Invoices**.
_Avoid_: Client, account, buyer

**Supplier**:
A wholesaler that ships directly to a **Customer** on Meridian's behalf and reports what it shipped in **Shipment files**.
_Avoid_: Vendor, distributor

**Billing contact**:
The person at a **Customer** who receives **Invoices**. A Customer may have none.
_Avoid_: AP contact

**Billing policy**:
The structured rules a **Customer** sets for invoicing: whether partial invoices are allowed, and payment terms.
_Avoid_: Billing notes (free text, not the policy), customer settings

## Orders

**Sales order (SO)**:
An order a **Customer** placed with Meridian, made of **SO lines**.
_Avoid_: Order (alone), customer order

**SO line**:
One part, quantity, unit and unit price on a **Sales order**; either open or cancelled.
_Avoid_: Order item

**Customer PO reference**:
The **Customer**'s own number for a **Sales order**, quoted on every **Invoice**.
_Avoid_: Customer PO, PO (ambiguous with **Purchase order**)

**Purchase order (PO)**:
An order Meridian placed with a **Supplier**, made of **PO lines**.
_Avoid_: Supplier order

**PO line**:
One line of a **Purchase order**; each points to exactly one **SO line**.

**Active line**:
An **SO line** that is not cancelled.

## Shipments

**Shipment file**:
One CSV a **Supplier** sends, listing what it shipped; identified by its content, so the same file twice is one file.
_Avoid_: Upload, feed, report

**Shipment line**:
One row of a **Shipment file**: a quantity of a part, in a unit, shipped against one **PO line**.
_Avoid_: Shipment row, shipment

**Duplicate shipment line**:
A **Shipment line** that repeats an earlier one (same supplier, tracking, PO line, part, quantity and ship date) under a new shipment id; kept for the record but never counted. Earlier means uploaded earlier, whatever the file dates; on a past **As-of date**, only **Shipment files** dated on or before it are compared.
_Avoid_: Resend, double

**Unmatched shipment line**:
A **Shipment line** that points to a **PO line** that doesn't exist, or that belongs to another supplier.

**Counted shipment line**:
A **Shipment line** that is matched and not a **Duplicate shipment line**; only these can make anything **Billable**.

**Substitute**:
A part shipped in place of the ordered part on an **SO line**.

**Substitution approval**:
The **Customer**'s recorded consent to a specific **Substitute** on a specific **SO line**; it can be revoked.

**Unit conversion**:
A rule turning one unit into another (e.g. 1 BX = 10 EA), either for one part or for any part.

## Billing

**Billable quantity**:
The quantity on an **SO line** that may be invoiced right now.
_Avoid_: Ready qty, invoiceable

**Line status**:
The single state of an **SO line**, chosen by a fixed precedence (e.g. `BILLABLE`, `HELD_CUSTOMER_POLICY`, `INVOICED`).
_Avoid_: Reason code (a different thing)

**Hold**:
A quantity on an **SO line** that is shipped but can't be invoiced, with a code, a unit, an amount, an explanation and an **Owner** (e.g. `SUBSTITUTION_UNAPPROVED`). Quantities in different units are separate holds.
_Avoid_: Blocker, block

**Flag**:
A piece of information about an **SO line** that holds nothing back (e.g. `UOM_CONVERTED`, `OVER_SHIPPED`).

**Warning**:
A piece of information about a whole **Sales order** that holds nothing back (e.g. `MISSING_BILLING_CONTACT`).

**Owner**:
The role who must act next on a **Hold**.

**Explanation**:
The plain-language sentence that says why a **Hold** or **Flag** exists and what happens next.

**Complete order**:
A **Sales order** where every **Active line** has shipped at least its ordered quantity; required before a no-partial **Customer** can be invoiced.

**Over-shipment**:
**Counted shipment lines** that exceed the ordered quantity on an **SO line**; the excess is never billable.

## Invoices

**Invoice**:
A bill Meridian sends a **Customer** for **Billable quantities** of one **Sales order**, numbered in strict sequence. It keeps the details it was sent with, even if the **Sales order** or **Customer** changes later.
_Avoid_: Bill

**Invoice preview**:
The proposed **Invoice** shown before creation; quantities may be lowered, never raised.

**Idempotency key**:
The token a client sends with an **Invoice** request so a retry returns the same **Invoice** instead of a second one.

## Legacy comparison

**Legacy sheet**:
Neha's old spreadsheet of "billable now" per **Sales order**, frozen at its **As-of date**.
_Avoid_: Old sheet, spreadsheet

**As-of date**:
The date the **Legacy sheet** was taken; Billwise is compared using only data dated on or before it.

**Over-billing risk**:
Amount the **Legacy sheet** bills that Billwise does not, because it would be rejected (duplicate counted, cancelled line, unapproved **Substitute**).

**Missed revenue**:
Amount Billwise bills that the **Legacy sheet** leaves out (unit not converted, approved **Substitute** missed).

**Unexplained difference**:
The part of a per-order gap that no known cause accounts for; always shown, never hidden.

## Exceptions

**Exception**:
A supplier-side problem purchasing must act on (e.g. cancelled-but-shipped, **Unmatched shipment line**), derived from current data.
_Avoid_: Issue, alert

**Acknowledgement**:
A note that an **Exception** was handled; the **Exception** stays visible under Handled.
_Avoid_: Resolve, dismiss

## Audit

**Audit event**:
The record of one change a user made: who, when, and what it was before and after. Written together with the change, and never edited or removed.
_Avoid_: Activity, history entry

**Audit log**:
All **Audit events**, newest first. What a script loads, such as the demo data, is not in it.
_Avoid_: History (the list of imported **Shipment files**)
