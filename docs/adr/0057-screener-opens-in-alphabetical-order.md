# ADR 0057: The Screener Opens in Alphabetical Order

| Field | Value |
| ----- | ----- |
| Date | 2026-12-23 |
| Decided by | The project lead, in the chat |
| Ticket | [STA-926](https://linear.app/state-machine/issue/STA-926), accessed 2026-12-23 |

## Context

The screener lists every active company of `screener.json`, 6,140 of them in the file of
2026-12-22, and shows a small part at first. So the order on opening decides which companies a
reader sees without a press. The design that the lead approved earlier on 2026-12-23 opens with the
largest revenue first.

The choice binds the table, the list on a phone, and each later part that shows the results.

## Decision

1. **The screener opens in the order of the company names, A to Z.** The order ignores case, and a
   name that starts with a digit precedes the letters.
2. **The "Company" header sorts the names,** so a reader can return to this order after another sort.
   The sort menu on a phone offers "Name, A to Z" first.

## Amendment 1: A Head Replaces the Sort Menu on a Phone

Date: 2026-12-23. Decided by: the agent of
[STA-930](https://linear.app/state-machine/issue/STA-930) (accessed 2026-12-23).

- **Reason:** the results on a phone are a list under column heads that sort, so a menu repeats
  them.
- **Decision:** the list has a "Company" head that sorts the names, as the header of the table does.
  This replaces the sentence on the sort menu in Decision 2. Every other part of the decision stays.
- **Consequence:** a head sorts in the same way on a phone and on a wide screen, but the list has
  heads for four figures only. Another figure gets a head if it is among the first four figures with
  a filter, in the order of the table. So a reader on a phone no longer sorts by net debt or by free
  cash flow without a filter. A reader far down the list scrolls up to reach "Company", because only
  the heads of the figures stay in view.

## Options Considered

| Option | What leads the list | Compares currencies |
| ------ | ------------------- | ------------------- |
| **A (chosen): name, A to Z** | The alphabet | No |
| B: largest revenue first | The largest companies | Yes |

- A ranks no company by a figure. The product gives facts and no advice, and the lead asked for an
  order without a bias.
- B shows well-known companies first, but it favors size. It also compares amounts as filed, so
  a revenue in yen ranks above a smaller number of dollars that is worth more.

## Consequences

- The first screen holds companies that few readers know, and some of them lack values.
- A reader who wants the largest companies presses "Revenue" once.
- A company can move up the list with a name that starts with a digit or an early letter.

## Sources

- The count of 6,140 active companies: `screener.json` of the gold files, `as_of` 2026-12-22, read
  on 2026-12-23.
