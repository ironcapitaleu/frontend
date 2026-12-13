# ADR 0031: Company Names in Title Case from the Filed Name

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-13 ([ironcapitaleu/frontend#511](https://github.com/ironcapitaleu/frontend/pull/511), accessed 2026-12-13) |
| Date | 2026-12-12 |
| Deciders | The project lead |
| Ticket | None |

## Context

The gold files name each company as it is filed with the SEC. Most names are in
capitals, and many end in a state tag, such as `BANK OF AMERICA CORP /DE/`.
Other names are in mixed case, such as `AppLovin Corp`. The company search
showed both kinds of name in one list, and the owner found it uneven.

The choice binds every place that shows a company name: the home search, the
search and the chips of Side by Side, the chart legends, the company
masthead, the screener table, and the screener preview.

In this ADR, a **filed name** is the `name` of `companies.json`, of a company
file, or of `screener.json`. A **readable name** is the filed name after the
rules of `readableName` in `src/lib/company/name.ts`.

## Decision

1. **The app shows the readable name of a company, and reads it from the
   filed name with fixed rules.** Each word in capitals turns to title case.
   Words of three letters or fewer, words without a vowel, and words with a
   digit or `&` keep their capitals, because they are most often acronyms. A
   state tag at the end of the name drops.
2. **The readers of the three gold files apply the rules, once.** The search
   matches the readable name, and no component formats a name again.

## Options Considered

Measured on 2026-12-12 on the gold files of the `dev` release.

| Option | Names it changes | Work outside this repository | Names that read wrong |
| ------ | ---------------- | ---------------------------- | --------------------- |
| **A (chosen): rules in the readers** | 11,690 of 15,299 names in capitals, 424 state tags | None | Acronyms of four letters or more, such as `Nvidia` for `NVIDIA` |
| B: the filed name as it is | None | None | None, but 11,690 names read in capitals next to mixed-case names |
| C: a display name in the gold files | All | A new field in `arkad` and a new schema version | None, once the data holds a curated name |
| D: the rules in the search only | The search rows | None | As A, and the chip next to the search shows another name |

- A gives one even name on every page now, with no change to the data.
- B keeps the uneven list the owner asked to fix.
- C is the clean end state, but it waits on work in `arkad`. A curated name
  replaces the rules of A without a change to any component.
- D shows one company under two names on the same page.

## Consequences

- Every page shows one name for a company.
- The rules guess. An acronym of four or more letters reads in title case,
  such as `Nvidia`, and a short word that is not an acronym keeps its capitals
  unless the list of common short words holds it.
- A test that names a company by its filed name in capitals fails. Tests name
  the readable name.
- The decision does not cover the names of segments, regions, officers, or
  subsidiaries. They keep their filed form.

## Open Questions

- Whether `arkad` adds a display name to the gold files (option C). When it
  does, the readers take that name, and this ADR is superseded.

## Sources

- The count of names in capitals: `python3` over `public/data/companies.json`
  of the `dev` release, counting names without a lower case letter: 11,690 of
  15,299, on 2026-12-12.
- The count of state tags: the same file, counting names that end in a tag of
  two or three capitals after a slash or a backslash: 417 with a slash and 7
  with a backslash, on 2026-12-12.
