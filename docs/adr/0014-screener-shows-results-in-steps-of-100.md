# ADR 0014: The Screener Shows Its Results in Steps of 100

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-05 ([STA-746 comment `3bd81df4`](https://linear.app/state-machine/issue/STA-746#comment-3bd81df4), accessed 2026-12-05). The reset of the step in Decision 3: [STA-746 comment `2eca2abe`](https://linear.app/state-machine/issue/STA-746#comment-2eca2abe), accessed 2026-12-05 |
| Date | 2026-12-05 |
| Deciders | The project lead |
| Ticket | [STA-746](https://linear.app/state-machine/issue/STA-746/frontend-load-the-screener-from-screenerjson-with-loading-and-error) (accessed 2026-12-05) |

## Context

STA-746 makes the screener page read `screener.json` of the gold files. The gold file with
`as_of` 2026-12-05 lists 15,299 companies. The page draws one table row and one phone card for each
result, so a page that draws every result renders all 15,299 rows on load and again on each
keystroke in the search.

The choice binds the screener table, the phone cards, and each later ticket that adds rows or
columns to them, such as the column picker (STA-734) and the filter rail (STA-730).

## Decision

1. **The table and the phone cards show the first 100 results.** A "Show N more" button below
   them adds the next 100, and N is the number it adds.
2. **The count, the medians, the sort, and the filters cover every result.** Only the drawing
   stops at the shown rows.
3. **A change of the search or the sort shows the first 100 results again.** The step belongs to
   one search and one sort, so a keystroke never draws more than 100 rows.

## Amendment 1: Steps of 25

Date: 2026-12-23. Decided by: the project lead, who said that 100 companies at once are far too many.
The agent of [STA-926](https://linear.app/state-machine/issue/STA-926) (accessed 2026-12-23) chose
the number 25.

- **Reason:** a row of the table is 38 px high, so 100 rows take 3,800 px, more than four screens of
  900 px. 25 rows take 950 px, about one screen. A reader who wants more companies presses "Show
  more", and a reader who looks for some of them sorts or filters.
- **Decision:** the first step and each further step hold 25 results. This replaces the number 100
  in Decisions 1 and 3. Every other part of the decision stays.
- **Consequence:** a reader who scans a long list presses the button four times as often. A new
  search or a new sort draws 25 rows, fewer than the 100 rows of the measurement below.

## Options Considered

Measured on 2026-12-05 in headless Chromium through `vitest --project storybook`, on commit
`381c6c6`, with 15,299 made-up rows. "Keystroke" is the time from one
character in the search to the next paint.

| Option | First render | Keystroke | New dependency |
| ------ | ------------ | --------- | -------------- |
| **A (chosen): steps of 100, "Show more"** | 191 ms | 269 ms | None |
| B: draw every result | 6,225 ms | 7,119 ms | None |
| C: a virtual list | Not measured | Not measured | A virtual list library, or code of our own for the table and the cards |
| D: numbered pages | Same as A | Same as A | None |

- A draws at most 100 rows at first, so the page renders in about the time of the six fixture
  companies.
- B freezes the page for seconds on each keystroke.
- C keeps one long list, but it must measure rows of two layouts, the table and the cards, and the
  sticky header and the sideways scroll of the table. No library is in the project for it.
- D adds a control that splits the result set into pages. The reader loses the rows of the earlier
  page when they move on. A keeps the rows that the reader already read.

## Consequences

- The page renders fast with a file of thousands of companies.
- The reader presses "Show more" to read past row 100. Browser search, Ctrl+F, finds only the
  shown rows. The search box of the page finds every company.
- A new search or a new sort shows 100 rows again, so the reader presses "Show more" again to read
  past row 100. Without the reset, a reader who showed 2,100 rows waits about 1 s per keystroke,
  by the times above.

## Open Questions

- If a later ticket needs every row on screen at once, such as a print view, a virtual list (C)
  reopens the decision.

## Sources

- The decisions of the project lead: [STA-746 comment `3bd81df4`](https://linear.app/state-machine/issue/STA-746#comment-3bd81df4)
  and its reply [`2eca2abe`](https://linear.app/state-machine/issue/STA-746#comment-2eca2abe),
  accessed 2026-12-05.
- The count of 15,299 companies: `screener.json` of the gold files of development, `as_of`
  2026-12-05, read on 2026-12-05.
- The times: a temporary story that rendered `StockScreener` with 15,299 rows from
  `makeScreenerRow`, run with `npx vitest --run --project storybook` on 2026-12-05. Option B set
  the step to 100,000.
