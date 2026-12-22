# ADR 0050: Show the Operating Income of the Segments as a Second Flow

| Field | Value |
| ----- | ----- |
| Date | 2026-12-22 |
| Decided by | The project lead asked for the flow. The agent of STA-716 chose its form |
| Ticket | [STA-716](https://linear.app/state-machine/issue/STA-716), accessed 2026-12-22 |

## Context

Card 3.5 on Segments draws the revenue of the segments through to the net income
([ADR 0048](./0048-segment-flow-ends-at-net-income.md)). It shows one operating income for the
whole company, so a reader does not see which segment earns it. In FY2025, AWS holds $128.7B of the
$716.9B revenue of Amazon, and $45.6B of its $80.0B operating income. Card 3.2 shows the operating
income of each segment by year, but not how the segments add up to that of the company.

ADR 0048 rejected links from each segment to the operating income inside the revenue flow, because
no file holds the costs of a segment by line. A flow that starts at the operating income of each
segment needs no such costs.

The operating incomes of the business segments do not always add up to that of the company. In the
six gold fixtures, for the fiscal years that hold both:

| Company | Fiscal years | Segments less company |
| ------- | ------------ | --------------------- |
| Amazon, Meta | 18 | $0 |
| Alphabet | 11 | +$0.5B to +$16.8B |
| Apple | 12 | +$12.6B to +$54.4B |
| Microsoft | 12 | $0 to +$10.0B |
| NVIDIA | 12 | $0 to +$8.9B |

Segments also lose money. Reality Labs of Meta lost $19.2B in FY2025. No fixture holds an operating
income for a geographic segment, a product, or a part of a segment.

## Assumptions

- The operating incomes of the segments add up to that of the company, but for costs and income
  that the company books outside its segments. If a file misses a segment, the difference also
  holds that segment.
- A reader compares segments by their share of the profit, not by their margin. Card 3.4 shows the
  margins.

## Decision

1. **Card 3.5 holds both flows, with a switch above the chart.** "Revenue" is the default. The
   switch shows only when two parts of the view hold an operating income in one fiscal year.
2. **The segments that earn flow into a node "Segment profit".** It flows into the operating
   income, and from there the flow is that of ADR 0048.
3. **A segment with a loss is an outflow of the segment profit,** in the color of a loss. The
   profit of the other segments pays for it, so no link is negative.
4. **One node holds the difference to the company.** "Costs outside the segments" is an outflow.
   "Income outside the segments" is a source. A note names the amount.
5. **An operating loss of the company is a source,** as in ADR 0048. It pays for the losses and
   costs that the segment profit does not cover.
6. **Each share is a share of the segment profit.** The operating income can be smaller than the
   profit of one segment, so a share of it can exceed 100%.
7. **A year in which no segment earns shows the reason,** because the flow then has no profit to
   split.

## Options Considered

| Option | Why it lost |
| ------ | ----------- |
| **A switch on card 3.5 (chosen)** | |
| A sixth card, 3.6 | Two Sankey charts of the same year stack under each other, and each needs its own year picker |
| Operating income inside the revenue flow | No file holds the costs of a segment by line (ADR 0048) |
| A segment with a loss as a source on the left, as an operating loss is | The loss then looks like a part of the profit |
| Fold the losses into the costs outside the segments | The reader does not see which segment loses |

## Consequences

- A reader sees who earns the profit, who loses, and what the company books outside its segments.
- "Costs outside the segments" is a difference. The file does not say which costs it holds.
- A segment that turns from a loss to a profit moves from the right of the chart to the left
  between two years.
- The fold "Other" nets the profits and the losses of its segments.

## Open Questions

- Whether the operating expenses split into research, sales, and administration on the revenue
  flow. STA-716 stays open for it.

## Sources

- The sums of the table and the amounts of Amazon and Meta:
  `src/test/fixtures/company/gold-company-files.ts`, read on 2026-12-22.
