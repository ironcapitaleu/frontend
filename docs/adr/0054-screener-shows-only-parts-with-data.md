# ADR 0054: The Screener Shows Only Parts With Data

| Field | Value |
| ----- | ----- |
| Date | 2026-12-05 |
| Decided by | The project lead |
| Ticket | [STA-789](https://linear.app/state-machine/issue/STA-789), accessed 2026-12-23 |

## Context

The screener reads `screener.json` of the gold files. The file holds no price, no country, and no
industry name. Filters that readers know from other screeners, such as market cap and P/E, need
these fields.

The first design of the screener showed such parts as disabled controls, with the line "Waits for
prices" or "Waits for data". The choice binds every column, filter, and ready-made choice of the
screener.

## Decision

1. **The screener shows no control, column, or value without data.** It shows no disabled control
   and no sample value in its place.
2. **A part appears when its field exists.** Until then a design document lists it for a later
   ticket.

## Options Considered

Compared on 2026-12-05.

| Option | What the reader sees | Dead controls |
| ------ | -------------------- | ------------- |
| **Show parts with data only (chosen)** | Controls that work | None |
| Show the other parts as disabled | Four presets, ten columns, and their filters that do nothing | All of them |
| Show sample values | Figures that are not true | None |

- A control that does nothing takes space from one that works.
- A sample value on a page of real filings is a false figure.

## Consequences

- A reader who looks for P/E finds no hint that it comes later.
- Market cap and P/E wait for prices (STA-281).

## Open Questions

- The industry filter needs an industry column in `screener.json`. On 2026-12-23, each company file
  holds a SIC code, and 207 of the 6,140 active companies have no usable one.

## Sources

- The decision of the lead of 2026-12-05, recorded in the description of STA-789 on that date:
  remove every visual for data we do not have, and use no mock data for it.
- [ADR 0005](./0005-company-page-on-the-company-file.md): the company page follows the same rule.
- The SIC count: every active company file of `arkadic.dev`, read on 2026-12-23. 206 hold no code,
  and one holds `0000`.
