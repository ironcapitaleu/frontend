# ADR 0053: The Screener Keeps Its Own Page

| Field | Value |
| ----- | ----- |
| Date | 2026-12-23 |
| Decided by | The project lead chose version A from a drawn alternative |
| Ticket | [STA-920](https://linear.app/state-machine/issue/STA-920), accessed 2026-12-23 |

## Context

The screener lives at `/screener`. The project lead asked on 2026-12-22 whether it can be a mode
of the home page that a switch turns on. The home page holds one search, which opens a company.

The choice binds the routes, the sitemap, the header links, and every link that a visitor shares.
Two versions were drawn with the real data of 2026-12-22, and the lead tried both:

- **A:** the screener is a page of its own at `/screener`.
- **B:** the screener is a mode of the home page at `/?view=screener`.

## Assumptions

- Most visitors of the home page look for one company. If most of them want to screen, B is open
  again.
- The header link is enough to find the screener. The code counts no visits per page on 2026-12-23,
  so only feedback can show that it is not.

## Decision

1. **The screener is a page of its own at `/screener`.** The home page holds no switch and no link
   to it under the search. The header opens it.
2. **The search does the same job on both pages.** It covers every company of `companies.json`,
   and it opens one company. On the screener, its last entry limits the table to the names that
   match. It does not narrow the table while the reader types, because a field that opens a company
   on one page and filters on the other has two meanings.
3. **`screener.json` loads on the screener only.** A visitor who only uses the home page never
   loads it.

## Options Considered

Drawn on 2026-12-22 and 2026-12-23 on the files of the gold release of 2026-12-22.

| | A: own page (chosen) | B: mode of the home page |
| --- | --- | --- |
| Controls on the home page | The search | The search and a switch of equal weight |
| Address | `/screener` | `/?view=screener` |
| Pages in the sitemap | No change | One fewer |
| Redirects | None | `/screener` to the mode |
| Load of `screener.json` (2.8 MB) | On the page | At the press of the switch |
| Rows on a phone | One more result row fits | The switch takes the space of one row |

- **A** keeps the home page calm and changes no address.
- **B** works, but its switch does what the header link already does.

## Consequences

- No route, redirect, or sitemap entry changes.
- The two pages share the search and the brand mark. A motion between them shows this
  ([ADR 0028](./0028-apex-brand-mark.md), Amendment 3).

## Sources

- The lead in the session of 2026-12-23: "Approve A and build". On the link under the search of the
  home page: "it just clutters it".
- The size of `screener.json`, and the drawn versions: the state-of-play comment of STA-920
  ([STA-920 comment `0d37e3a3`](https://linear.app/state-machine/issue/STA-920#comment-0d37e3a3),
  accessed 2026-12-23).
