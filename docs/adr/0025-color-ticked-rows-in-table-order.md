# ADR 0025: Color the Ticked Rows of Card 2.2 in the Order of the Table

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-06 ([STA-812 comment `059d447a`](https://linear.app/state-machine/issue/STA-812#comment-059d447a), accessed 2026-12-06) |
| Date | 2026-12-06 |
| Deciders | The project lead |
| Ticket | [STA-812](https://linear.app/state-machine/issue/STA-812) (accessed 2026-12-06) |

## Context

Card 2.2 of Financials charts up to three rows that the reader ticks in the statement table
(STA-807). This ADR supersedes [ADR 0023](./0023-keep-the-color-of-a-ticked-row.md). Under ADR
0023, each ticked row keeps a slot, and a new tick takes the lowest free slot.

The owner unticked the three cash flows and ticked them again in another order. The colors and the
order of the chart changed, though the same rows were ticked. On 2026-12-06 the owner chose in the
chat that the colors and the order follow the rows of the table (STA-812).

Two cases came up in review of the first fix, which stored the slots when a tick changed:

- A filing with no value for a row that is ticked at the start, such as operating income, hides the
  row. The hidden row still took a slot, so `chart-1` met `chart-3`, and the reader could tick only
  two rows.
- A row with values only in the fiscal years hides in the quarterly view. A tick there moved the
  hidden row to the last slot, so the same rows took other colors back in the fiscal years.

Terms:

- **Slot**: one of three places for a ticked row. Slot `n` draws in `chart-n`, and the tick box of
  the row fills with the same color.
- **Shown row**: a row that the table shows in the current statement and view.

## Decision

1. **The ticks are a set of rows, with no order.** Ticking adds a row, and unticking removes it.
2. **The table sets the slots each time it draws.** The first ticked shown row of the table takes
   slot 1, the next slot 2, and the next slot 3. The title, the legend, and the bars of card 2.2
   take the same order. So the same ticked rows always look the same, whatever the order of the
   ticks.
3. **A ticked row that the table does not show takes no slot** and does not count toward the three.
4. **A fourth tick does nothing** while three shown rows are ticked.
5. **Color never names a row alone.** The legend and the title of the card name every ticked row,
   and the tick box in the table shows the color next to the name of the row.

## Options Considered

Compared on 2026-12-06 against the case of STA-812: the same rows, ticked in another order.

| Option | Same rows, another tick order | A new tick or an untick repaints |
| ------ | ----------------------------- | -------------------------------- |
| **A: Table order, set at each draw (chosen)** | Same colors and order | The ticked rows below it |
| B: Keep the slot, sort the chart | Other colors, same order | No row |
| C: Lowest free slot (ADR 0023) | Other colors and order | No row |
| D: Table order, stored at each tick | Same colors, until a row hides | The ticked rows below it |

- A meets the choice of the owner, and holds when a row hides.
- B keeps the order of the chart but not the colors.
- C is the rule that the owner rejected.
- D breaks in the two cases of "Context".

## Consequences

- A tick or an untick above a ticked row moves that row to another slot and color. The tick boxes
  show the new color at once.
- No slot is free between two taken slots, so `chart-1` never meets `chart-3` without `chart-2`.
- A hidden ticked row stays ticked. If a change of view shows four ticked rows, card 2.2 charts the
  first three of the table. The fourth row shows no tick until a row above it is unticked.
- The decision covers card 2.2 of Financials only.

## Sources

- The chat of 2026-12-06 with the owner, recorded on STA-812.
- The review of ironcapitaleu/frontend#481 at commit `f7b55d1`, read on 2026-12-06.
