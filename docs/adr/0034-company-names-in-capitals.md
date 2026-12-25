# ADR 0034: Company Names in Capitals from the Filed Name

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-16 ([ironcapitaleu/frontend#576](https://github.com/ironcapitaleu/frontend/pull/576), accessed 2026-12-16). The wording of the cost of option A in Options Considered confirmed by the project lead on 2026-12-16 ([ironcapitaleu/frontend#585](https://github.com/ironcapitaleu/frontend/pull/585), accessed 2026-12-16) |
| Date | 2026-12-15 |
| Deciders | The project lead |
| Ticket | None |

## Context

[ADR 0031](./0031-company-names-in-title-case.md) turns each company name filed in capitals to
title case, with rules that guess which words are acronyms. On 2026-12-15 the project lead saw the
masthead of JPMorgan Chase read `Jpmorgan Chase & Co` and asked for capitals: "Actually title case
is terrible, see for Jpmorgan Chase & Co it looks a bit dumb. All Caps looks better here". Asked
where capitals apply, the project lead chose every place.

The rules of ADR 0031 cannot tell an acronym or a brand from a word. `JPMORGAN` reads `Jpmorgan`,
and `NVIDIA` reads `Nvidia`. Only a curated name fixes such a word, and the gold files hold none.

The choice binds every place that shows a company name, as ADR 0031 lists: the home search, the
search and the chips of Side by Side, the chart legends, the company masthead, the screener table,
and the screener preview. This ADR uses the terms **filed name** and **readable name** as ADR 0031
defines them.

## Decision

1. **The readable name of a company is its filed name in capitals, without a state tag at its
   end.** A filed name in mixed case, such as `AppLovin Corp`, turns to capitals too, so every list
   reads in one case. No rule guesses an acronym.
2. **The readers of the three gold files apply the rule, once,** as ADR 0031, decision 2 says. The
   search matches the readable name, and no component formats a name again.

## Amendment 1: Search Engines Get the Name as Filed

Date: 2026-12-25.

**Reason.** A search result shows the title of the page. On 2026-12-25 the project lead approved the
proposal "Write names normally" for search results, with `Apple Inc.` in place of `APPLE INC.`.

**Decision.** The title and the description of the document, the structured data, and the summary in
the HTML of a company page show the filed name without its state tag. The case stays as filed, so a
name filed in capitals, such as `NVIDIA CORP`, stays in capitals. Every other part of a page keeps
the readable name in capitals.

**Consequences.** 3,302 of the 5,182 companies in the sitemap get a name in mixed case, 64%, counted
on 2026-12-25 with `listedCompanies` and `untaggedName` over the gold files of 2026-12-24. The title
in the browser tab shows the filed name, and the masthead of the app shows capitals. A visitor
without JavaScript sees the filed name in the masthead of the summary. No rule guesses the case of a
name.

## Options Considered

The counts come from [ADR 0031](./0031-company-names-in-title-case.md), measured on 2026-12-12 on
the gold files of the `dev` release: 15,299 names, of which 11,690 are filed in capitals.

| Option | Names it changes | Names that read wrong | One case in a list |
| ------ | ---------------- | --------------------- | ------------------ |
| **A (chosen): capitals everywhere** | 3,609 names in mixed case | None by a guess. A brand in mixed case loses its case, such as `APPLOVIN CORP` | Yes |
| B: the filed name as it is | None | None | No: 11,690 in capitals, 3,609 in mixed case |
| C: capitals in the masthead only, title case elsewhere | The masthead | As ADR 0031 outside the masthead, such as `Jpmorgan` in the search | No: two forms of one name on one page |
| D: title case, as ADR 0031 | 11,690 names in capitals | Acronyms and brands of four letters or more, such as `Jpmorgan` and `Nvidia` | Yes |

- A reads every name right and keeps one case, with no rule that guesses.
- B keeps the uneven list that ADR 0031 fixed.
- C shows one company under two names, as option D of ADR 0031 did.
- D is the rule the project lead rejected.

## Consequences

- No name reads wrong by a guess. `JPMORGAN CHASE & CO` and `NVIDIA CORP` read as filed.
- A brand in mixed case loses its case, such as `APPLOVIN CORP` for `AppLovin Corp`.
- A name in capitals is wider than the same name in title case, so a long name wraps sooner in the
  masthead and truncates sooner in a chip.
- A test that names a company in title case fails. Tests name the readable name in capitals.
- The decision does not cover the names of segments, regions, officers, or subsidiaries. They keep
  their filed form.

## Open Questions

- Whether `arkad` adds a display name to the gold files, as ADR 0031 asks. When it does, the
  readers take that name, and this ADR is superseded.

## Sources

- The request of the project lead in the chat of 2026-12-15, quoted in "Context", with a
  screenshot of the masthead of JPMorgan Chase.
- The answer of the project lead in the chat of 2026-12-15 to "Company names: where should all
  caps apply?": "All caps everywhere (Recommended)".
- [ADR 0031](./0031-company-names-in-title-case.md): the counts of names, measured on 2026-12-12.
