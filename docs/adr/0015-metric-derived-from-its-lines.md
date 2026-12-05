# ADR 0015: A Metric Is a Derived Quarter Where Its Lines Are

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-05 ([STA-748 comment `3eb1a1a8`](https://linear.app/state-machine/issue/STA-748#comment-3eb1a1a8), accessed 2026-12-05) |
| Date | 2026-12-05 |
| Deciders | The project lead |
| Ticket | [STA-748](https://linear.app/state-machine/issue/STA-748) (accessed 2026-12-05) |

## Context

A chart of one company draws a derived quarter hatched, and its legend then adds "Derived quarter".
Overview cards 1.2, 1.3, and 1.4 draw metrics of the company file, such as `metrics.free_cash_flow`.
Cards 1.5 and 1.7, which the next Overview ticket builds, and card 4.2 of Shareholder returns draw
metrics too, so they follow this choice.

The company file of schema version 2 flags derived values per line, in `derived`, and not per
metric. Each metric is computed from the lines of the same period, for example `free_cash_flow` is
`OperatingCashFlow` minus `CapitalExpenditures`. "Sources" names the check of each input.

The `derived` flags mark two kinds of value:

- **Derived quarter**: a quarterly value computed from two cumulative values, such as a fourth
  quarter computed as the fiscal year minus the first nine months.
- **Derived subtotal**: a `GrossProfit` or `OperatingExpenses` that gold computes for a company that
  files none, such as Amazon. Gold flags it in every period, annual and quarterly.

The legend names only the first kind. The annual block holds no derived quarters.

## Decision

1. **A quarterly metric value is a derived quarter when a line it reads is a derived quarter in
   that quarter.** Each card names the lines that each series reads. Revenue growth reads the `Revenue` of its own quarter.
2. **A derived subtotal counts only where one of its inputs is a derived quarter.** A derived
   `GrossProfit` counts where `Revenue` or `CostOfRevenue` is derived.
3. **An annual value is never a derived quarter.** The annual view draws no hatch.

## Options Considered

Measured on 2026-12-05 on the six gold fixtures of `src/test/fixtures/company/` at commit `ca60977`,
with `overviewCards` of ironcapitaleu/frontend#451. "Hatched" counts the gross margin points that
draw hatched.

| Option | Gross margin hatched, latest 20 quarters | Gross margin hatched, annual | Apple free cash flow hatched, latest 20 quarters |
| ------ | ---------------------------------------- | ---------------------------- | ------------------------------------------------ |
| **A, the lines it reads, subtotals by their inputs (chosen)** | 5 of 20 at each of the six companies | 0 | 15 of 20 |
| B, the lines it reads, flags as filed | 20 of 20 at Amazon, Meta, and Alphabet. 5 of 20 at the others | 12 of 12 at Amazon and Meta, 11 of 11 at Alphabet, if the annual view reads flags too | 15 of 20 |
| C, no hatch on a metric | 0 | 0 | 0 |
| D, gold flags each metric | Not measurable: the file has no such flags | | |

- **A** hatches a metric where it rests on a derived quarter, and only there. At Amazon, Meta, and
  Alphabet it hatches the same five fourth quarters as their revenue.
- **B** hatches every gross margin of the three companies that file no gross profit, and the legend
  calls each one a "Derived quarter". Read on annual blocks, it hatches whole annual charts.
- **C** hides that 15 of 20 of Apple's free cash flow quarters rest on derived cash flow lines.
- **D** gives the exact answer, but it needs a new schema version of the company file in `arkad`.

## Consequences

- Each card lists the lines of each metric it draws. A change to how gold computes a metric needs
  the same change in the card.
- Revenue growth reads only its own quarter. If the quarter a year before is derived and its own
  quarter is not, the bar draws solid. In the six fixtures, both quarters are fourth quarters, so
  the two flags agree.
- The rule for subtotals assumes that a derived `GrossProfit` is a derived quarter only through its
  inputs. `OperatingExpenses` gets the same rule when a card first reads it.

## Open Questions

- Whether gold adds a flag per metric (option D). A schema version of the company file with such
  flags reopens this decision, and the page then reads the flags of the file.

## Sources

- The counts: `overviewCards(file, view)` of `src/pages/company/tabs/overviewCards.ts` run on the
  six fixtures by a Vitest probe on 2026-12-05, at commit `ca60977` plus
  ironcapitaleu/frontend#451 at commit `39e8f41`.
- The inputs of each metric: a Python check on 2026-12-05 over every value of the six fixtures at
  commit `ca60977`. Each non-null `gross_margin`, `operating_margin`, and `net_margin` equals its
  line over `Revenue` (378 values each). Each `free_cash_flow` equals `OperatingCashFlow` minus
  `CapitalExpenditures` (345 values). Each `shareholder_returns` equals `ShareRepurchases` plus
  `DividendsPaid`, a missing value as 0 (324 values). No value differs.
- The derived subtotals: in the same fixtures, `GrossProfit` is derived in every annual and every
  quarterly period of Amazon, Meta, and Alphabet, the three companies that file no gross profit.
