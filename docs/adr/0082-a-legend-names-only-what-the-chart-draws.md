# ADR 0082: A Legend Names Only What the Chart Draws

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The project lead asked in the chat that a legend never names something that the chart does not draw. The agent of the PR chose the rule for the tooltip, the colors, and the two exceptions |
| Ticket | None |

## Context

A chart of several series gave each series a legend entry, also a series with no value in any period
of the chart. The reader saw a name and a color, and found no mark. Berkshire Hathaway showed
"Gross margin" and "Operating margin" on the margin card, and drew neither.

The choice binds `PeriodBarChart`, `PeriodLineChart`, `PartsDonut`, and each later chart with a legend.

## Assumptions

- The "Data" table is the place where a reader learns that the file holds no value.
- Gold leaves a missing value empty and never writes it as zero.

## Decision

1. **A series with no value in the periods of the chart has no legend entry, no tooltip row, and no
   bar slot.** The chart component drops it, so no card needs its own rule.
2. **The other series keep their colors.** The color comes from the place among all series.
3. **If one of several series remains, the legend names it.** The title of such a card names the
   group, not the series. The entry is no toggle, because there is nothing to fade.
4. **A ring leaves out a part with no value or a value of zero.** It still lists a part below zero with
   a hollow swatch. The part changes the whole, so without it the listed parts do not add up.
5. **The readout strip of Side by Side keeps a company with no value, and says "no value".** The
   reader picked that company, so the strip answers for it.

## Options Considered

Measured on 2026-12-25 in the gold files of build `00219107`, on every sixth company file and
Berkshire Hathaway: 2,552 files. The script ran the card functions of the Overview, Segments, and
Capital structure tabs. In 1,781 files (70%), at least one annual chart had a series with no value next to a
series with values.

| Option | Entry without a mark | Rule for each card |
| ------ | -------------------- | ------------------ |
| **The chart drops the series (chosen)** | None | None |
| The legend alone drops the entry | None, but the tooltip still names the series and the bars keep an empty slot | None |
| Each card drops its series | One in each card that misses the rule | One |
| A muted entry that reads "no value" | Stays | None |

## Consequences

- A chart can show fewer series for one company than for another.
- The card "Cash and Investments Against Long-Term Debt" draws the cash alone if the file holds no debt.
  Its title still names the debt.
- A series that has values in the annual view and none in the quarterly view leaves the chart when
  the reader switches.

## Open Questions

- Whether a card whose title names a missing series needs a note.

## Sources

- The chat with the project lead, 2026-12-25.
- The gold release `releases/2026-12-25-00219107-9277-4495-bcb9-eab23a680f8f/gold.tar.gz`, read
  2026-12-25.
