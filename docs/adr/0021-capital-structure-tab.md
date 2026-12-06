# ADR 0021: A Capital Structure Tab Between Shareholder Returns and Filings

| Field | Value |
| ----- | ----- |
| Status | Accepted by the lead on 2026-12-06 ([STA-803 comment `b1f38e75`](https://linear.app/state-machine/issue/STA-803#comment-b1f38e75), accessed 2026-12-06) |
| Date | 2026-12-06 |
| Deciders | The lead |
| Ticket | [STA-803](https://linear.app/state-machine/issue/STA-803) (accessed 2026-12-06) |

## Context

The company file holds a debt maturity ladder since ironcapitaleu/arkad#851. Under
`financials.annual.lines` it has one value per fiscal year end for six concepts:
`DebtDueInYearOne` to `DebtDueInYearFive` and `DebtDueAfterYearFive`. It also holds
`LongTermDebtIncludingCurrentMaturities`. STA-803 draws the ladder as a card, and its description
left open where the card sits.

The company page had five tabs: Overview, Financials, Segments, Shareholder returns, and Filings.
Each tab has its own URL. The row of a tab in the tab strip is the first number of each card title,
such as "4.1". So a new tab changes the number of every card in each tab after it.

On 2026-12-06, other tickets were building cards in Financials (STA-750, STA-754) and Segments
(STA-751). Their card numbers start with 2 and 3.

In this ADR, a "bucket" is one of the six concepts of the ladder.

## Decision

1. **The ladder sits in a new tab, "Capital structure".** The tab also holds the long-term debt
   with its current maturities at each fiscal year end. Share classes join the tab under a later
   ticket, once the company file holds them. Until then, the tab shows no share class card and no
   placeholder.
2. **The tab sits after Shareholder returns and before Filings.** Its cards take the number 5, and
   the Filings card takes 6.1.
3. **The tab URL is `/companies/:symbol/capital`.**
4. **The tab is annual only and has no Annual / Quarterly switch.** The quarterly block holds the
   ladder only at fiscal year ends.

## Options Considered

Checked on 2026-12-06 on `origin/dev` at `2ebdbeb`.

| Option | Card numbers that change | Room for share classes |
| ------ | ------------------------ | ---------------------- |
| **A (chosen): new tab after Shareholder returns** | Filings 5.1 becomes 6.1 | Yes, in the same tab |
| B: the balance sheet view of Financials | None, but the Financials cards in flight change | No |
| C: new tab before Shareholder returns | Shareholder returns 4.x and Filings 5.1 | Yes |

- A changes the number of one card, and that card is not built in the new panels yet.
- B puts the ladder in a tab that other sessions edit at the same time. It also leaves no place for
  share classes.
- C renumbers the Shareholder returns cards as well.

## Consequences

- The tab strip holds six tabs. On a phone it scrolls sideways, as before.
- A link to `/companies/:symbol/capital` is public. A later move of the tab changes that URL.
- Each later tab after Shareholder returns takes a number from 6.
- The decision does not cover a ladder at a quarter end. The file holds none.

## Open Questions

- Share classes: a later ticket adds them to this tab once the company file holds them. That ticket
  reopens this decision if share classes need a tab of their own.

## Sources

- The ladder concepts of the company file: ironcapitaleu/arkad#851, and ADR 0027
  (`docs/adr/0027-debt-maturity-buckets-as-concepts.md`) in `ironcapitaleu/arkad`.
- The placement and the order: the handoff comment on STA-803
  ([STA-803 comment `fdca67af`](https://linear.app/state-machine/issue/STA-803#comment-fdca67af),
  accessed 2026-12-06).
- The tabs and the card numbers before the change: `src/lib/company/tabs.ts` at `2ebdbeb`.
