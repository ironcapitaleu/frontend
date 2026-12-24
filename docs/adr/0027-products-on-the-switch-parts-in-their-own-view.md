# ADR 0027: Products on the Axis Switch, Parts of a Segment in Their Own View

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-09 ([STA-825 comment `400fc086`](https://linear.app/state-machine/issue/STA-825), accessed 2026-12-09) |
| Date | 2026-12-09 |
| Deciders | The project lead |
| Ticket | [STA-825](https://linear.app/state-machine/issue/STA-825) (accessed 2026-12-09) |

## Context

Schema version 3 of the company file adds two kinds of segment entry
([STA-824](https://linear.app/state-machine/issue/STA-824), accessed 2026-12-09):

- A **product** entry holds the revenue of one product, such as iPhone. It holds no operating
  income. Gold drops a product that sums other products, so the products of one year do not count
  revenue twice.
- A **part** entry, the axis `subsegment` of the file, holds a piece of one business segment, which
  its `parent_member` names. The parts of a segment sum to the segment, or to less.

Segments draws four cards for one axis at a time, and a switch above them picks the axis. The
choice binds the Segments tab and its stories, and the drilled view of a later PR of STA-825.

## Decision

1. **The switch gains a third option, "Product".** It draws the same four cards, titled by product.
   Cards 3.2 and 3.4 have no values on this axis, so a note under each says that companies report
   no operating income per product.
2. **The parts of a segment show in their own view.** On the Business axis, a segment with parts
   carries a "Parts ›" link. The link opens a view with charts of the parts of that one segment over
   time, and a link back. No card of the Business axis adds a part to its segment.

## Amendment 1: Card 3.3 Drops Empty Columns, and the Link Names the Business Lines

Date: 2026-12-24. Decided by: the project owner, in the chat of
[STA-1018](https://linear.app/state-machine/issue/STA-1018) (accessed 2026-12-24). The agent of STA-1018
chose the words of the link.

- **Reason:** in the gold release of 2026-12-24, 9,484 of 11,210 tables hold no operating income in the
  latest fiscal year, so two of their three figure columns were empty. The owner found "Parts ›" unclear.
- **Decision:** card 3.3 leaves out a figure column in which no row holds a value. The link names what it
  opens, such as "4 business lines ›". This replaces "Parts ›" in Decision 2 and the dimmed `—` under
  "Consequences". The parts keep their own view.
- **Consequence:** the table of one axis can have fewer columns than the table of another. The titles of
  the view say "Business Line".

## Options Considered

Drawn on a canvas of options on 2026-12-09, in the look of the Apple story of Segments.

| Option | New controls | Cards that change | PRs |
| ------ | ------------ | ----------------- | --- |
| **Products A, a third switch option (chosen)** | One switch option | None, the titles follow the axis | 1 |
| Products B, a card 3.5 on the Business axis | None | A fifth card under cards 3.1 to 3.4 | 1 |
| Parts A, indented rows under the segment in card 3.3 | None | Card 3.3 | 1 |
| **Parts B, a view per segment (chosen)** | A "Parts ›" link and a back link | None on the Business axis | 1 |
| Parts A and B, rows in the "Data" table and the view | Both of the above | The "Data" table of card 3.1 | 2 |

- Products A reuses the four cards and the switch. Products B adds a fifth card to every company
  with products and leaves its operating income and margin out.
- Parts B shows the parts over time, as charts. Parts A shows one year only. The mix of A and B
  makes the "Data" table hold values that its chart does not draw, against DESIGN.md §3.

## Consequences

- A company with products shows three switch options. A company with only products shows no
  switch, and the cards of the products.
- On the product axis, cards 3.2 and 3.4 show no values and carry the note. Card 3.3 shows a dimmed
  `—` for the operating income and the margin, and carries the same note.
- A product that a company files inside one segment, such as at Alphabet, shows in the flat list
  of products. The page does not group products by segment.

## Open Questions

- The look of the "Parts ›" link and of the view of the parts. The PR that builds the view settles
  them in DESIGN.md §8.

## Sources

- The decision of the lead in the chat of STA-825 on 2026-12-09, recorded in the
  [STA-825 comment](https://linear.app/state-machine/issue/STA-825) (accessed 2026-12-09).
- The canvas of options, [Segments Tab Options](https://claude.ai/artifact/5HqH8Tt2aiu1a9y5Pbqaz3)
  (accessed 2026-12-09).
