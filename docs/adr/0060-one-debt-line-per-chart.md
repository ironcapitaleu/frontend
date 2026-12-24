# ADR 0060: A Chart Draws One Debt Line, and the Total If It Reaches a Later Period

| Field | Value |
| ----- | ----- |
| Date | 2026-12-24 |
| Decided by | The project lead chose to show the total, with its own name, where a company files no long-term part. The agent of the PR chose the rule that selects the line |
| Ticket | None |

## Context

The company file holds two lines of long-term debt. `LongTermDebt` is the part that falls due after
one year. `LongTermDebtIncludingCurrentMaturities` is the total with the part due within a year.
Three cards read only `LongTermDebt`: Overview 1.5, "Free Cash Flow vs Debt", and "Change in a Year".

Many companies file only the total. Coca-Cola files no long-term part after its fiscal year 2023, and
Tesla, AT&T, and JPMorgan Chase have no current one. The three cards then showed no current debt for them.

The choice binds each chart that draws the debt on its own. It does not bind a chart that splits a
balance sheet into parts, such as cards 2.3, 5.2, and 5.3. The total holds a current part, so it is
no part of the non-current liabilities.

## Assumptions

- A reader understands "Total long-term debt" as the debt with the part due within a year.
- The gold files keep both lines with their present meaning.

## Decision

1. **A chart draws `LongTermDebt`, unless the total has a value for a later period.** It then draws
   the total for every period and names it "Total long-term debt".
2. **The annual view and the quarterly view choose apart from each other.** The name in the chart
   says which line it is.

## Options Considered

Measured on 2026-12-24 in the gold files of 2026-12-24 on arkadic.com. The sample is 300 active
companies that report in USD and have an empty `long_term_debt` in `screener.json`. They are the ones
with the largest equity.

| Option | Annual views that reach the latest debt value of the file | One quantity per chart |
| ------ | --------------------------------------------------------- | ---------------------- |
| **A: the line that reaches the later period (chosen)** | 226 of 300 | Yes |
| B: only `LongTermDebt` | 34 of 300 | Yes |
| C: `LongTermDebt`, and the total in each period without it | 226 of 300 | No |
| D: always the total | 209 of 300 | Yes |

- A closes 192 annual views and 205 quarterly views. 74 annual views hold neither line.
- C draws a jump between two periods that is a change of the line, not of the debt.
- D changes the figure of each company that files the long-term part, and leaves out the latest
  quarters of Alphabet, which files no total for them.

## Consequences

- The three cards show a debt for Coca-Cola, Tesla, and AT&T. For JPMorgan Chase, Overview 1.5 and
  "Change in a Year" show it. "Free Cash Flow vs Debt" stays off, because the file of this bank holds
  no free cash flow.
- If a company files the total only in its 10-K and the part in its 10-Qs, the quarterly chart draws
  the total after a 10-K and the part after the next 10-Q. Its name changes with it.
- The rule also binds a company with a `long_term_debt` in the screener. The sample leaves these out,
  so the number of their views that draw the total is not known.
- A debt of two companies is not the same quantity if one chart shows the part and the other the
  total. The name of the series is the only sign.
- If the total has few values, the chart loses history. This holds for 3 of the 600 views, such as
  the annual view of Block.
- The debt column of the screener keeps its meaning, because one column compares all companies.

## Open Questions

- 74 companies of the sample have neither line in their annual view. The gold data has to answer
  which of them have debt.

## Sources

- `https://arkadic.com/data/screener.json` and `https://arkadic.com/data/companies/<cik>.json`, read
  on 2026-12-24.
