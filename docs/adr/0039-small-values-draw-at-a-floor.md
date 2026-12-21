# ADR 0039: Small Values Draw at a Floor

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-21 |
| Date | 2026-12-21 |
| Deciders | The project lead |
| Ticket | None |

## Context

A chart can hold values that differ by a factor of a thousand or more. On Capital Structure card
5.6, Berkshire Hathaway has 481,584 class A shares and 1,405,974,025 class B shares at
2026-09-30. Class A is 0.03% of the count. On a plot 256 px tall, its part of the stack is 0.09 px,
so the card shows class B alone. Segments, the balance sheet, and other stacks meet the same
problem with a small part.

Data: the gold company file of Berkshire Hathaway, CIK 0001067983, in dev release `61923c10`
of 2026-12-21.

The project lead compared six forms on the data of Berkshire Hathaway and Alphabet on 2026-12-21:

| Form | Every series visible | Proportions | Level of each series | Fits every chart |
| ---- | -------------------- | ----------- | -------------------- | ---------------- |
| Stacked bars to scale | No | Yes | No | Yes |
| Stacked bars with a floor | Yes | Yes, in the text | Partly | Yes |
| Small multiples, one axis per series | Yes | No | Yes | Yes |
| Lines indexed to 100 | Yes | No | No | Yes |
| Lines on a log scale | Yes | No | Yes, but hard to read | No: bars need a zero |
| Bars stacked to 100% | No | Yes | No | Partly |

## Decision

1. **A value other than zero always draws a visible mark.** A bar, or a part of a stack, draws at
   least 2% of the plot height, the floor of `MIN_BAR_HEIGHT`.
2. **The larger parts give the room** for a raised part, each in proportion to its excess over the
   floor. The bar keeps the height of its total, so the value axis stays true for the total.
3. **A raised mark says so.** A line under the chart names the floor. The mark takes no hatch,
   since the hatch means a derived value.
4. **The text keeps the true value.** The tooltip, the "Data" table, and a legend that lists the
   parts write the true value and share.
5. **A chart never uses a log scale or a second value axis** to fit a small value.

## Consequences

- One chart shows every part and the proportions of the parts, in the bars and in the text.
- The height of a raised part overstates its value. The note and the text say so.
- The level of a raised part over time does not read from the bars. The tooltip and the "Data"
  table give it.
- The rule depends only on the values, so every stack and bar chart follows it.
  `PeriodBarChart` must draw the floor, and a review checks a chart change against it.

## Alternatives

- **Small multiples.** They show the level and the trend of each series to scale, but they lose
  the proportions and need one chart per series.
- **Lines indexed to 100.** They show growth, but a series of 481,584 and one of 1.4 billion look
  the same.
- **A log scale.** It fits both series on one axis, but readers misjudge distances on it, and a bar
  needs a zero.
- **Bars stacked to 100%.** They show the mix, but class A is still 0.03% of the bar.
