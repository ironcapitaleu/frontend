# ADR 0059: The Flow of a Bank and an Insurer Starts at the Revenue Sources, and Each Gap Has a Node

| Field | Value |
| ----- | ----- |
| Date | 2026-12-24 |
| Decided by | The project lead asked for the flow of a bank and an insurer, and for a switch between segments and sources. The agent of STA-1006 chose the rest |
| Ticket | [STA-1006](https://linear.app/state-machine/issue/STA-1006), accessed 2026-12-24 |

## Context

Card 3.5 on Segments draws the revenue of the segments through the cost of revenue and the operating
income ([ADR 0048](./0048-segment-flow-ends-at-net-income.md)). Most banks and insurers report
neither line. The chart then shows a revenue and no way to the net income.

The gold release `fae0a591` of 2026-12-24 holds 940 banks and 217 insurers. This is what the card
finds in their files:

| Companies | No segments | Segments, but no flow in their latest year | A flow from the segments |
| --------- | ----------- | ---------------------------------------- | ------------------------ |
| Banks | 713 | 53 | 174 |
| Insurers | 110 | 17 | 90 |

In 48 of the files with a flow, the segments end before the latest fiscal year.

Of the 823 companies with no segments, 556 hold a revenue and one of its sources. 260 hold no annual
period, and 7 hold no positive revenue or no source.

Their lines do not always add up. Across the 6,526 fiscal years that this chart can draw:

| Case | Fiscal years |
| ---- | ------------ |
| The file holds no income before tax, but the net income and the income tax | 1,015 |
| The bank releases a part of its allowance, so the provision is below zero | 717 |
| The year ends with a loss before tax | 507 |
| The named costs hold more than the revenue less the income before tax | 322 |
| The named costs hold less than that | 314 |
| The named sources hold more than the revenue | 285 |

## Assumptions

- A reader of a bank without segments still wants the flow. If few open the Segments tab of such a
  bank, the place of the card is open again.
- The net income plus the income tax is the income before tax. This is wrong for a year with
  discontinued operations and no income before tax in the file.

## Decision

1. **A bank and an insurer have their own flow on card 3.5.** The template of the company file
   selects it. Each other company keeps the flow of ADR 0048.
2. **A switch selects the segments or the revenue sources.** The card opens with the segments, and
   with the sources if the latest fiscal year draws no segments.
3. **A company with no segments shows the card.** It is the only card of the tab then.
4. **Each difference between the lines gets its own node:** "Other revenue", "Other revenue losses",
   "Other income", "Other expenses", or "Other items". So the flow balances at each node.
5. **The chart computes a missing income before tax,** and a note says so. It also computes a missing net
   interest income, with its own note in the view of the sources.
6. **A revenue before the interest expense keeps its amount.** The interest expense is then a cost.
7. **On a phone, a bank starts at its net interest income.** The interest income adds a fifth column,
   and ADR 0048 allows four in 390 px.

## Options Considered

| Option | Why it lost |
| ------ | ----------- |
| **A switch on card 3.5 (chosen)** | |
| A new card on Financials | Two flows of one fiscal year then sit on two tabs, each with its own year picker |
| The revenue sources alone | A bank with segments loses the view that each other company has |
| No chart when the lines do not add up | About one in ten years has a gap in its costs, and the reader gets no reason |
| Scale the lines to the revenue | The labels then show amounts that no filing holds |

## Consequences

- 556 banks and insurers without segments show a chart on the Segments tab. The other 267 show only
  the line that says so.
- A wrong line in the file shows as a large "Other" node. The chart does not hide it.
- The right side reads its lines by name, not from `layouts.json`, because a layout does not say
  which rows join and which split.

## Sources

- The counts: the company files of the gold release `2026-12-24-fae0a591`, read on 2026-12-24.
