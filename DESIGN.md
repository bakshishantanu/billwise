---
name: Billwise
description: One amount you can trust, set the way a bank cheque sets it
colors:
  cheque-ink: "#10363d"
  ink-strong: "#10292e"
  ink-tint: "#dfeae7"
  ground: "#f5f8f7"
  paper: "#ffffff"
  rule: "#c3d2cd"
  hairline: "#eaf0ee"
  control: "#7c918c"
  quiet-text: "#567069"
  tint-rose: "#f0c4bc"
  tint-gold: "#e9d7a3"
  tint-mint: "#a9d6c6"
  ready: "#1f8a63"
  hold: "#c4552d"
  hold-text: "#8f3a1b"
  hold-soft: "#fbebe6"
  warning: "#b98a14"
  warning-text: "#6e5108"
  warning-soft: "#faf2dc"
  moving: "#3a6ea5"
  error-text: "#7f1c25"
  error-soft: "#fdeeee"
typography:
  display:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.03em"
    fontFeature: "tnum, lnum"
  headline:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 650
    lineHeight: 1.25
  title:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 650
    lineHeight: 1.35
  body:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "tnum, lnum"
  label:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  sm: "4px"
  md: "8px"
  pill: "16px"
spacing:
  xs: "10px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.cheque-ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    height: "36px"
  button-default:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-strong}"
    rounded: "{rounded.md}"
    height: "36px"
  chip-hold:
    backgroundColor: "{colors.hold-soft}"
    textColor: "{colors.hold-text}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
  chip-warning:
    backgroundColor: "{colors.warning-soft}"
    textColor: "{colors.warning-text}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-strong}"
    rounded: "{rounded.md}"
    height: "36px"
  menu-link-active:
    backgroundColor: "{colors.ink-tint}"
    textColor: "{colors.cheque-ink}"
    rounded: "{rounded.md}"
---

# Design System: Billwise

## Overview

**Creative North Star: "The Bank Cheque"**

A cheque is the most trusted way to write an amount on paper: in figures, then in words, on fine lines that are hard to fake. Billwise borrows that for the one thing it promises, an amount that can be invoiced without it coming back. Everything else stays quiet: white paper, dark ink, thin rules, and tables people can read all morning.

The screens are used in a bright office, on a desktop, by people who think in rows and columns. They are light, dense where the data is dense, and calm everywhere else. There is no row of equal number cards: one amount leads, and what is held back stands beside it with its reasons.

**Key Characteristics:**
- One leading amount, in figures and in words, on cheque lines.
- Ruled lists and tables instead of boxes.
- Status is a small shaped mark plus words, never colour alone.
- One font, with digits of equal width.
- No shadows on the page.

## Colors

Ink on paper, with a trace of green in every grey, and three print tints that appear only as fine lines.

### Primary
- **Cheque ink** (#10363d): main buttons, the product name, the current menu entry, focus.

### Secondary
- **Ready green** (#1f8a63): the mark for "Ready to bill", and nothing else.
- **Hold rust** (#c4552d; text #8f3a1b on #fbebe6): money that is shipped but held, with its reason.
- **Warning gold** (#b98a14; text #6e5108 on #faf2dc): something to know that holds nothing back, and orders waiting on a supplier.
- **Moving blue** (#3a6ea5): partly shipped.
- **Error red** (#7f1c25 on #fdeeee): something went wrong. Never used for a hold.

### Tertiary
- **Rose, gold, mint** (#f0c4bc, #e9d7a3, #a9d6c6): the cheque lines, as 0.9 px strokes, from left to right.

### Neutral
- **Paper** (#ffffff) for the page; **Ground** (#f5f8f7) for the menu and the sign-in page.
- **Strong ink** (#10292e) for text; **Quiet text** (#567069) for second lines, headings of columns and zero amounts (5.3:1 on paper).
- **Rule** (#c3d2cd) under table headings and around the cheque; **Hairline** (#eaf0ee) between rows.
- **Control** (#7c918c): the edge of everything people fill in: inputs, checkboxes, the place to drop files. Darker than a rule, because the edge is all that shows where to click (3.3:1 on paper).

### Named Rules
**The Vouched Amount Rule.** Cheque lines appear only behind an amount Billwise says can be invoiced, and once as the watermark of the sign-in page. An amount that is held, or the old spreadsheet's, never gets them.

**The Quiet Zero Rule.** ₹0.00 is written out, in quiet text, so that real amounts stand out without any being hidden.

## Typography

**Display, Body and Label Font:** Figtree (variable, shipped with the app), falling back to the system's sans-serif. Friendly, open figures; it has the ₹ sign and equal-width digits, which are switched on everywhere.

### Hierarchy
- **Display** (600, 3.5rem, 1.1, −0.03em): the one leading amount. Its paise are set at 0.55 of the size.
- **Headline** (650, 1.625rem, 1.25): the page title.
- **Title** (650, 1.125rem, 1.35): a section.
- **Body** (400, 0.875rem, 1.45): tables, lists and forms. 600 for order numbers and billable amounts.
- **Label** (500, 0.8125rem, 1.4): column headings, chips and second lines.

### Named Rules
**The In Words Rule.** An amount that will be invoiced is followed by the same amount in words, Indian style: "Rupees seventeen lakh forty-one thousand eight hundred and six only".

## Layout

A menu of 220 px on the left, the page on white beside it with 24 px of padding. The leading amount takes the free width; the ruled list beside it is 360 px wide with a 32 px gap. Tables use the full width; amounts sit in right-hand columns, aligned right. Vertical rhythm is 20 px between blocks and 10 px inside table rows.

Below 1120 px the ruled list moves under the leading amount. Below 992 px the menu folds behind a button in a 52 px bar. Wide tables scroll inside their own box; the page itself never scrolls sideways. No scrollbar is shown anywhere: a table, a row of tabs or a list fades at the edge where it goes on. A sentence that belongs to a row stays in view while its table scrolls, and wraps to what is visible.

Long values wrap: a customer's name, a purchase order number, a part. Amounts, dates and counts never break or get cut; the table scrolls first.

## Elevation & Depth

Flat. Depth comes from rules and from the ground against paper. Only things that truly float (menus, windows) have Mantine's soft shadow.

## Motion

Few things move, but each is slow enough to be seen: a movement nobody notices is only code. What moves is `opacity`, `transform`, the edge of a clip, and the height of a row that opens. The speeds and curves are `--bw-` variables in the theme file.

| What | How | Why |
| --- | --- | --- |
| A button under the pointer | gives to 96% in 60 ms, comes back in 300 ms | it was pressed, however quick the click |
| The invoice window | rises 2rem from 96% and clear, 400 ms; leaves in 200 ms | it comes to the front |
| What opens under a table row | unrolls from the row and rolls back, 400 ms; the rows below slide along and the arrow turns | it belongs to that row |
| The list of a filter | unrolls from its field, solid, 280 ms; rolls up in 220 ms | it belongs to that field |
| A panel behind a button | unrolls from it and rolls up like the list of a filter, while its bars are drawn from the left, 800 ms; their amounts are there at once | it belongs to that button |
| The demo accounts | unroll under their button and roll back, 400 ms, while the arrow turns | they belong to that button |
| The menu of a narrow screen | slides in from its side and out again, 400 ms, while its button becomes a cross | it waits beside the page |
| The card of a file just brought in | unrolls where the list begins, 400 ms; its report fades in, 400 ms | the file was taken, then the wait is over |
| Another page | the old one clears in 120 ms, the new one rises 0.75rem into place, 320 ms; the mark in the menu slides to its link | it is the same desk with another sheet on it |
| A list that was filtered, sorted or turned to another page | the old rows clear in 120 ms and the new ones come in, 320 ms, under headings that stay where they are | it is the same list |
| The cheque lines | printed from left to right, 1.4 s, when an amount arrives that was waited for, but never in the invoice window, where they are simply there; from then on two ribbons of threads that drift without end, behind the sign-in form, the amount that can be invoiced and an invoice just made | the mark of money that can be invoiced |

**The Still Figures Rule.** An amount, date or count never counts up, slides or waits for a movement. The lines drift behind an amount, never through it.

**The Still Hands Rule.** Details, demo accounts and windows opened with the keyboard are simply there. The list of a filter unrolls for everyone, and takes keys from the start.

Every movement can be turned round halfway: a window that is closed while it opens goes back from where it is. People who ask their computer for less motion get none of this; only the loading bars go on fading, and the cheque lines are a still picture.

The threads are drawn 60 times a second at most, and not at all while they are out of sight: decoration may not keep a processor busy. They don't answer to the pointer: they are paper, not a control.

Nothing else moves either. No scrollbar takes up room, so a page that grows is never pushed sideways. A page opens at its top, and Back returns to where one was. Choosing in a list moves neither the words in it nor the page. Columns keep their width whatever rows they hold. Loading bars are as wide and as high as what will stand there, a window keeps its top edge when its content changes, and the stand-in font has the measurements of Figtree.

## Shapes

Corners of 8 px on inputs, buttons, the cheque and windows; 4 px on small parts; chips are pills. Borders are always 1 px and go all the way round. Status marks differ in shape as well as colour: a filled dot (ready, billed), a ring (waiting), a half-filled ring (partly shipped), a square (on hold), a dash (cancelled), a tilted red square (a file that failed).

## Components

### Cheque amount (signature)
The leading amount of a page: a label, the amount, the amount in words. Cheque lines at 12–18% strength under the text and full strength at the right edge, where nothing is written.

### Plain amount
The same figures and words, without the lines, for an amount nobody vouches for: the old spreadsheet's total beside Billwise's.

### Buttons
Cheque ink with white text for the one main action; white with a rule for the others; text only for quiet actions such as Sign out. 36 px high. Focus is a 2 px ink outline, 2 px away.

### Chips
Why goods are held (rust) or what to know (gold, with a triangle). Two or three words; the full sentence is on the order page. Also used for a row of a file: pale red when it was refused, grey when it was a copy and left out. Chips are not buttons.

### Tables
No box, no stripes. Quiet headings over a rule, hairlines between rows, a light ground under the pointer. A second fact about the same thing goes on a second, quiet line in the same cell. Sortable headings are buttons with an arrow; on amount columns the arrow stands on the left, so that the word ends where the figures do.

### Ruled list
Pairs of words and amounts, one per line, split by hairlines. Used where other products would use cards.

### Amount bars
One bar per name, largest first, all from the same line: the name and its count, the bar, the amount at the right. A bar is rows of ink dots, without an outline, like the print on a cheque; the chosen one is solid ink, on the ink tint, with a tick whose place is kept free. Everything is written out, so there is no axis and no legend, and a switch shows the same figures as a table. The whole row is a button. A list of more than about ten scrolls under its title and fades where it goes on; no name is left out. Not green: green stays the mark of a status.

### Panel behind a button
Something to look up now and then, such as the amount bars, waits behind a small button with an icon and no edge, at the right end of the filters, where nothing that is chosen moves it. It opens under the mouse and closes once the mouse has left both; a click, a tap or Enter keeps it open until the next one, Escape, or a click elsewhere.

### Facts
Short facts side by side, each under its quiet name, such as the customer's PO, the rep and the contact. They wrap; they are never put in boxes.

### Hold box
The one filled box inside a table: pale rust under the line it holds back. The reason, how much is held and who acts next on the first line; the server's sentence below.

### Trace
Where a line's figures come from, opened under the line: purchase order, shipments, invoices, joined by a thin thread with a ring for each step, on the ground colour. A shipment that was not counted is grey, with its quantity struck through.

### Notice
Something to know before going on: an icon and a sentence, on the ink tint, or on pale gold when it is a warning.

### Inputs
White, 1 px control edge, 8 px corners, 36 px high. In focus the edge turns to ink and is 2 px thick. A filter that is not set reads as a choice ("All customers"), not as a hint; a set one grows with the name that was chosen, as far as the line has room.

### Drop zone
A dashed control edge on the ground colour. Under the pointer or a dragged file it turns to the ink tint; the edge is solid while a file is over it.

### Navigation
Icon and word on the ground colour; the current page in ink on the ink tint. Each page names itself in the browser's tab ("Imports – Billwise"), and opening one moves the focus to its content. The first stop of the Tab key is a link past the menu.

### States
Loading: pale bars on the lines where the text will be, at the height of real rows. Empty: what is missing and what would fill it. Error: the server's own words and a Try again button, on pale red. A page past the end of a list says so and leads back to the first.

## Do's and Don'ts

### Do:
- **Do** lead a page with one amount, and put the money held back beside it.
- **Do** show the server's explanations word for word.
- **Do** write every amount with two decimals in Indian grouping, aligned right in tables, and group large counts the same way.
- **Do** use rules and space before reaching for a box.

### Don't:
- **Don't** use a row of equal number cards.
- **Don't** put cheque lines (#f0c4bc, #e9d7a3, #a9d6c6) behind held amounts or use them as fills.
- **Don't** use green for anything except "Ready to bill", or red for a hold.
- **Don't** add shadows to anything that lies on the page.
- **Don't** rely on colour alone: every status has words and its own shape.
