# ADR 0039: Small Values Draw at a Floor

| Field | Value |
| ----- | ----- |
| Date | 2026-12-21 |
| Decided by | The project lead |
| Ticket | None |

## Context

A chart can hold values that differ by a factor of a thousand or more. On Capital Structure card
5.6, Berkshire Hathaway has 481,584 class A shares and 1,405,974,025 class B shares at
2026-09-30. Class A is 0.03% of the count. On a plot 256 px tall, its part of the stack is 0.09 px,
so the card shows class B alone. Segments, the balance sheet, and other stacks meet the same
problem with a small part.

The decision binds every bar chart and every stack of the product: `PeriodBarChart`,
`StatementChart`, and `MiniBarChart`.

Terms:

- **Floor**: the least height that a bar or a part of a stack draws, as a share of the plot height.
- **Raised mark**: a bar or a part that draws taller than its value because of the floor.

## Assumptions

- The plot of `PeriodBarChart` is 256 px tall and the plot of `StatementChart` 224 px, so a floor
  of 2% draws about 5 px, a mark a reader sees.
- A stack holds few parts. Card 5.6 folds the fifth class and later into one part, so the floors
  of all parts take at most 10% of a bar.

## Decision

1. **A value other than zero always draws a visible mark.** A bar, or a part of a stack, draws at
   least 2% of the plot height, the floor of `MIN_BAR_HEIGHT`. A single bar takes its floor within the
   room on its side of the zero line.
2. **The larger parts give the room** for a raised part, each in proportion to its excess over the
   floor. The bar keeps the height of its total, so the value axis stays true for the total. A
   part below the zero line, which ADR 0010 allows only as a fallback, takes its floor from the
   room below the line.
3. **Parts without the room share the total equally.** When the total of a bar is under the floor
   for each of its parts, the parts share the height of the total equally.
4. **A raised mark says so.** A line under the chart says "Small parts draw taller than their
   value". The mark takes no hatch, since the hatch means a derived value.
5. **The text keeps the true value.** The tooltip, the "Data" table, and a legend that lists the
   parts write the true value and share.
6. **A chart never uses a log scale or a second value axis** to fit a small value.

## Amendment 1: Parts Without the Room Rise Together

| Field | Value |
| ----- | ----- |
| Date | 2026-12-21 |
| Decided by | The agent of [frontend#649](https://github.com/ironcapitaleu/frontend/pull/649) (accessed 2026-12-21) |

**Reason.** Rule 3 shares the total of a side without the room. A lone part on a side, such as
one loss part, then keeps its own height, under the floor, and breaks rule 1. If rule 3 holds
for two or more parts and a lone part takes the floor, a larger side can draw shorter: with a
floor of 30, `[1000, -1]` draws the loss at 30, but `[1000, -1, -1]` draws the loss side at 2.

**Decision.** This replaces rule 3. When the larger parts of a side lack the room for the floors,
the parts of that side draw as one bar of one floor for each part, within the room on that side
of the zero line, and share its height equally. A lone part on a side is such a bar, so it draws
as a single bar does.

**Consequences.**

- Every side with a value other than zero draws at least one floor, within its room.
- A side without the room draws taller than its total, so the total of that side does not read
  from the axis. The note and the text say so, as for any raised mark.

## Amendment 2: The Bars of a Screener Column Have No Note

| Field | Value |
| ----- | ----- |
| Date | 2026-12-23 |
| Decided by | The agent of [STA-927](https://linear.app/state-machine/issue/STA-927) (accessed 2026-12-23) |

**Reason.** The head of a screener column shows how the companies spread over a figure. The plot is
44 px high and about 97 px wide. A floor of 2% is 0.9 px there, under one pixel on a screen without
high density. A line of text under each of the nine plots makes the header of the table taller, and
the header covers the rows while the page scrolls.

**Decision.** In a distribution of the screener, a bar that holds a company draws at least 3% of the
plot height, which is 1.3 px. No note says so. The text names how many companies report the figure
and how many match, not the count of each bar.

**Consequences.**

- Every bar that holds a company shows, also in the head of a column.
- A reader cannot tell one company in a bar from a few dozen. "From" and "To" with the count of
  matches give the true number.

## Amendment 3: The Bars of the Ratio Strip Have No Note

| Field | Value |
| ----- | ----- |
| Date | 2026-12-24 |
| Decided by | The agent of [STA-911](https://linear.app/state-machine/issue/STA-911) (accessed 2026-12-24) |

**Reason.** The strip of six ratios on the Capital structure tab shows small bars for up to eight
fiscal years. The plot is 31.5 px high. A floor of 2% is 0.6 px there, under one pixel on a screen
without high density. A ratio of zero draws a mark of 1 px in the same plot, so the floor must be
clearly taller than 1 px. The bars show the trend of a ratio and no amount, so the strip has no note
on raised bars. Only the ratio of the chosen year has a figure.

**Decision.** In the ratio strip, a value other than zero draws at least 8% of the plot height,
which is 2.5 px. No note says so. If a ratio has values on both sides of the zero line, each side
keeps room for one such bar.

**Consequences.**

- Every value other than zero shows, also a small one next to a large one of the other sign.
- A reader cannot read the size of a small earlier value from its bar. If the reader chooses that
  year, the tile gives its figure. The year switch offers the latest five fiscal years, so the
  strip gives no figure for an older bar.

## Amendment 4: The Bar of a Meter Has No Note

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The agent of [STA-1028](https://linear.app/state-machine/issue/STA-1028) (accessed 2026-12-25) |

**Reason.** A meter shows one value against its limit in a bar, such as the API calls of today. The
bar is 8 px high with round ends, so a mark narrower than 8 px loses its shape. The exact value and
the limit stand above the bar.

**Decision.** In a meter, a value other than zero draws at least 8 px of the width. No note says so.

**Consequences.**

- One call of a million shows as a dot.
- A reader cannot tell very small values apart from the bar. The text above it gives the value.

## Amendment 5: A Bar With Its Amount Beside It Has No Note

| Field | Value |
| ----- | ----- |
| Date | 2026-12-28 |
| Decided by | The agent of [frontend#915](https://github.com/ironcapitaleu/frontend/pull/915) (accessed 2026-12-28) |

**Reason.** The bridges and the balance sheet cards 2.3 and 2.4 draw horizontal bars, one in each
row, with the signed amount beside the bar. The reader sees the true value next to the raised bar, so
a note adds no fact. In the saved picture of card 2.3 the cell of a bar is about 291 px wide (728 px
of content, two fifths of it for the bar), so 0.5% draws about 1.5 px.

**Decision.** A horizontal bar with its amount beside it draws at least 0.5% of the width of its
cell. No note says so. The bar grows from its start toward its value, unless it then crosses the zero
line with both ends on one side. Such a bar draws from the zero line on the side of its ends. The
axis keeps room for one bar of the least width on each side of zero that holds a value. This does
not cover card 5.6, which draws vertical bars and keeps its note.

**Consequences.**

- Every bar other than zero shows. A bar that starts at zero draws on the side of its sign.
- In a narrow cell on the page, 0.5% is under one pixel, and the mark is faint. The amount beside the
  bar gives the value.

## Options Considered

Measured on 2026-12-21 on the data of Berkshire Hathaway and Alphabet in dev release `61923c10`.

| Option | Every series visible | Proportions | Level of each series | Fits every chart |
| ------ | -------------------- | ----------- | -------------------- | ---------------- |
| **Stacked bars with a floor (chosen)** | Yes | Yes, in the text | Partly | Yes |
| Stacked bars to scale | No | Yes | No | Yes |
| Small multiples, one axis per series | Yes | No | Yes | Yes |
| Lines indexed to 100 | Yes | No | No | Yes |
| Lines on a log scale | Yes | No | Yes, but hard to read | No: bars need a zero |
| Bars stacked to 100% | No | Yes | No | Partly |

- The floor keeps one chart with every part and its proportions, and it fits every bar chart.
- Stacked bars to scale and bars stacked to 100% draw class A at 0.03% of the bar.
- Small multiples lose the proportions and need one chart per series.
- Lines indexed to 100 draw a series of 481,584 and one of 1.4 billion the same.
- A log scale misleads readers on distances, and a bar needs a zero.

## Consequences

- One chart shows every part and the proportions of the parts, in the bars and in the text.
- The height of a raised part overstates its value. The note and the text say so.
- The level of a raised part over time does not read from the bars. The tooltip and the "Data"
  table give it.
- `PeriodBarChart` and the stacks of `StatementChart` must draw the floor, and a review checks a
  chart change against it.
- `MiniBarChart` and the bars of `StatementChart` cap the floor at the room on one side of the zero
  line, so a small bar next to a large bar on the other side stays under 2%.
- On the 64 px plot of `MiniBarChart`, the floor of 2% draws about 1.3 px, and on the short plot of
  `PeriodBarChart` (128 px) about 2.6 px. Those marks are faint.

## Open Questions

- A stack of more than 50 parts lacks the room for a floor of 2% for each part. No chart draws one
  today. The first such chart reopens the floor.
- Does a short plot need a floor in px rather than in percent? The first review of a raised mark
  on `MiniBarChart` or on a short `PeriodBarChart` answers it.

## Sources

- The gold company file of Berkshire Hathaway, `companies/0001067983.json`, in the dev release
  `releases/2026-12-21-61923c10-55a2-4bd2-a33f-fa58622423a1/gold.tar.gz`
- The gold company file of Alphabet, `companies/0001652044.json`, in the same release
- [ADR 0010](./0010-stack-only-parts-that-cannot-be-negative.md): parts that stack
