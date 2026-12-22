# ADR 0049: One Row per Filed Share Count

| Field | Value |
| ----- | ----- |
| Date | 2026-12-22 |
| Decided by | The owner, who approved the mockup in the chat. The agent of STA-899 chose the details |
| Ticket | [STA-899](https://linear.app/state-machine/issue/STA-899) (accessed 2026-12-22) |

## Context

The company file holds every share count as filed in `share_counts`: common, preferred, and treasury
shares, and the shares bought back. Two counts can hold the same share. A stack of the classes then
draws a total that no filing states.

The decision binds card 5.6 of Capital structure, and each later chart that reads `share_counts`.

Terms:

- A **filed count** is one entry of `share_counts.counts`: a concept, a place, and a member.
- A **component** is a part of equity in the equity statement, such as treasury stock.

## Assumptions

- Gold gives each count as filed and calculates no sum. If gold gives a total that it computes, the
  decision is open again.
- A company files its counts at its fiscal year ends in the 10-K.

## Decision

1. **The page draws one row per filed count, and calculates no sum.** No chart stacks filed counts,
   and no text gives the sum or the share of one.
2. **Each row has its own scale.** The value in text at the end of the row gives the size, so a
   reader compares two rows by their text and not by their bars.
3. **The rows group by the kind of shares:** common, preferred, redeemable, held by the company, and
   bought back in the year. A group with no count above or below zero does not show.
4. **A count on a component shows only when no count of its concept on the company or a class
   reaches the latest year.** If the concept has such an older count, the component must reach the
   latest year itself, and the older count stays. The row names the equity statement. If another
   component holds all its values, it does not show.
5. **The values stay as filed.** The card applies no split. It gives no percent across a split, and a
   note names the split.
6. **A kind shows its shares outstanding, or its shares issued when the company files none
   outstanding for the latest year.** The two never show together.

## Options Considered

Measured on 2026-12-22 on the filed counts of Berkshire Hathaway, JPMorgan Chase, Brown-Forman, and
Visa. The table shows two of them.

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
- Bars of two rows do not compare. The caption must say that each row has its own scale.
- A company that changes its element from one year to the next shows two rows, each with a gap.
  JPMorgan Chase did so for its treasury shares in FY2021.
- The card leaves out authorized shares and the counts whose element does not name the stock. The
  company file holds them.
- If a company files its shares outstanding up to the year before the latest, and its shares issued
  for the latest year, the card hides the older counts of shares outstanding.
- If a concept has counts on the company or a class, and neither these nor a component reach the
  latest year, the card shows only these counts. It hides a component with a later value.
- If a company amends the count of the year before after a split, the card can give a wrong percent.
  The company file holds one filing date per value, so the card cannot tell whether the amended
  value is restated.

## Open Questions

- For a file with no `share_counts`, card 5.6 stacks `shares.classes`. The first gold refresh after
  the full silver replay gives each file its counts. That stack can then go.

## Sources

- ([`company.schema.json`](https://github.com/ironcapitaleu/arkad/blob/96a39615e81211f1f709b380d578a1080a00e7d8/gold/contract/company.schema.json), accessed 2026-12-22): the fields
  of `share_counts`. Its text says that two entries can count the same share.
- ([ADR 0144 of `arkad`](https://github.com/ironcapitaleu/arkad/blob/96a39615e81211f1f709b380d578a1080a00e7d8/docs/adr/0144-one-concept-per-filed-share-count.md), accessed
  2026-12-22): one concept per filed share count.
- A query of the table `as_is_facts` of the dev project of `arkad`, run on 2026-12-22, at the fiscal
  year ends of Berkshire Hathaway (CIK 1067983), JPMorgan Chase (19617), Brown-Forman (14693), and
  Visa (1403161). The counts of the first two are in
  `src/test/fixtures/company/filed-shares-company-file.ts`.
- [ADR 0039](./0039-small-values-draw-at-a-floor.md): the floor of a small bar.

## Amendment 1: Cards 4.1 and 4.2 Restate a Class for Splits

Date: 2026-12-22.

### Reason

Cards 4.1 and 4.2 of Shareholder returns read `share_counts` when a company files its classes for a
later quarter end than its total. These cards show the change from quarter to quarter. A split that
the card does not restate then shows as a large rise in the shares. The caption of card 4.1 says
"adjusted for splits", and the total on this card is restated too.

The second assumption of this ADR is too narrow. Gold takes the counts of each filing that is not an
amendment, so a class can have a count per quarter from the 10-Q filings. The source is the query
of `share_counts`
([share_counts.sql](https://github.com/ironcapitaleu/arkad/blob/ff6091145fe746ce8553d120bbd34bfd36a5fdf8/gold/sql/share_counts.sql),
accessed 2026-12-22). A class can also have one count per year. Card 4.1 then shows no change, and
card 4.2 shows one year. The same query gives, for each date, the count and the filing date of the
latest such filing. So the count that a company "amends" in "Consequences" is a count that a later
10-K or 10-Q files again, not a count of a 10-K/A.

### Decision

1. **Part 5 of the decision binds card 5.6 only.**
2. **Cards 4.1 and 4.2 multiply each count of common shares by the splits that a later filing shows
   first.** Both cards then stand on the basis of the latest split, for a class and for the total.
3. **Part 1 holds for these cards too.** They show one filed count at a time and calculate no sum.
   Parts 2, 3, 4, and 6 describe the rows of card 5.6.

### Consequence

A class shows other numbers on card 4.1 than on card 5.6 for the years before a split. Card 5.6 names
the split in a note.
