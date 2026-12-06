# ADR 0021: Open the Annual Statement Table With TTM

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-06 ([STA-806 comment `d883e781`](https://linear.app/state-machine/issue/STA-806#comment-d883e781), accessed 2026-12-06) |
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
