# ADR 0023: Keep the Color of a Ticked Row in Card 2.2 of Financials

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-06 ([STA-807 comment `7985a716`](https://linear.app/state-machine/issue/STA-807#comment-7985a716), accessed 2026-12-06). Amendment 1 accepted by the project lead on 2026-12-06 ([STA-812 comment `7e4e8f2a`](https://linear.app/state-machine/issue/STA-812#comment-7e4e8f2a), accessed 2026-12-06) |
| Date | 2026-12-06 |
| Deciders | The project lead |
| Ticket | [STA-807](https://linear.app/state-machine/issue/STA-807) (accessed 2026-12-06) |

## Context

Card 2.2 of Financials charts up to three rows that the reader ticks in the statement table
(STA-807). The reader unticks and ticks rows while reading. The Definition of Done of STA-807 asks
each ticked row to keep its color while it stays ticked.

DESIGN.md §3 "Chart colors" sets two rules that meet here: a chart assigns the colors in order and
never skips one, and a series keeps its color when others come and go. ADR 0007 bends the first
rule for Side by Side and leaves every other chart to decide for itself.

Terms:

- **Slot**: one of three places for a ticked row. Slot `n` draws in `chart-n`, and the tick box of
  the row fills with the same color.
- **Free slot**: a slot with no ticked row.

## Decision

1. **Card 2.2 holds its rows in three slots, and each slot keeps its color.** An unticked row frees
   its slot. The other rows keep their slots. A new tick takes the lowest free slot.
2. **A fourth tick does nothing** while no slot is free.
3. **Color never names a row alone.** The legend and the title of the card name every ticked row,
   and the tick box in the table shows the color next to the name of the row.

## Amendment 1: Color the Ticked Rows in the Order of the Table

Date: 2026-12-06. Ticket: [STA-812](https://linear.app/state-machine/issue/STA-812) (accessed
2026-12-06).

**Reason.** Under Decision 1, a row takes the lowest free slot when it is ticked. The owner unticked
the three cash flows and ticked them again in another order. The colors and the order of the chart
changed, though the same rows were ticked. The owner chose on 2026-12-06 in the chat that the colors
and the order follow the rows of the table (STA-812).

**Decision.** This amendment replaces Decision 1. Decisions 2 and 3 stay.

1. **The ticked rows fill the slots in the order of the table.** The first ticked row of the table
   takes slot 1, the next slot 2, and the next slot 3. The free slots follow. The title, the legend,
   and the bars of card 2.2 take the same order.
2. **The same ticked rows always look the same**, whatever the order of the ticks.

| Option | Same rows, another tick order | A new tick or an untick repaints |
| ------ | ----------------------------- | -------------------------------- |
| **A: Table order (chosen)** | Same colors and order | The ticked rows below it |
| B: Keep the slot, sort the chart | Other colors, same order | No row |
| C: Decision 1 as it stands | Other colors and order | No row |

**Consequences.**

- A tick or an untick above a ticked row moves that row to another slot and color. The tick boxes
  show the new color at once.
- No slot is free between two taken slots, so `chart-1` never meets `chart-3` without `chart-2`.
  The measured pair of Decision 1 no longer meets in card 2.2.

## Options Considered

Measured on 2026-12-06 from `src/index.css` at commit `304a639`, with the OKLab distance and the
Machado (2009) simulation at severity 1.0 of `src/index.css.test.ts`. ΔE is the distance in OKLab
times 100. The color-blind value is the lower of protan and deutan. The CI check asks ΔE 15 for
normal vision and ΔE 8 for color-blind readers, between neighbors.

With three slots, one pair that is not neighbors can meet: `chart-1` and `chart-3`, when slot 2 is
free.

| Pair | Light: normal / color-blind | Dark: normal / color-blind |
| ---- | --------------------------- | -------------------------- |
| `chart-1` / `chart-3` | 24.7 / 23.6 | 26.2 / 25.2 |

| Option | An untick repaints | Pairs that are not neighbors can meet |
| ------ | ------------------ | ------------------------------------- |
| **A: Slots, an untick leaves a free slot (chosen)** | No row | `chart-1` and `chart-3` |
| B: No gaps, the rows after the unticked one move up | Every row after it | None |

- A keeps the color of each row, which the reader matches between the tick box and the bars.
- B repaints rows the reader did not touch, and the tick boxes change color with them.
- The pair of A passes both floors of the CI check in both themes, though the check does not
  measure it.

## Consequences

- A chart with slot 2 free can show `chart-1` beside `chart-3`, a pair the CI check does not
  measure. It passes the floors today.
- A change of the chart tokens changes the table above. Measure the pair again with the new values.
- The decision covers card 2.2 of Financials only.

## Sources

- `src/index.css` at commit `304a639`, measured with the functions of `src/index.css.test.ts` on
  2026-12-06.
- The Definition of Done of STA-807, read on 2026-12-06.
