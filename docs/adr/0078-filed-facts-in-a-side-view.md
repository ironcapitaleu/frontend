# ADR 0078: The Filed Facts of a Value Open in One Side View

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The agent of STA-1009. The owner asked for the provenance of each chart value |
| Ticket | [STA-1009](https://linear.app/state-machine/issue/STA-1009), accessed 2026-12-25 |

## Context

The company file names the filed facts behind a value in its section `provenance`. A user must be
able to check a value at the SEC, and then agree or disagree with our calculation. The first chart
is the free cash flow. Each other chart follows with
[STA-1060](https://linear.app/state-machine/issue/STA-1060), accessed 2026-12-25, so all charts
need one form.

[ADR 0005](0005-company-page-on-the-company-file.md) left the source cards out until a file names
the filing of each value. The file names it for the operating cash flow and the capital
expenditures.

One value can rest on many facts. The fourth quarter of the free cash flow of Snowflake for FY2026
rests on seven facts from two filings.

## Assumptions

- One list holds the facts of a value. A script counted the facts of each fiscal year and quarter in
  the section `provenance` of each file of the release of 2026-12-25. 12,641 of the 15,312 files name
  filed facts, and no value of the free cash flow in them has more than 24. The script is not in the
  repository. If a later chart has values with many more facts, the list needs groups.

## Decision

1. **A value opens a side view, `ValueFactsSheet`.** It is a sheet at the right, and at the bottom
   on a phone. Each chart uses this component.
2. **The view keeps the filed facts apart from our calculation.** "Filed facts" holds what the
   company filed, with a link to each filing. "Our calculation" holds the formula, the facts that
   count, and the facts that do not count with the reason. A user can disagree with the second
   part, and the first part stays the same.
3. **A value whose facts are not known says so.** The view never hides the gap.
4. **Amounts print in full**, such as `$1,221,942,000`, so that they match the filing.
5. **A bar opens the view of its value. A "Facts" button on the card opens it too.** Two selects
   in the view change the figure and the period, so the keyboard reaches each value.

## Options Considered

Compared on 2026-12-25 on card 1.4 with the cash flow of Snowflake.

| Option | Room for the seven facts of a derived quarter | Opens by touch | The chart stays in place |
| ------ | --------------------------------------------- | -------------- | ------------------------ |
| **A side view (chosen)** | Yes, it scrolls | Yes | Yes |
| The tooltip of the chart | No, a pointer cannot scroll it or click a link in it | No link by touch | Yes |
| The popover of `SourceTrigger` | It covers the chart, about 1,500 px tall | Yes | No |
| A panel under the chart | Yes | Yes | No, it moves the cards below |

- `SourceCard` lists the first ten inputs of a derived claim and counts the rest. A value here can
  have 24 facts. The card also has no place for a fact that does not count.

## Amendment 1: One List Also Holds the Facts of a TTM Value

Date: 2026-12-26. Decided by: the agent of STA-1060.

- **Reason:** a TTM value adds four quarters, and the count in "Assumptions" covers only a fiscal
  year or a quarter. A script counted the facts of each TTM value and each "Latest" value of the
  statement table in the release of 2026-12-26, over the 12,957 companies with filed facts. Of the
  148,566 values with facts, 145 have more than 24, and none has more than 40. The script is not in
  the repository.
- **Decision:** the view keeps one list without groups for these values too.
- **Consequences:** a value can list up to 40 facts, and "Our calculation" stands below them. If a
  later release has values with many more facts, the list needs groups.

## Amendment 2: One List Also Holds the Facts of an "Other …" Row

Date: 2026-12-26. Decided by: the agent of STA-1060.

- **Reason:** an "Other …" row of the statement table reads its total and each part, and the count of
  Amendment 1 leaves these rows out. A script counted the facts of each such row in TTM or
  "Latest", the newest fiscal year, and the newest quarter, in the release of 2026-12-26. Of the
  241,780 values with facts, 46 have more than 24, and none has more than 45. The script is not in
  the repository.
- **Decision:** the view keeps one list without groups for these rows too.
- **Consequences:** in the counted columns, a value lists up to 45 facts, not 40.

## Amendment 3: A Bar That Changes the Page Opens No View

Date: 2026-12-27. Decided by: the agent of STA-1060.

- **Reason:** a drag on the bars of card 4.1 picks a range
  ([ADR 0026](0026-pick-a-range-on-charts-of-levels.md)), and a click on the plot clears it. One
  click cannot also open the view.
- **Decision:** if a click or a drag on a bar already changes the page, only the "Facts" button
  opens the view. Such a click or drag picks a range, pins a period, or opens the parts of a bar.
  A tooltip is no such use, so Decision 5 holds for a bar that only shows its tooltip.
- **Consequences:** the select of the view reaches each period, so the reader can still open every
  value.

## Consequences

- A chart needs a map from its series to the lines that each value adds or subtracts.
- The view covers a part of the page while it is open.
- Most charts show no known facts until the file names them
  ([STA-1017](https://linear.app/state-machine/issue/STA-1017), accessed 2026-12-25).
- The source card, the "Sources" chip, and the sources index stay in the code, unused.

## Open Questions

- Whether the "Data" table opens the view from its cells. STA-1060 answers it.

## Sources

- The section `provenance` of the company file:
  [`case.json`](https://github.com/ironcapitaleu/arkad/blob/e63985fbd53191402aa78781a22c24d903681228/gold/tests/cases/files/provenance/case.json)
  and its folder `expected`, the contract test of `ironcapitaleu/arkad` at commit `e63985f`,
  accessed 2026-12-25.
