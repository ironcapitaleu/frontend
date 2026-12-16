# ADR 0035: Masthead Name Size on Phones from Its Longest Word

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-16 ([ironcapitaleu/frontend#577](https://github.com/ironcapitaleu/frontend/pull/577), accessed 2026-12-16) |
| Date | 2026-12-16 |
| Deciders | The project lead |
| Ticket | None |

## Context

[ADR 0034](./0034-company-names-in-capitals.md) shows every company name in capitals. Capitals are
wider than lower case, so on a 390 px phone one long word of a name no longer fits on one line of
the masthead. At the masthead size of 36 px, `REGENERON PHARMACEUTICALS INC` broke as
`PHARMACEUTICA` and `LS`. On 2026-12-16 the project lead saw this break and said: "it should fit on
one word on a phone I feel".

The choice binds the `h1` of the company masthead on a phone. The desktop size stays at 48 px.

## Decision

1. **On a phone the masthead name takes its size from its longest word.** A longest word of up to
   12 letters keeps 36 px (`text-4xl`). Up to 15 letters takes 30 px (`text-3xl`). A longer word
   takes 24 px (`text-2xl`).
2. **A word longer than 19 letters still breaks inside the word** (`break-words`), so the page
   never scrolls sideways.

## Options Considered

Measured on 2026-12-16 in Storybook in Chromium at a viewport of 390 px, Playfair Display, weight
500. The text box of the masthead on a phone is about 300 px wide.

| Word | Letters | 36 px | 30 px | 24 px |
| ---- | ------- | ----- | ----- | ----- |
| `INCORPORATED` | 12 | 279 px | 233 px | 186 px |
| `SEMICONDUCTOR` | 13 | 314 px | 262 px | 209 px |
| `PHARMACEUTICALS` | 15 | 346 px | 289 px | 231 px |
| `BIOPHARMACEUTICALS` | 18 | 409 px | 340 px | 272 px |
| `TELECOMMUNICATIONS` | 18 | 421 px | 351 px | 281 px |
| `WWWWWWWWWWWW` | 12 | 400 px | 333 px | 267 px |

| Option | Long word on one line | Short name keeps its size | Cost |
| ------ | --------------------- | ------------------------- | ---- |
| **A (chosen): size by the longest word** | Up to about 19 letters | Yes | One pure function and three classes |
| B: break inside the word | No | Yes | None |
| C: hyphenate (`hyphens: auto`) | No, the word breaks with a hyphen | Yes | Needs a hyphenation dictionary in the browser |
| D: one smaller size on every phone | Up to about 15 letters | No | One class |
| E: fit the text to the box in script | Yes | Yes | A resize observer and a layout shift on load |

- A keeps short names large and fits every word up to about 19 letters, with no script.
- B is the break the project lead rejected.
- C still breaks the word, and adds a hyphen to a name.
- D shrinks every name for the sake of a few.
- E measures in the browser after the first paint, so the name jumps.

## Consequences

- A name of short words, such as `APPLE INC.`, keeps 36 px on a phone.
- A name with a long word reads smaller than other names on a phone.
- The limits count letters, not widths. A word of wide letters, such as `W` or `M`, fits fewer
  letters than the table above, so a word of 12 wide letters breaks at 36 px. No filed name of
  that shape is known.
- A change of the font, the weight, or the phone padding moves the limits.

## Open Questions

- A change of the masthead font or the page padding on a phone reopens the limits. Measure again
  with the same words.

## Sources

- Widths: a Playwright script in Storybook on commit 46e6904 on 2026-12-16. It set each word in a
  span with the classes `font-classic font-medium` at 36, 30 and 24 px and read its width.
- The break of `PHARMACEUTICALS`: the `LongNamePhone` story on commit 46e6904, screenshot on
  2026-12-16.
