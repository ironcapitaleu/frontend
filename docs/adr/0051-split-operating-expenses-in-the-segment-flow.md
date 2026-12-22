# ADR 0051: Split the Operating Expenses in the Segment Flow, With No Separate Income Statement Flow

| Field | Value |
| ----- | ----- |
| Date | 2026-12-22 |
| Decided by | The project lead chose the option from drawn alternatives. The agent of STA-716 chose the rules of the split |
| Ticket | [STA-716](https://linear.app/state-machine/issue/STA-716), accessed 2026-12-22 |

## Context

STA-716 asks for two Sankey charts, one of the segments and one of the income statement.
[ADR 0048](./0048-segment-flow-ends-at-net-income.md) runs the segment flow, card 3.5, on to the
net income. It leaves open whether a flow of the income statement alone still adds anything. The
flow lacks one split of the ticket: that of the operating expenses into R&D, SG&A, and the rest.

Card 2.3 on Financials, "Revenue to Net Income", draws the income statement of each company as
bars, with a row for R&D and a row for "SG&A and other".

The six gold fixtures hold these lines in the fiscal years that also hold a revenue, a cost of
revenue, and an operating income:

| Company | R&D | SG&A | Rest after both |
| ------- | --- | ---- | --------------- |
| Apple | Yes | Yes | $0 |
| NVIDIA | Yes | Yes | $0, and up to $1.4B in two years |
| Alphabet, Meta, Microsoft | Yes | No | $2.7B to $50.2B |
| Amazon | No | No | All of the expenses |

In none of these years do the two lines hold more than the operating expenses.

## Assumptions

- Most readers of the income statement as a flow also want the segments. If not, the flow of the
  income statement alone is open again.
- A company without a segment flow is served by card 2.3, which needs no segments.

## Decision

1. **The operating expenses of card 3.5 split into R&D, SG&A, and the rest.** The three nodes sit in
   the last column.
2. **The page has no separate flow of the income statement.** Card 2.3 stays as bars.
3. **The name of the rest says what it holds.** Without an SG&A line, it is "SG&A and other", the name
   on card 2.3. With one, it is "Other operating expenses".
4. **The expenses stay one node when no split adds up:** the file holds neither line, a line is
   negative, or both hold more than the expenses.

## Options Considered

The project lead compared drawings of each option with the figures of Apple.

| Option | Why it lost |
| ------ | ----------- |
| **The split on card 3.5 (chosen)** | |
| A new full-width flow on Financials | It repeats the amounts of card 2.3 on the same tab |
| A switch between bars and a flow on card 2.3 | The flow gets half the width. It can still follow later |
| No split, and no new chart | No flow shows what the operating expenses hold |

## Consequences

- One chart shows the way from the segments to the net income with each line of card 2.3, but for
  "Other items", which ADR 0048 keeps in other income and other expenses.
- A company with fewer than two segments, regions, or products sees no flow. It sees the same lines
  as bars.
- The operating expenses of Amazon stay one node, because its file holds neither line.
- The operating income view of card 3.5
  ([ADR 0050](./0050-operating-income-flow-by-segment.md)) starts after the expenses, so it shows no
  split.

## Open Questions

- Whether companies without segments need a flow. A switch on card 2.3 answers it, if readers ask.

## Sources

- The table of the lines: `src/test/fixtures/company/gold-company-files.ts`, read on 2026-12-22.
