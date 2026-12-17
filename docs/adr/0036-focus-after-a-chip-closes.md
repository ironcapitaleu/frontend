# ADR 0036: Focus After the × of a Chip Removes the Chip

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-16 ([ironcapitaleu/frontend#586](https://github.com/ironcapitaleu/frontend/pull/586), accessed 2026-12-16) |
| Date | 2026-12-16 |
| Deciders | The project lead |
| Ticket | None |

## Context

A `FilterChip` shows a × that removes the chip. Three rows of such chips exist on 2026-12-16 at
commit `9dc203c`: the filter chips of the screener, the chips of the open parts of card 2.3,
and the chips of the open sides of card 5.3. The × removes its own button from the page. The
browser then puts focus on the page body, so a reader on the keyboard loses their place and starts
again from the top of the page. Every row of removable chips that a later page adds meets the same
problem.

In this record, a "row" is the list of the chips of one control, and the "scope" of a row is the
element that holds the row and the controls after it, such as the card.

## Decision

1. **When the × of a chip removes the chip, focus moves to the × of the chip that takes its
   place.** If the removed chip was the last of the row, focus moves to the × of the new last chip.
   If no chip is left, focus moves to the first visible control in the scope after the row.
2. **Focus moves only when it fell to the page body.** A click that leaves focus elsewhere keeps
   it there.
3. **Every row of removable chips uses the shared hook `useFocusAfterRemove`** of the `FilterChip`
   module. The chip itself does not move focus, because it does not know its row.

## Options Considered

| Option | Where focus goes when a chip is left | Where focus goes when no chip is left |
| ------ | ------------------------------------ | ------------------------------------- |
| **A (chosen): the next chip, else the card** | The × of the chip in its place | The first control of the scope |
| B: leave it | The page body | The page body |
| C: the control that opened the chip | The ring, bar or field | The ring, bar or field |

- A keeps the reader in the row, so they can remove the chips one after another with Enter.
- B loses the place of the reader, who starts again from the top of the page.
- C needs each row to know its opener. The screener chips have no single opener, because a chip
  names a filter set in a form.

## Consequences

- A reader on the keyboard removes the chips of a row one after another without leaving the row.
- A new row of removable chips calls `useFocusAfterRemove`, or its reader loses focus again.
- The decision does not cover a `FilterChipToggle`. A toggle stays on the page when pressed, so it
  keeps focus.
- The decision does not cover a chip that leaves the page for another reason, such as a reset of
  every filter.

## Sources

- The three rows of chips: `src/pages/public/StockScreener.tsx`, `src/pages/company/tabs/BalanceCards.tsx`
  and `src/pages/company/tabs/FundingCards.tsx` at commit `9dc203c`.
- The project lead chose option A in the session of 2026-12-16. The PR description quotes the
  question and the answer.
