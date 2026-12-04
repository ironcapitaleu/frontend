# ADR 0005: The Company Page Shows What the Company File Holds

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-04 ([STA-698 comment `40d9e4e3`](https://linear.app/state-machine/issue/STA-698/design-chart-first-company-page-on-the-gold-files#comment-40d9e4e3), accessed 2026-12-04) |
| Date | 2026-12-04 |
| Deciders | The project lead |
| Ticket | [STA-698](https://linear.app/state-machine/issue/STA-698) |

## Context

The company page followed a design of seven tabs that the lead approved on 2026-09-24: Overview,
Financials, Valuation, Shareholder returns, Relationships, Management, and Filings. It ran on
made-up sample data for one company. Every figure opened a source card that named its filing. The
`CompanyGateway` port had one method per tab, shaped after the sample data.

The MVP Integration epic puts real data on the page. The page reads one gold file per company,
`companies/{cik}.json`, schema version 1, from `ironcapitaleu/arkad`. On 2026-12-04 the file holds
five blocks: `company`, `financials` (annual and quarterly), `shares`, `segments`, and `filings`.
It holds no prices, no ownership, no management data, and no filing per value.

On 2026-12-04 the lead asked to bring the prototype dashboard to the company page: tabs for the
statements, an Annual / Quarterly switch, and charts of margins, growth, free cash flow, cash
against debt, shares outstanding, and segments (STA-698, accessed 2026-12-04).

The choice binds the build tickets of the "Company page" milestone, the file adapter of the
"Adapters" milestone, and the public URLs of the company page.

Terms:

- **Company file**: `companies/{cik}.json`, schema version 1.
- **Source card**: the card that names the filing, line, and XBRL tag of one figure.

## Decision

1. **The company page shows what the company file holds, and nothing that waits for data.** It
   has five tabs, in this order: Overview, Financials, Segments, Shareholder returns, and Filings.
   Segments is a tab of its own.
2. **The tabs that wait for data leave the strip.** Valuation waits for prices. Relationships and
   Management wait for gold data that the epic does not build. Their URLs redirect to Overview.
3. **The page shows no source cards until the file names the filing of each value.** The
   masthead names the date of the data, and the Filings tab lists every filing.
4. **The port returns the five blocks of the file.** The file adapter fetches the company file
   once and maps each block to an app-owned section: company, financials, shares, segments, and
   filings. A tab reads the sections it needs.

## Options Considered

Drawn on 2026-12-04 on the
[design canvas](https://claude.ai/artifact/TnD2L1fbpUsAqbsrG7UqJd) (accessed 2026-12-04), on the
gold fixtures of Apple, Microsoft, Alphabet, Amazon, Meta, and NVIDIA from `arkad/gold/fixtures/`.

| Question | Chosen | Other options |
| -------- | ------ | ------------- |
| Tabs | Five tabs, Segments a tab of its own | Four tabs, with segment revenue as a card on Overview. Seven tabs, three of them empty |
| Source cards | Drop them until a schema version names the filing of each value | Block the page on that schema version |
| Port | One fetch, five sections that follow the file | One method per tab, each mapped from the same file |

The lead chose each option in the session of 2026-12-04, through a form with these questions:

- Tabs: "Five tabs (Recommended)". The fixtures hold segment revenue and operating income for
  every fiscal year, with losses for Meta, Alphabet, and Amazon, so two charts and a table fill a
  tab. A card on Overview has room for the revenue only.
- Sources: "Drop for the MVP (Recommended)". A schema version that names the filing of each value
  is not planned on 2026-12-04, so blocking the page on it blocks the epic.
- Port: "One file, five sections (Recommended)". The file has one block per section. One method
  per tab maps the same block more than once, such as `financials` for Overview, Financials, and
  Shareholder returns.

## Consequences

- The URLs `/companies/:symbol/valuation`, `/relationships`, and `/management` redirect to
  Overview. A link to them keeps working.
- The card numbers change on every tab, because Segments takes row 3 of the strip.
- The source card, the "Sources" chip, and the sources index stay in the code, unused, until the
  file names the filing of each value. A build ticket decides whether to delete them.
- The sample adapter and the per-tab methods of `CompanyGateway` go away with the file adapter.
- Checks by Area, Key Figures, Profile, and the print summary leave the page. Each needs a design
  of its own on the gold data.
- The decision does not cover the screener or Side by Side. Both read gold files of their own.

## Open Questions

- Valuation returns when the price vendor of
  [STA-281](https://linear.app/state-machine/issue/STA-281) delivers prices. That event reopens
  the tab strip.
- The source cards return with a schema version of the company file that names the filing of each
  value. No ticket plans it on 2026-12-04.

## Sources

- [STA-698](https://linear.app/state-machine/issue/STA-698), the description and the answers of
  the lead in the session of 2026-12-04, accessed 2026-12-04.
- `gold/contract/company.schema.json` and `gold/fixtures/companies/*.json` in
  `ironcapitaleu/arkad` at commit `65c781e`, accessed 2026-12-04. The fixtures hold segment
  operating losses: Meta "Reality Labs" down to −$19.2B, Alphabet "Other Bets" down to −$7.5B,
  Amazon "International" down to −$7.7B.
- [Linear document "Prototype Dashboard: Statements, Margins, Shares, and Segments From
  Silver"](https://linear.app/state-machine/document/prototype-dashboard-statements-margins-shares-and-segments-from-silver-9c8bd48d0622),
  accessed 2026-12-04.
