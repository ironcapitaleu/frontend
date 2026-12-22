# ADR 0049: One Row per Filed Share Count

| Field | Value |
| ----- | ----- |
| Date | 2026-12-22 |
| Decided by | The owner, who approved the mockup in the chat. The agent of STA-899 chose the details |
| Ticket | [STA-899](https://linear.app/state-machine/issue/STA-899) |

## Context

The company file holds every share count as filed in `share_counts`: common, preferred, and treasury
shares, and the shares bought back. Two counts can hold the same share. A stack of the classes then
draws a total that no filing states.

The decision binds card 5.6 of Capital structure, and each later chart that reads `share_counts`.

Terms:

- A **filed count** is one entry of `share_counts.counts`: a concept, a place, and a member.
- A **component** is a part of equity in the equity statement, such as treasury stock.

## Assumptions

- Gold gives each count as filed and adds up none. If gold gives a total that it computes, the
  decision is open again.
- A company files its counts at its fiscal year ends in the 10-K.

## Decision

1. **The page draws one row per filed count, and adds up no counts.** No chart stacks filed counts,
   and no text gives the sum or the share of one.
2. **Each row has its own scale.** The value in text at the end of the row gives the size, so a
   reader compares two rows by their text and not by their bars.
3. **The rows group by the kind of shares:** common, preferred, redeemable, held by the company, and
   bought back in the year. A group with no count above or below zero does not show.
4. **A count on a component shows only when its concept has no count on the company or a class.** It
   names the equity statement. If another component holds all its values, it does not show.
5. **The values stay as filed.** The card applies no split. It gives no percent across a split, and a
   note names the split.

## Options Considered

Measured on 2026-12-22 on the counts of four companies in the silver facts of `ironcapitaleu/arkad`.

| Option | Berkshire Hathaway, FY2025 | Brown-Forman, FY2026 | Class A of Berkshire Hathaway |
| ------ | -------------------------- | -------------------- | ----------------------------- |
| **One row per filed count (chosen)** | Three counts, no total | Three counts, no total | Full height on its own scale |
| Stack of all counts | Mixes 1,383,582,639 class B shares with 1,438,223 "Equivalent Class A", which counts both classes again | 917.4M, twice the filed 458.7M | 0.04% of the stack |
| Stack of chosen classes | Needs a rule that names the classes that overlap | The same | 0.04% of the stack |

- One row per filed count needs no rule on which counts overlap, so it cannot be wrong for a company
  that nobody checked.
- A stack of all counts states a wrong total for a company whose counts overlap.
- A stack of chosen classes needs that rule. A new member name breaks it without notice.

## Consequences

- Each count that the card reads shows as the company files it, and a reader can check it.
- The card gives no share of a class in all the shares.
- Bars of two rows do not compare. The caption says that each row has its own scale.
- A company that changes its element from one year to the next shows two rows, each with a gap.
  JPMorgan Chase did so for its treasury shares in FY2021.
- The card leaves out authorized shares and the counts whose element does not name the stock. The
  company file holds them.

## Open Questions

- For a file with no `share_counts`, card 5.6 stacks `shares.classes`. The first gold refresh after
  the full silver replay gives each file its counts. That stack can then go.

## Sources

- `gold/DESIGN.md`, "`share_counts`", and `docs/adr/0144-one-concept-per-filed-share-count.md` in
  `ironcapitaleu/arkad`, read on 2026-12-22
- [ADR 0039](./0039-small-values-draw-at-a-floor.md): the floor of a small bar
