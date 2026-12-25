# ADR 0022: The Parts of One Whole at One Date as a Ring

| Field | Value |
| ----- | ----- |
| Status | Accepted by the lead on 2026-12-06 ([STA-803 comment `80db9c1f`](https://linear.app/state-machine/issue/STA-803#comment-80db9c1f), accessed 2026-12-06) |
| Date | 2026-12-06 |
| Deciders | The lead |
| Ticket | [STA-803](https://linear.app/state-machine/issue/STA-803) (accessed 2026-12-06) |

## Context

The lead asked for the liabilities and the equity of a company on Capital structure, with a click
that opens the parts of each side. On 2026-12-06 the lead compared three forms on a design canvas
built from the Apple file: bars per fiscal year end (A), a ring for one fiscal year end (B), and a
treemap (C). The lead picked A and B, both on the tab.

The chart rules of DESIGN.md §3 knew no ring. Every amount of one company was a bar or a line.

Equity and two of its parts can be negative. In the Apple file, the retained earnings are −$19.2B
and the other comprehensive income is −$7.2B at the end of FY2024. A ring cannot draw a negative
slice.

## Decision

1. **The parts of one whole at one date can be a ring,** beside the bars of the same parts over
   time. Card 5.4 is the first. A ring never stands in for the bars.
2. **The whole stands in the hole, and a legend lists each part and its value.**
3. **A part at or below zero draws no slice.** Its swatch in the legend is hollow, and the legend
   keeps its value with a true minus. The card adds no sentence about it.
4. **The bars keep [ADR 0010](./0010-stack-only-parts-that-cannot-be-negative.md).** The
   liabilities stack. The total and the equity draw side by side.

## Amendment 1: The Legend Leaves Out a Part of Zero or With No Value

Date: 2026-12-25.

[ADR 0082](./0082-a-legend-names-only-what-the-chart-draws.md) changes decisions 2 and 3. The
legend lists a part only if its value is above or below zero. A part below zero keeps its hollow
swatch and its value. If the listed parts do not add up to the whole, a line under the legend names
the parts with no value.

## Options Considered

Read on 2026-12-06 from `src/test/fixtures/company/0000320193.json` (Apple, FY2021 to FY2026).

| Option | Shares of one year at a glance | Change over the years | Negative part |
| ------ | ------------------------------ | --------------------- | ------------- |
| **Bars and a ring (chosen)** | Yes, in the ring | Yes, in the bars | Bars draw it below zero. The ring lists it in the legend only |
| Bars only | No, a reader compares heights | Yes | Drawn below zero |
| Ring only | Yes | No, one year at a time | Lost from the ring |

- **Bars and a ring** gives each question its own chart. The ring reads the mix of one year, and
  the bars read the trend.
- **Bars only** follows the rules of DESIGN.md §3 without a change, but the lead asked for the
  mix of one year too.
- **Ring only** hides the trend and drops negative parts from the drawing.

## Consequences

- DESIGN.md §3 "Form" holds the ring as a form for the parts of one date.
- When a part is negative, the slices of a ring add up to more than the whole in the hole. The
  legend shows the negative part, and the bars of card 5.3 draw it below zero.
- `PartsDonut` in `src/components/company/` draws the ring. A later card of parts at one date
  uses it.

## Sources

- The answer of the lead in the session of STA-803 on 2026-12-06: "Can we have A and B?"
- Apple balance sheet lines: `src/test/fixtures/company/0000320193.json`, `RetainedEarnings` and
  `AccumulatedOtherComprehensiveIncome` for the year that ends on 2024-09-28.
