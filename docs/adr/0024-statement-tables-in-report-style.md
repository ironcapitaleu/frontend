# ADR 0024: Write the Statement Tables of Financials in Report Style

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-06 ([STA-811 comment `162cd054`](https://linear.app/state-machine/issue/STA-811#comment-162cd054), accessed 2026-12-06) |
| Date | 2026-12-06 |
| Deciders | The project lead |
| Ticket | [STA-811](https://linear.app/state-machine/issue/STA-811) (accessed 2026-12-06) |

## Context

Card 2.1 of Financials shows the income statement, the balance sheet, and the cash flow statement
as tables. Each row takes its value from a line of the company file, with a sign per row. The
income statement gave each cost a sign of −1, so cost of revenue read `−245.2` and income tax read
`−27.1`. Every negative cell took a true minus.

An annual report writes a cost as a positive number, because the label says the statement
subtracts it. It writes a true negative in parentheses, such as a cash outflow `(32.9)` or a loss.
The owner asked on 2026-12-06 why the table shows costs "straight negative", and chose report
style from three options in the chat (STA-811).

Terms:

- **Cost row**: a row of the income statement that the statement subtracts: cost of revenue,
  operating expenses and their lines, and income tax.
- **True negative**: a value below zero on the face of the report, such as a cash outflow, a loss,
  or other income below zero.

## Decision

1. **A cost row holds its cost as a positive value.** The table, the trend of the row, and card 2.2
   all show it above zero. A tax benefit, which lowers the tax, is a true negative.
2. **A true negative stands in parentheses**, such as `(32.9)` or `(3.5%)`, with no minus sign. A
   value that rounds to zero reads `0.0`, with no parentheses.
3. **A cell not in parentheses keeps the room of one closing parenthesis** at its right, so the
   digits of a column line up.
4. **The cash flow statement keeps its signs.** Capital expenditures, share repurchases, and
   dividends are outflows, which the report writes in parentheses.
5. **The CSV keeps the values of the file**, with no parentheses.

## Options Considered

Asked on 2026-12-06 in the chat, with these three options.

| Option | Cost of revenue | Cash outflow | Matches an annual report |
| ------ | --------------- | ------------ | ------------------------ |
| **A: Report style (chosen)** | `245.2` | `(32.9)` | Yes |
| B: Parentheses only | `(245.2)` | `(32.9)` | Only for true negatives |
| C: Keep the minus | `−245.2` | `−32.9` | No |

- A reads like the 10-K that the numbers come from, so a reader can check a cell against it.
- B marks a cost as a negative, which the report never does.
- C keeps the look of a spreadsheet, which the owner asked to leave.

## Consequences

- A cost charted in card 2.2 rises when the cost rises.
- A screen reader does not speak the parentheses at its default level, so a cell in parentheses
  holds a hidden "minus" for it.
- The rule binds card 2.1 only. Segments, Shareholder returns, and the bridge cards keep a true
  minus until a ticket moves them.

## Open Questions

- Whether the other tables of the company page follow report style. A ticket for any of them
  reopens this decision for that table.

## Sources

- Code at commit `5b15d05`: `src/pages/company/tabs/statementTree.ts`, the sign of −1 on each cost
  row and the true minus of `cellText`.
- STA-811 (accessed 2026-12-06): the question and the choice of the owner.
