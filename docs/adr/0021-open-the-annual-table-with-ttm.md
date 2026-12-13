# ADR 0021: Open the Annual Statement Table With TTM

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-06 ([STA-806 comment `d883e781`](https://linear.app/state-machine/issue/STA-806#comment-d883e781), accessed 2026-12-06). Amendment 1: accepted by the project lead on 2026-12-13 ([ironcapitaleu/frontend#526](https://github.com/ironcapitaleu/frontend/pull/526), accessed 2026-12-13) |
| Date | 2026-12-06 |
| Deciders | The project lead |
| Ticket | [STA-806](https://linear.app/state-machine/issue/STA-806) (accessed 2026-12-06) |

## Context

Card 2.1 of Financials shows a statement with one column per fiscal year. The latest fiscal year
can end months before the latest quarter, so its column leaves out the quarters since. The project
lead asked on 2026-12-06 for the table to show TTM first, as finance sites do, and approved the
"Combined design" of the design canvas with a TTM column.

The choice binds `statementColumns` in `src/pages/company/tabs/statementTree.ts`, and each later
card of the Financials tab that reads the columns of the table, such as the chart of the ticked
rows of STA-807.

In this ADR, **TTM** is the trailing twelve months: the latest four quarters of the file.

## Decision

1. **The annual view opens with a TTM column when the latest quarter ends after the latest fiscal
   year.** When the latest quarter closes a fiscal year, the fiscal year column holds the same
   months, and no TTM column shows.
2. **The income statement and the cash flow sum the latest four quarters.** A value is missing
   when one of the four is missing.
3. **The balance sheet states a moment, so its first column holds the latest quarter and reads
   "Latest".**
4. **A TTM value is derived when one of its quarters is derived,** and takes a dotted underline.
5. **The span chips count fiscal years only.** 5Y shows TTM and five fiscal years.
6. **The quarterly view has no TTM column.**

## Amendment 1: The Columns Run Oldest to Newest, and TTM Comes Last

Date: 2026-12-13.

### Reason

The project lead said on 2026-12-13 that the statement table confused them. Its columns started
on the left with the newest period, while every chart of the Financials tab runs from the oldest
period on the left to the newest on the right. The lead asked for the earliest period in view at
the left, and the periods getting more recent to the right.

### Decision

1. **The columns of the statement table run from the oldest period on the left to the newest on
   the right,** in the annual and the quarterly view, as the charts of the tab do.
2. **The TTM column, or "Latest" on the balance sheet, comes last,** after the newest fiscal
   year. This replaces "opens with" in part 1, "first column" in part 3, and the choice of
   option A below. A rule still divides it from the fiscal years.
3. **The table opens scrolled so that the newest period shows,** on a screen too narrow for
   every column. It scrolls there again when the view, the statement, or the
   span changes.

Parts 1 to 6 stay, apart from the place of the column in parts 1 and 3.

### Options Considered

| Option | Order of the columns | Place of TTM | Matches the charts |
| ------ | -------------------- | ------------ | ------------------ |
| **Oldest to newest, TTM last (chosen)** | Oldest at the left | Last, beside the newest fiscal year | Yes |
| Newest first, TTM first (before) | Newest at the left | First, beside the newest fiscal year | No |
| Oldest to newest, TTM first | Oldest at the left | First, beside the oldest fiscal year | No |

The objection to option C below was that TTM broke the order of the columns. In an order from
oldest to newest, the last place keeps TTM next to the newest fiscal year, so the objection now
rules out the first place instead.

### Consequences

- A 10-K lists the newest year first, so a reader who checks a cell against the filing reads the
  columns in the other direction.
- On a phone the table opens on the newest period and the TTM column, and the older periods sit
  to the left.
- "Download all periods (CSV)" keeps the newest period first. The amendment binds the table on
  the screen only.
- The "Data" tables of the charts still run newest first. They are not part of this amendment.

## Options Considered

Measured on 2026-12-06 on the six fixtures in `src/test/fixtures/company/` at commit `163bbe0`.

| Option | Fixtures whose annual table shows the latest quarter | Columns of 5Y |
| ------ | ---------------------------------------------------- | ------------- |
| **A, TTM first (chosen)** | 6 of 6 | 6 or 5 |
| B, fiscal years only | 1 of 6 (Apple) | 5 |
| C, TTM as the last column | 6 of 6 | 6 or 5 |

The latest quarter ends after the latest fiscal year for five fixtures: Microsoft by 3 months
(Sep 2026 against Jun 2026), NVIDIA by 6 months (Jul 2026 against Jan 2026), and Amazon, Meta, and
Alphabet by 9 months (Sep 2026 against Dec 2025).

- **A** shows the newest figures first, where the columns run newest first.
- **B** hides up to 9 months of results from the annual view.
- **C** breaks the order of the columns: the newest period sits after the oldest.

## Consequences

- TTM revenue of Microsoft reads $346.4B, against $331.8B for FY2026.
- A derived quarter in the window marks the whole TTM value derived. Each of the five TTM revenue
  values rests on a derived quarter, so the TTM column of revenue reads with a dotted underline in
  every fixture that shows it.
- The sum of four quarters of diluted EPS is not the EPS of the twelve months, since the count of
  shares changes. The column states the sum.

## Open Questions

- A file whose quarters skip a quarter makes four quarters span more than twelve months. No
  fixture shows it. A file that does reopens the window rule.

## Sources

- The request of the project lead in the session of STA-797 on 2026-12-06.
- The fixtures: `src/test/fixtures/company/*.json` at commit `163bbe0`, read with
  `statementColumns` on 2026-12-06.
