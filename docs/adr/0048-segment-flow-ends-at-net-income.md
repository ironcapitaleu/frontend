# ADR 0048: End the Segment Flow at the Net Income, on Segments

| Field | Value |
| ----- | ----- |
| Date | 2026-12-22 |
| Decided by | The project lead chose the net income and the label places. The agent of STA-716 chose the rest |
| Ticket | [STA-716](https://linear.app/state-machine/issue/STA-716), accessed 2026-12-22 |

## Context

STA-716 asks for two Sankey charts of a company: the income statement, and the segments that add
up to the revenue. It leaves open where they sit and what a company with one segment shows. Its
text runs the segment chart on to the net income. A comment of 2026-12-06 on the ticket asks for
the revenue and the operating income, also inside the parts of a segment.

The segments of a company file do not always add up to its revenue. In the six gold fixtures, for
the fiscal years that hold segments:

| Company and axis | Segments less revenue | Cause |
| ---------------- | --------------------- | ----- |
| Alphabet, business | −$2.0B to +$0.2B | Hedging gains and losses that no segment holds |
| Alphabet, geographic | −$0.2B to +$0.1B | The same hedging gains and losses |
| Meta, geographic | +$49.8B to +$74.8B | "US & Canada" holds "United States" |
| All others | $0 | |

The products can add up to less because the file misses one. The live file of Amazon, read on
2026-12-22, holds no "Online Stores" for FY2025. Its other products leave $269.3B of $716.9B open.

The files hold a cost of revenue, a gross profit, and an operating income for each of these years.
A segment holds a revenue, and on the business axis an operating income. No file holds the cost of
revenue of a segment.

## Assumptions

- The segments of a file are few enough to read as sources. ADR 0016 folds them to five.
- Most companies report two or more segments, products, or regions. If most reports hold one, the
  place of the card is open again.

## Decision

1. **The segment flow is card 3.5 on Segments,** after the four cards that split the same revenue.
   It follows the switch of the tab and the parts view.
2. **The flow ends at the net income.** The operating income pays the income tax and the other
   expenses, and other income joins it. Other income is the net income plus the tax less the
   operating income, so it holds each line between them. The parts of one segment end at the
   operating income of the segment, because no file holds more.
3. **One node balances the flow, and its name says which way.** When the segments add up to less
   than the revenue, a source "Unassigned revenue" holds the rest. When they add up to more, "Other
   and eliminations" takes flow from each segment in proportion to the revenue of the segment. A
   note names the difference in both cases.
4. **A loss is a source.** An operating loss flows into the expenses that it pays for, and a net
   loss into the operating loss, the tax, and the other expenses, so no link is negative. An
   operating income above the gross profit takes the rest from a source "Other operating income".
   Snowflake in FY2026 shows a loss.
5. **A year with fewer than two parts shows the reason,** and names the other views of the tab that
   have a flow. The card stays, so the numbers of the cards do not change between companies.
6. **A flow under 3 px draws 3 px, and a note says so.** This applies the rule of ADR 0039 to a
   chart with no value axis.
7. **On a phone, the revenue splits into costs, expenses, and operating income at once.** The gross
   profit adds a fifth column, and five columns of labels do not fit in 390 px.
8. **The labels of the inner nodes sit above or below them.** The labels of the first and the last
   column sit beside them. On a phone, the first column has its labels above too.
9. **The flow has its own layout, in about 300 lines with no new package.** The `Sankey` of Recharts
   3.11.3 puts each source in the first column, so other income crosses the whole chart to reach the
   net income. It also keeps no room for a label above a node.
10. **Profits are `positive`, from the gross profit to the net income.** Costs stay gray, because
    `negative` marks a loss.

## Options Considered

| Option | Why it lost |
| ------ | ----------- |
| **The segment flow on Segments, to the net income (chosen)** | |
| The segment flow on Segments, to the operating income | The reader does not see what the company keeps |
| The `Sankey` of Recharts for the layout | It has no setting for the column of a node |
| The segment flow on Financials | It parts the chart from the switch and the parts view that it follows |
| The segment operating income as links from each segment | No file holds the costs of a segment by line, and the segments leave out costs of the company as a whole |
| Scale the segments to the revenue, with no balancing node | The labels then show amounts that no filing holds |
| Hide the card when the year has one segment | The reader gets no reason, and the card appears and disappears between years |

## Consequences

- Every amount on a node comes from the file or is a sum or a difference of amounts of the file. A
  link from a segment to "Other and eliminations" is a proportion, not a reported amount.
- "Other income" is a difference of three lines, so it can hold discontinued operations as well as
  interest. Card 2.3 shows these apart, as "Other items". When a year holds such items, the node is
  "Other income and items" or "Other expenses and items", so one name never stands for two amounts
  on the page.
- A product that the file misses shows as "Unassigned revenue". The chart does not guess its name.
- The proportion is wrong in detail for Meta, where the overlap belongs to one segment. The note
  under the chart says that the segments add up to more than the revenue.
- `FlowChart` knows nothing of segments, so an income statement flow can reuse it.

## Open Questions

- Whether a second flow, of the income statement alone, still adds anything. This flow holds the
  lines of card 2.3 but for two splits: that of the operating expenses, and "Other items". STA-716
  stays open for it.

## Sources

- The sums of the table: `src/test/fixtures/company/gold-company-files.ts`, read on 2026-12-22.
- The products of Amazon: [the company file of Amazon](https://arkadic.dev/data/companies/0001018724.json),
  accessed 2026-12-22.
- The columns of a source: `getNodesTree` in `recharts/es6/chart/Sankey.js` of Recharts 3.11.3.
