# ADR 0087: The Data Decides That a Company Is Annual Only

| Field | Value |
| ----- | ----- |
| Date | 2026-12-28 |
| Decided by | The owner, in [STA-1186](https://linear.app/state-machine/issue/STA-1186), accessed 2026-12-28: the annual view, and the line that says why. The agent of STA-1186: the data as the test, the two texts of the line, and the share counts per year |
| Ticket | [STA-1186](https://linear.app/state-machine/issue/STA-1186), accessed 2026-12-28 |

## Context

A foreign company files its annual report on form 20-F or 40-F. It files no 10-Q. Interim figures come
on form 6-K. The company file then has fiscal years and an empty
`financials.quarterly`. The company page needs one rule that says when it shows no quarterly view.

## Assumptions

- The gold file of such a company has no periods in `financials.quarterly`. A 20-F that files
  stray values of one quarter can give the block a period. A file with a 20-F and few quarters
  shows this to be false.
- The balance sheet dates of such a company lie one fiscal year apart. A file with share counts
  between two year ends shows this to be false. Card 4.1 then draws no change for these counts.

## Decision

1. **A company is annual only if its file has fiscal years and no quarters.** `isAnnualOnly` is the
   one test. No part of the page reads the form to decide this.
2. **A line takes the place of the Annual / Quarterly switch**, and `?period=quarterly` has no
   effect. The line says that the company files no quarterly reports in a form that we can read. If the
   file lists a 10-Q, that text is false, so the line says that we found no quarterly figures.
3. **The share counts of such a company are yearly.** Cards 4.1 and 4.2 compare a year end with the
   year end before it, and card 5.6 stacks the classes per year end. A count at a year end takes the
   label of the year. If two counts do not lie one year apart, card 4.1 draws no change. Card 4.2 keeps
   the step, so that the bridge reaches its last count.

## Options Considered

Read in the code on 2026-12-28.

| Option | A filer that moves from 20-F to 10-Q | A 10-K filer without quarters |
| ------ | ------------------------------------ | ----------------------------- |
| **A (chosen): the periods of the file** | Gets the switch with its first quarter | Annual view. The line has its own text if the file lists a 10-Q |
| B: the form of the latest annual report | Loses its quarters until its first 10-K | Quarterly view with empty charts |
| C: a flag from gold | Right, if gold sets it | Right, if gold sets it |

- C needs a new field in the contract, and the field repeats what the periods already say.

## Consequences

- A company gets the switch as soon as gold holds a quarter for it. No change of the site is needed.
- One stray quarter in a gold file turns on the switch and shows charts with one bar. Gold must keep
  such values out.
- A new card with quarterly data must use `isAnnualOnly` or the `view` that the page passes.

## Open Questions

- None.

## Sources

- The rule and the texts: [`src/lib/company/annualOnly.ts`](https://github.com/ironcapitaleu/frontend/blob/6ed8a20b3bdd113db5203c61f1d2d010e56a48ad/src/lib/company/annualOnly.ts), accessed 2026-12-28.
- The forms of a foreign company: STA-1186, as below.
- The scope: [STA-1186](https://linear.app/state-machine/issue/STA-1186), accessed 2026-12-28.
