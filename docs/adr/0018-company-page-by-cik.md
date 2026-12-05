# ADR 0018: The Company Page Takes a CIK Where a Company Has No Ticker

| Field | Value |
| ----- | ----- |
| Status | Proposed. The project lead confirms |
| Date | 2026-12-05 |
| Deciders | The project lead |
| Ticket | [STA-784](https://linear.app/state-machine/issue/STA-784) (accessed 2026-12-05) |

## Context

The company page lives at `/companies/:symbol`. The page parses `:symbol` into a `Ticker` and asks
the `CompanySource` port for the company file. The file adapter looks the ticker up in
`companies.json`, which maps each company to its CIK, its name, and its tickers.

`companies.json` lists companies that have no ticker: their `tickers` entry is an empty list. The
home search of STA-784 lists such a company when its name matches, and a click must open its page.
STA-784 asks that such a company opens its page by CIK.

Terms:

- **CIK**: the number of ten digits under which SEC EDGAR files the reports of a company, such as
  `0000320193`.
- **Ticker**: the value object `Ticker`. It accepts at most 10 characters of `A` to `Z`, digits,
  `.` and `-`, with a `.` or `-` only between two letters or digits.

Once a page links to `/companies/<cik>`, people bookmark and share the URL. A change of the URL
scheme then breaks those links. The choice binds the home search, the company page, and each later
page that links to a company, such as the screener preview.

## Decision

1. **The URL names a company by its first ticker that `Ticker.parse` accepts.** A company without
   such a ticker gets its CIK of ten digits in the same URL part: `/companies/0000320193`.
2. **A CIK travels through the app as a `Ticker` value.** Ten digits pass `Ticker.parse`, so the
   page and the `load` method of the port stay as they are. The file adapter resolves a CIK to
   itself, next to each ticker.
3. **A test of `Ticker` guards the CIK.** A change of the rules of `Ticker` that rejects ten digits
   fails that test.

## Options Considered

Read on 2026-12-05 on commit `fcbceac` of `feat/home-search`.

| Option | New route | New value object | Files that change |
| ------ | --------- | ---------------- | ----------------- |
| **A (chosen): the CIK in `:symbol`, held as a `Ticker`** | None | None | The adapter index, one test |
| B: a route of its own, `/companies/cik/:cik`, with a `Cik` value object | 2, for the overview and the tabs | `Cik` | The routes, the page, the tab links, the port, the adapter |
| C: one URL part, with a `CompanySymbol` union of `Ticker` and `Cik` in the port | None | `Cik`, `CompanySymbol` | The page, the port, every source and every fake |

- A needs no change to the page, the tabs, or the port, because `Ticker.parse` already accepts ten
  digits.
- B gives the CIK its own type and its own URL, but it doubles the routes and the tab links, and
  each later link to a company must pick one of two routes.
- C names the CIK in the type system, but every fake source and every inline source of the tests
  changes its signature.

## Consequences

- A company without a ticker has a page, and the home search opens it.
- A CIK URL works as long as `Ticker` accepts ten digits. The test of decision 3 guards it.
- A ticker of ten digits would collide with a CIK in the index of the adapter, and the entry later
  in `companies.json` wins. No such ticker is known, but no check rejects one.
- The type does not tell a CIK from a ticker. A reader of the port learns the rule from its JSDoc.

## Open Questions

- How many companies of the live `companies.json` have no ticker. The file of `arkadic.dev` was not
  readable from the build session, so the count is open. The six gold fixtures all have a ticker.
- If `Ticker` must change its rules, for example a shorter cap, option B or C reopens the decision.

## Sources

- The rules of `Ticker`: `src/lib/domain/ticker.ts` at commit `fcbceac`.
- The routes of the company page: `src/App.tsx` at commit `fcbceac`.
- The columns of `companies.json`: `src/test/fixtures/company/companies.json` at commit `fcbceac`,
  a copy of `gold/fixtures/companies.json` of `ironcapitaleu/arkad`.
- The DoD of STA-784: ([STA-784](https://linear.app/state-machine/issue/STA-784), accessed
  2026-12-05).
