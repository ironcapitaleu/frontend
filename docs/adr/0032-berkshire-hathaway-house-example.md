# ADR 0032: Berkshire Hathaway as the House Example

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-13 ([ironcapitaleu/frontend#512](https://github.com/ironcapitaleu/frontend/pull/512), accessed 2026-12-13) |
| Date | 2026-12-13 |
| Deciders | The project lead |
| Ticket | None |

## Context

The product shows example companies in several places. The search footer
names one in its legend and in the line it shows after a bare prefix, such as
`ticker:`. The old search page names one in its placeholder and in its quick
searches. Before this decision, the old search page named Apple and `AAPL`,
and the other places named no example. The new footer needs an example for
each of its three fields.

The choice binds every place that shows an example company: a hint, a legend,
a placeholder, or an empty state, in every search and on every page.

In this ADR, the **house example** is the one company these places name. The
**SEC ticker** is the ticker as the SEC files it. The gold file
`companies.json` holds it in its `tickers` column.

## Decision

1. **The house example is Berkshire Hathaway.** Every place that shows an
   example company names it, and no other company.
2. **An example is written as a person types it into the search.** The ticker
   is `brk-b`, the CIK is `1067983`, and the name is `berkshire`, in lower
   case.
3. **The ticker is the SEC ticker, `BRK-B`, not the exchange form `BRK.B`.**
   The search still finds BRK-B when a person types `brk.b`, because it reads a
   dot in a ticker as a dash.

## Amendment 1: The About Page Shows a Figure of Apple

Date: 2026-12-25. Decided by the owner, in the chat
([ironcapitaleu/frontend#835](https://github.com/ironcapitaleu/frontend/pull/835), accessed
2026-12-25).

**Context.** The About page takes one real figure back to its report. The design showed the free
cash flow of Apple for the fiscal year 2026: 136.056 billion USD, from an operating cash flow of
145.097 billion USD and capital expenditures of 9.041 billion USD. Both come from the annual report
that Apple filed on 2026-11-03. The owner was not sure about the example, and said: "let's keep it
like that for now".

**Decision.** The worked example of the About page names Apple. Every other place that shows an
example company keeps decision 1.

**Consequences.**

- The product shows two example companies. The one on the About page is a fact with its source, not
  a hint of what to type.
- The figure belongs to one fiscal year and names it, so it stays true after the next report.
- The owner can change the example. The new example needs its figures from the gold file, and
  its tags and its filing from the SEC.

**Source.** The file `/data/companies/0000320193.json` of arkadic.com, read on 2026-12-25 (`as_of`
2026-12-24): `lines.OperatingCashFlow`, `lines.CapitalExpenditures`, and
`metrics.free_cash_flow` for the period that ended on 2026-09-26. The tags under the two values,
the filing `0000320193-26-000026`, and its date come from the SEC, read on 2026-12-25:
`https://data.sec.gov/api/xbrl/companyconcept/CIK0000320193/us-gaap/<tag>.json`, with the tag
`NetCashProvidedByUsedInOperatingActivities` or `PaymentsToAcquirePropertyPlantAndEquipment`.

## Options Considered

Read on 2026-12-13 from the gold file `companies.json` (schema version 2,
`as_of` 2026-12-13).

| Option | One company for all three fields | Ticker as the SEC files it |
| ------ | -------------------------------- | -------------------------- |
| **A (chosen): Berkshire Hathaway, `brk-b`** | Yes: `BRK-B`, `0001067983`, `BERKSHIRE HATHAWAY INC` | Yes |
| B: Berkshire Hathaway, `brk.b` | Yes | No. The gold file holds no ticker with a dot |
| C: Apple, `aapl` | Yes | Yes |

- A names one company in every place, so a reader meets one example and
  learns it once. The dash of `brk-b` also shows the reader how the product
  writes a ticker with a class.
- A writes the ticker as the source of the data writes it. The SEC is the
  authoritative source of the product, so the example matches what the
  product shows in its results.
- B matches the form of an exchange or a broker, but no row of the results
  shows a dot.
- C also names one company, and its ticker has no class suffix, so it shows
  no dash. The project lead chose Berkshire Hathaway as the house example in
  the session of [ironcapitaleu/frontend#512](https://github.com/ironcapitaleu/frontend/pull/512)
  (accessed 2026-12-13).

## Consequences

- One company stands for the product in every example. The name ties to the
  research of filings, which suits the product.
- A new place that shows an example company names Berkshire Hathaway, written
  as a person types it.
- The old search page holds Berkshire Hathaway in its sample data, so its
  placeholder example finds a company.
- The decision does not cover code documentation, such as JSDoc, or test
  fixtures. Those keep their own examples.
- The decision does not cover a case that needs a second company, such as a
  comparison in Side by Side. The second company stays open.

## Open Questions

- If the SEC changes the ticker of Berkshire Hathaway, or the gold file drops
  `BRK-B`, the examples change with it. The project lead decides a new example
  if the company leaves the gold file.

## Sources

- `companies.json` of the gold release read on 2026-12-13 (schema version 2,
  `as_of` 2026-12-13): row `0001067983`, name `BERKSHIRE HATHAWAY INC`,
  tickers `BRK-B` and `BRK-A`. Command:
  `python3 -c "import json; d=json.load(open('public/data/companies.json')); c=d['columns']; i=c['cik'].index('0001067983'); print(c['name'][i], c['tickers'][i])"`.
- `matchCompanies` in `src/lib/company/search.ts` at commit `79e4f7f` on
  `dev`: a dot in a ticker reads as a dash.
