# ADR 0035: Masthead Name Size on Phones from Its Longest Word

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-16 ([ironcapitaleu/frontend#577](https://github.com/ironcapitaleu/frontend/pull/577), accessed 2026-12-16) |
| Date | 2026-12-16 |
| Deciders | The project lead |
| Ticket | None |

## Context

[ADR 0034](./0034-company-names-in-capitals.md) shows every company name in capitals. Capitals are
wider than lower case, so on a phone one long word of a name no longer fits on one line of the
masthead. At `text-4xl`, `REGENERON PHARMACEUTICALS INC` broke as `PHARMACEUTICA` and `LS`. On
2026-12-16 the project lead saw this break and said: "it should fit on one word on a phone I feel".

The choice binds the `h1` of the company masthead on a phone. The desktop size stays `md:text-48`.

## Decision

1. **On a phone the masthead name takes its size from its longest word.** A longest word of up to
   12 letters keeps `text-4xl`. Up to 15 letters takes `text-3xl`. A longer word takes `text-2xl`.
2. **A word too long for `text-2xl` still breaks inside the word** (`break-words`), so the page
   never scrolls sideways. On a 320 px phone that is a word of more than about 18 letters.

## Options Considered

Measured on 2026-12-16 in the Vitest Storybook project in Chromium, at the story viewport `mobile1`
(320 px), Playfair Display, weight 500. There `text-4xl` renders at 33.75 px, `text-3xl` at 27 px,
and `text-2xl` at 22.5 px. The text box of the masthead is 266 px wide in the story and 284 px on
the company page at 320 px. A wider phone has a wider box.

| Word | Letters | `text-4xl` | `text-3xl` | `text-2xl` |
| ---- | ------- | ---------- | ---------- | ---------- |
| `INCORPORATED` | 12 | 262 px | 210 px | 175 px |
| `SEMICONDUCTOR` | 13 | 294 px | 235 px | 196 px |
| `PHARMACEUTICALS` | 15 | 325 px | 260 px | 217 px |
| `BIOPHARMACEUTICALS` | 18 | 383 px | 306 px | 255 px |
| `TELECOMMUNICATIONS` | 18 | 395 px | 316 px | 263 px |
| `ELECTROMECHANOTHERAPY` | 21 | 477 px | 382 px | 318 px |
| `WWWWWWWWWWWW` | 12 | 375 px | 300 px | 250 px |

| Option | Long word on one line | Short name keeps its size | Cost |
| ------ | --------------------- | ------------------------- | ---- |
| **A (chosen): size by the longest word** | Up to about 18 letters | Yes | One pure function and three classes |
| B: break inside the word | No | Yes | None |
| C: hyphenate (`hyphens: auto`) | No, the word breaks with a hyphen | Yes | Needs a hyphenation dictionary in the browser |
| D: one smaller size on every phone | Up to about 15 letters | No | One class |
| E: fit the text to the box in script | Yes | Yes | A resize observer and a layout shift on load |

- A keeps short names large and fits every word up to about 18 letters on the narrowest phone,
  with no script.
- B is the break the project lead rejected.
- C still breaks the word, and adds a hyphen to a name.
- D shrinks every name for the sake of a few.
- E measures in the browser after the first paint, so the name jumps.

## Consequences

- A name of short words, such as `APPLE INC.`, keeps `text-4xl` on a phone.
- A name with a long word reads smaller than other names on a phone.
- The limits count letters, not widths. A word of wide letters, such as `W` or `M`, fits fewer
  letters than the table above, so a word of 12 wide letters breaks at `text-4xl`. No filed name
  of that shape is known.
- At 320 px the limits leave a few pixels: `INCORPORATED` takes 262 of 266 px in the story. A
  change of the font, the weight, the type scale, or the phone padding moves the limits.

## Open Questions

- A change of the masthead font, the type scale, or the page padding on a phone reopens the
  limits. Measure again with the same words at 320 px.

## Sources

- Widths: a play test in the Vitest Storybook project on commit 8e704a2 on 2026-12-16. It set each
  word in an `h1` with the classes `font-classic font-medium` and each size class at the viewport
  `mobile1`, and read its width and font size.
- The box of the company page: `NvidiaOverviewOnPhone` in Storybook at a 320 px viewport on commit
  8e704a2 on 2026-12-16.
- The break of `PHARMACEUTICALS`: the `LongNamePhone` story on commit 46e6904, screenshot on
  2026-12-16.
