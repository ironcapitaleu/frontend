# ADR 0048: End the Segment Flow at the Operating Income, on Segments

| Field | Value |
| ----- | ----- |
| Date | 2026-12-22 |
| Decided by | The agent of STA-716 |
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
2. **The flow ends at the operating income.** Taxes, interest, and net income stay with the income
   statement.
3. **One node, "Other and eliminations", balances the flow.** When the segments add up to less than
   the revenue, it is a source. When they add up to more, it takes flow from each segment in
   proportion to the revenue of the segment, and a note names the difference.
4. **A loss is a source.** An operating loss flows into the expenses that it pays for, so no link is
   negative. An operating income above the gross profit takes the rest from a source "Other
   operating income". Both cases leave out the gross profit and put the cost of revenue on top,
   because the band of the source otherwise crosses them. Snowflake in FY2026 shows a loss.
5. **A year with fewer than two parts shows the reason,** and names the other views of the tab that
   have a flow. The card stays, so the numbers of the cards do not change between companies.
6. **A flow under 3 px draws 3 px, and a note says so.** This applies the rule of ADR 0039 to a
   chart with no value axis.
7. **On a phone, the revenue splits into costs, expenses, and operating income at once.** The gross
   profit adds a fourth column, and four columns of labels do not fit in 390 px.

## Options Considered

| Option | Why it lost |
| ------ | ----------- |
| **The segment flow on Segments, to the operating income (chosen)** | |
| The segment flow on Segments, to the net income | It repeats the income statement, and it adds two columns that a phone has no room for |
| The segment flow on Financials | It parts the chart from the switch and the parts view that it follows |
| The segment operating income as links from each segment | No file holds the costs of a segment by line, and the segments leave out costs of the company as a whole |
| Scale the segments to the revenue, with no balancing node | The labels then show amounts that no filing holds |
| Hide the card when the year has one segment | The reader gets no reason, and the card appears and disappears between years |

## Consequences

- Every amount on a node comes from the file or is the difference of two amounts of the file. A
  link from a segment to "Other and eliminations" is a proportion, not a reported amount.
- The proportion is wrong in detail for Meta, where the overlap belongs to one segment. The note
  under the chart says that the segments add up to more than the revenue.
- `FlowChart` knows nothing of segments, so an income statement flow can reuse
  it.

## Open Questions

- Whether an income statement flow ships next to card 2.3, which bridges the same lines. STA-716
  stays open for it.

## Sources

- The sums of the table: `src/test/fixtures/company/gold-company-files.ts`, read on 2026-12-22.
