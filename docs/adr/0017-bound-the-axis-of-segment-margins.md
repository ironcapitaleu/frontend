# ADR 0017: Bound the Axis of Segment Margins at −100% and 100%

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-05 ([STA-751 comment `16ddf917`](https://linear.app/state-machine/issue/STA-751#comment-16ddf917), accessed 2026-12-05) |
| Date | 2026-12-05 |
| Deciders | The project lead |
| Ticket | [STA-751](https://linear.app/state-machine/issue/STA-751) (accessed 2026-12-05) |

## Context

Card 3.4 of the company page draws the operating margin of each segment as a line, on one value
axis. A segment with little revenue and a large loss has a margin far below the others. The value
axis then spans that margin, and every other line sits flat near 0%.

The review of [ironcapitaleu/frontend#454](https://github.com/ironcapitaleu/frontend/pull/454)
(accessed 2026-12-05) found card 3.4 unreadable for Meta and Alphabet. The project lead chose a
bounded axis in the session of STA-751 on 2026-12-05.

The choice binds `PeriodLineChart`, which every line chart of one company uses, and each later
chart of margins that turns to the same fix.

## Decision

1. **Card 3.4 draws margins to scale between −100% and 100%.** A margin below −100% means that the
   losses of the segment exceed its revenue.
2. **A value past a bound draws on the bound,** with a triangle in the series color that points
   past it. The legend names the bound, such as "Below −100%".
3. **The tooltip, the end label, and the "Data" table keep the value,** so no figure is lost.
4. **`PeriodLineChart` takes the bounds as an option.** A chart without bounds draws every value to
   scale.

## Options Considered

Read on 2026-12-05 from `src/test/fixtures/company/` at commit `765a352`.

| Option | Axis of Meta's card 3.4 | Height of the plot that Family of Apps spans | Charts per card |
| ------ | ----------------------- | ------------------------------------------- | --------------- |
| **A, bound at ±100% (chosen)** | −100% to 100% | 8%, 37.3% to 53.7% over a 200-point axis | 1 |
| B, true scale | −1000% to 500% | 1%, the same values over a 1500-point axis | 1 |
| C, small multiples | per segment | its own scale | 1 per segment |
| D, a log-like scale | not linear | not linear | 1 |

- **A** shows the trend of each profitable segment and still marks each deep loss.
- **B** hides the trend of every profitable segment, as the review found.
- **C** turns one card into many charts. A card of the company page holds one chart.
- **D** reads wrong for most readers of financial charts, since equal steps show unequal changes.

Meta's Reality Labs ranges from −448.2% (FY2021) to −898.8% (FY2019), and Alphabet's Other Bets
from −268.2% (FY2023) to −951.7% (FY2016). Every one of these margins is past −100%.

## Consequences

- The depth of a loss past −100% reads from the tooltip, the end label, and the "Data" table, not
  from the plot.
- A line that stays past a bound draws flat on the bound. The triangles and the legend entry mark
  it as off the scale.
- A margin above 100% is rare, since the operating income of a segment seldom exceeds its revenue.
  The upper bound draws it the same way.

## Open Questions

- Card 1.2 (Margins) has no bounds. A company whose net margin passes −100% reopens the decision
  for card 1.2.

## Sources

- The choice of the project lead in the session of STA-751 on 2026-12-05.
- Reality Labs and Other Bets: the `segments` block of `src/test/fixtures/company/0001326801.json`
  and `0001652044.json` at commit `765a352`.
- The finding of the review on 2026-12-05
  ([ironcapitaleu/frontend#454 comment](https://github.com/ironcapitaleu/frontend/pull/454#issuecomment-7447136557),
  accessed 2026-12-05).
