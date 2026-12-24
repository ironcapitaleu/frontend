# ADR 0058: Text Fields Have 18 px on Touch Screens

| Field | Value |
| ----- | ----- |
| Date | 2026-12-23 |
| Decided by | The agent of STA-980 |
| Ticket | [STA-980](https://linear.app/state-machine/issue/STA-980), accessed 2026-12-23 |

## Context

iOS Safari zooms in when a reader taps a text field with a small font. The zoom can hide the buttons
beside the field, such as "Show" below the fields "From" and "To" of the screener. The shared
`Input` had 13.5 px on a phone, because `text-base` is 0.75 rem and 1 rem is 18 px.

The choice binds each text field of the site: `Input`, `Textarea`, the chips field of `Combobox`,
the name of a feedback mark, the subject select of the contact page, and each later field.

## Assumptions

- iOS Safari zooms in on a field below 16 px, and not on one of 16 px or more. No primary source
  and no real iPhone confirmed this. A tap on a field of 18 px that zooms the page shows it to be
  false.
- 1 rem is 18 px on the screen. With a root of 16 px, `text-xl` has 16 px, the assumed limit.

## Decision

1. **A text field has `text-xl`, 18 px, below 768 px, and also at each width with a coarse
   pointer.** One of the two conditions is enough. The second one covers a phone in landscape,
   which can be wider than 768 px.
2. **With a mouse from 768 px on, a field keeps its own size.** For most fields this is `text-sm`.

## Options Considered

| Option | Size on a phone | At 814 px with touch | Uses the type scale |
| ------ | --------------- | -------------------- | ------------------- |
| **A (chosen): `text-xl`, below 768 px or coarse pointer** | 18 px | 18 px | Yes |
| B: `text-xl`, below 768 px only | 18 px | 12.4 px | Yes |
| C: exactly 16 px | 16 px | 16 px | No |
| D: `text-lg` | 15.75 px | 15.75 px | Yes |

- A stays above the limit on each touch screen, with a step of the scale.
- B leaves a large phone in landscape below the limit.
- C adds a size that no other text has, and it sits exactly at the limit.
- D is below the limit.

## Consequences

- A placeholder takes more room on a phone. The field of Side by Side has less padding there, and
  its placeholder ends in "…" at 320 px.
- A new text field that does not use a shared field needs the same classes.
- A tablet with touch as its first pointer has the large text too.

## Open Questions

- The zoom on a real iPhone is not checked. A zoom at 18 px reopens the decision.

## Sources

- The font sizes: read in Chromium on 2026-12-23, at 390 px and at 814 px with touch, on the code of
  commit `1acf19473ac35d7b2595ac244815e911d1a750ac`. The sizes of C and D follow from the scale.
- The code of the decision:
  [PR 741](https://github.com/ironcapitaleu/frontend/pull/741), accessed 2026-12-23.
