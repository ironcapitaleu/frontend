# ADR 0002: Broadsheet Palette, with a Neutral Dark Theme and Ordered Chart Colors

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-04 ([STA-701 comment `222c0294`](https://linear.app/state-machine/issue/STA-701/design-color-and-composition-of-the-arkadic-frontend#comment-222c0294), accessed 2026-12-04). Amendment 1: accepted by the project lead on 2026-12-05 ([ironcapitaleu/frontend#431](https://github.com/ironcapitaleu/frontend/pull/431), accessed 2026-12-05) |
| Date | 2026-12-04 |
| Deciders | The project lead |
| Ticket | [STA-701](https://linear.app/state-machine/issue/STA-701) |

## Context

The frontend used the default colors of shadcn with one blue-violet accent (hue ≈ 264). The five
chart tokens were one blue-violet ramp. On 2026-12-04 the lead asked for a new look:
"trustworthy, but modern, and luxurious editorial feel", and "happy to stray away from what we
have right now, which is mostly shadcn template + a little bit of a change" (STA-701, accessed
2026-12-04). Typography stays as it is.

The choice binds every page and component that uses a color token, the chart-first company page
(STA-698), the chart-first screener (STA-699), the comparison page, and the restyle tickets
STA-702 and STA-703. The token names stay. Only their values change.

Terms:

- **Chart order**: the fixed order `chart-1` … `chart-5` in which a chart assigns colors to its
  series.
- **Neighbor pair**: two chart colors next to each other in the chart order.

## Decision

1. **The light theme is Broadsheet.** Warm ivory paper (`oklch(0.968 0.009 84.6)`), warm black
   ink (`oklch(0.215 0.011 80.6)`), and one ink-navy accent (`oklch(0.347 0.075 257.2)`).
2. **The dark theme is neutral near-black.** Background `oklch(0.15 0 0)`, ink
   `oklch(0.967 0 0)`, and a periwinkle accent (`oklch(0.755 0.126 276)`). The lead took it from
   direction C, "Gallery", on 2026-12-04: "perhaps the dark mode coloring of 6 for the dark mode".
3. **The chart tokens are an ordered set of five hues, not a ramp.** Navy, ochre, teal, plum,
   olive, in that order, in both themes. The dark theme steps each hue lighter. A chart assigns
   them in order, and a series keeps its color when others come and go.
4. **Gains and losses keep their hues.** In the light theme they drop from lightness 0.52 to 0.50
   and chroma 0.14 to 0.13, so they reach 4.5:1 on the `muted` fill.


## Amendment 1: A Darker Table Stripe

| Field | Value |
| ----- | ----- |
| Date | 2026-12-05 |
| Ticket | None. The project lead raised it in a chat with the agent that wrote [ironcapitaleu/frontend#429](https://github.com/ironcapitaleu/frontend/pull/429) (accessed 2026-12-05) |

**Reason.** The lead found the light table stripe hard to tell from the page. The stripe used
`muted` (lightness 0.947) on the page (0.968), a contrast of 1.064:1. The dark stripe reaches
1.131:1. A darker stripe forces a darker hover fill, and a darker hover fill pulls gains and
losses below 4.5:1.

**Decision.**

1. **Tables take their own `stripe` token.** Light: `oklch(0.935 0.014 84.6)`, 1.103:1 on the
   page. Dark: the value of `muted`. `muted` keeps its value for the other quiet fills.
2. **The light `accent` steps darker,** from `oklch(0.93 0.016 82.8)` to
   `oklch(0.915 0.018 82.8)`, so a hovered or selected striped row shows (1.063:1 on the stripe).
3. **Gains and losses drop from lightness 0.50 to 0.49 in the light theme.** On the new `accent`,
   gains reach 4.58:1 and losses 5.20:1. At 0.50, gains reach 4.39:1, below 4.5:1. This replaces
   the lightness of part 4 of the decision. The hues and the chroma stay.

**Measured** on 2026-12-05 with the WCAG 2 contrast ratio of each pair of `oklch()` values,
converted to sRGB with the OKLab matrices: the same math as the `contrast` function of
`src/index.css.test.ts`.

| Candidate | On the page | `muted-foreground` on it | Gains at 0.50 on it | Gains at 0.49 on it |
| --------- | ----------- | ------------------------ | ------------------- | ------------------- |
| Stripe 0.947 (old `muted`) | 1.064 | 6.03 | 4.84 | 5.05 |
| Stripe 0.935 (chosen) | 1.103 | 5.82 | 4.67 | 4.87 |
| Stripe 0.930 | 1.120 | 5.73 | 4.60 | 4.80 |
| Accent 0.930 (old) | 1.120 | 5.73 | 4.60 | 4.80 |
| Accent 0.915 (chosen) | 1.173 | 5.47 | 4.39 | 4.58 |

A stripe of 0.930 needs an `accent` near 0.905 for the same hover step. Gains at 0.49 reach
only 4.44:1 there, so the stripe stops at 0.935.

**Consequences.** Every table stripe darkens. Every `accent` fill darkens a step: table hovers,
the selected row, and the highlighted item of menus, selects, and comboboxes. Gains and losses
darken slightly in every place they show. The dark theme does not change.

**Not covered.** The dimmed `—` of a missing value stays at 60% of `muted-foreground`. It is
below 4.5:1 on every fill, before and after this amendment.

## Options Considered

Measured on 2026-12-04 with the palette validator of the `dataviz` skill (`validate_palette.js`,
Machado 2009 simulation at severity 1.0, ΔE in OKLab × 100). Each palette checked its five chart
colors against its own page surface. Target for the color-blind check: ΔE ≥ 8 between neighbors.
Hard floor for normal vision: ΔE ≥ 15.

| Option | Light page | Dark page | Worst neighbor ΔE, color-blind (light / dark) | Worst neighbor ΔE, normal (light / dark) | All colors ≥ 3:1 |
| ------ | ---------- | --------- | --------------------------------------------- | ---------------------------------------- | ---------------- |
| **Broadsheet light, neutral dark (chosen)** | ivory `#F7F4EE` | near-black `#0B0B0B` | 18.8 / 9.7 | 24.5 / 23.6 | Yes |
| A: Broadsheet | ivory `#F7F4EE` | warm black `#171511` | 18.8 / 9.7 | 24.5 / 23.6 | Yes |
| B: Private Bank | stone `#F3F2EF`, white cards | navy `#0C1322` | 13.2 / 10.0 | 19.5 / 18.8 | Yes |
| C: Gallery | white `#FFFFFF` | near-black `#0B0B0B` | 17.8 / 10.4 | 24.9 / 22.3 | Yes |

All four pass. The lead chose on the look, after six screenshots and the design canvas
([Arkadic: Color and Composition Directions](https://claude.ai/artifact/HLhsvG3771mcrC5cTHhNcU),
accessed 2026-12-04):

- The lead liked the open layout and the light palette of A, and the dark palette of C: "I like
  the open layout for 1 & 2; but perhaps the dark mode coloring of 6 for the dark mode"
  (2026-12-04). Screenshots 1 and 2 were A in light and dark, 6 was C in dark.
- The chart colors of the mix keep A's hues in both themes, so a series keeps its hue when the
  reader switches theme. C's own dark chart colors used other hues.
- B was not chosen.

The chart order replaced the ramp because the new pages compare up to five companies or segments.
A ramp tells magnitude, not identity: its neighbors differ only in lightness.

## Consequences

- Every component restyles at once through the tokens. Components that used `chart-3` as an
  accent moved to `primary`: the distribution slider, the selected screener row, and the latest
  bar of `MiniBarChart`.
- A chart that skipped steps of the old ramp, such as `chart-1`, `chart-3`, `chart-5`, now takes
  `chart-1` to `chart-3`. Only neighbor pairs are checked.
- Light and dark accents differ in hue (257 against 276). Both read as blue. A brand mark in one
  fixed color needs its own decision.
- The validator checks neighbor pairs only. A scatter plot or map, where any two colors can touch,
  holds at most three series.
- The `destructive` red darkens to lightness 0.55 in the light theme, so its text reaches 4.5:1 on
  ivory.

## Open Questions

- Fonts, motion, and the brand mark come later (fog of the MVP Integration epic, "Design
  language"). A brand color there can reopen the accent.
- A third theme reopens the dark decision: each theme needs its own validated chart steps.

## Sources

- STA-701 description and the lead's answers in the session of 2026-12-04, accessed 2026-12-04.
- `src/index.css` at the commit of this ADR: the token values.
- `validate_palette.js` of the `dataviz` skill, run on 2026-12-04 with the hex values in the
  table.
