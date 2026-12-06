# ADR 0019: Free Cash Flow Against an Amount Draws as Lines

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-06 ([STA-754 comment `2cca783f`](https://linear.app/state-machine/issue/STA-754#comment-2cca783f), accessed 2026-12-06) |
| Date | 2026-12-06 |
| Deciders | The project lead |
| Ticket | [STA-754](https://linear.app/state-machine/issue/STA-754) (accessed 2026-12-06) |

## Context

The cash flow of the Financials tab shows card 2.3, which sets free cash flow against one other
measure over time: net income, capital expenditures, long-term debt, the free cash flow margin,
or free cash flow minus share-based compensation. All but the margin are amounts in the currency
of the file.

The chart rules of the design language say that an amount per period draws as a bar on a chart of
one company, and that a level over time, such as a margin, draws as a line. Side by Side already
draws amounts as lines. Under the bar rule, card 2.3 draws two bars per period.

The project lead asked in the chat of the session on 2026-12-06 whether line charts make sense for
free cash flow over the years, and approved a mockup with lines.

Terms:

- **Comparison**: the measure that card 2.3 sets free cash flow against.

## Decision

1. **Card 2.3 draws free cash flow and the amount it is set against as two lines on one dollar
   axis.** Each line follows the line rules of the design language: 2 px, straight segments,
   a hollow marker on a derived quarter.
2. **The margin stays a single line in percent**, as the rule for a level already says.
3. **Every other chart of one company keeps the bar rule for amounts.** Card 2.1 of Financials
   draws the three roll-ups of the cash flow as bars.

## Options Considered

Measured on 2026-12-06 on the gold file of Apple (`0000320193.json`) at commit `9ec807a`, at a
window width of 1280 px, where card 2.3 takes one of two columns.

| Option | Marks for 20 quarters | Reads the gap between the two measures |
| ------ | --------------------- | -------------------------------------- |
| **A (chosen): two lines** | 2 lines, 40 points | As the distance between the lines |
| B: paired bars | 40 bars | As the difference of two bar heights per period |

- A shows the trend of the gap, such as free cash flow overtaking net income, in one shape.
- B follows the current rule, but 40 bars in one column of the card leave about 12 px per bar,
  and the trend of the gap reads only bar by bar.

## Consequences

- The design language gains a named exception to "an amount per period is a bar", for card 2.3
  only.
- A reported zero draws as a point on the zero line, not as the 1 px bar mark.
- The card holds no second value axis. The ratio of the comparison is a figure above the chart.
- Another card that wants lines for amounts needs its own decision.

## Open Questions

- Card 1.4 of Overview draws free cash flow against shareholder returns as bars. If readers find
  the two forms inconsistent, the lead decides whether card 1.4 follows this ADR.

## Sources

- The gold file of Apple, `src/test/fixtures/company/0000320193.json` at commit `9ec807a`: 13
  fiscal years and 51 quarters of cash flow lines.
- The session chat of 2026-12-06: the lead's question on line charts and the approval of the
  mockup. The acceptance quotes the question and the answer in
  ([STA-754 comment `2cca783f`](https://linear.app/state-machine/issue/STA-754#comment-2cca783f),
  accessed 2026-12-06).
