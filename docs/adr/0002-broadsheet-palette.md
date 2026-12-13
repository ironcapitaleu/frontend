# ADR 0002: Broadsheet Palette, with a Neutral Dark Theme and Ordered Chart Colors

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-04 ([STA-701 comment `222c0294`](https://linear.app/state-machine/issue/STA-701/design-color-and-composition-of-the-arkadic-frontend#comment-222c0294), accessed 2026-12-04). Amendment 1: accepted by the project lead on 2026-12-05 ([ironcapitaleu/frontend#431](https://github.com/ironcapitaleu/frontend/pull/431), accessed 2026-12-05). Amendment 2: accepted by the project lead on 2026-12-05 ([STA-739 comment `acda764f`](https://linear.app/state-machine/issue/STA-739#comment-acda764f), accessed 2026-12-05). Amendment 3: accepted by the project lead on 2026-12-12 ([STA-830 comment `4eefb740`](https://linear.app/state-machine/issue/STA-830#comment-4eefb740), accessed 2026-12-12). Amendment 4: accepted by the project lead on 2026-12-13 ([ironcapitaleu/frontend#514](https://github.com/ironcapitaleu/frontend/pull/514), accessed 2026-12-13). Amendment 5: accepted by the project lead on 2026-12-13 ([ironcapitaleu/frontend#517](https://github.com/ironcapitaleu/frontend/pull/517), accessed 2026-12-13) |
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

## Amendment 2: Teal Second in the Chart Order

| Field | Value |
| ----- | ----- |
| Date | 2026-12-05 |
| Ticket | [STA-739](https://linear.app/state-machine/issue/STA-739) (accessed 2026-12-05) |

**Reason.** The project lead reviewed the bar charts of STA-739 on 2026-12-05. Revenue in navy
beside net income in ochre looked random, and the ochre read as brown. Every chart of two series
draws `chart-1` and `chart-2`, so the pair sets the look of most charts on the company page. Teal
sits next to blue on the color wheel, so navy and teal read as a pair. The lead picked navy and
teal from five pairs drawn on the revenue and net income of Apple.

**Decision.**

1. **The chart order is navy, teal, ochre, plum, olive.** Teal and ochre swap places. The hues
   and the light values stay.
2. **In the dark theme, navy steps from lightness 0.66 to 0.62, and teal from 0.681 to 0.70.** At
   the old values navy and teal sit ΔE 14.2 apart for normal vision, below the floor of 15.

**Measured** on 2026-12-05 with the palette validator of the `dataviz` skill, the same Machado
(2009) simulation and OKLab distance as `src/index.css.test.ts`. ΔE is normal / color-blind.

| Pair | Light | Dark |
| ---- | ----- | ---- |
| `chart-1` / `chart-2`, navy and teal | 16.0 / 14.7 | 16.1 / 14.4 |
| `chart-2` / `chart-3`, teal and ochre | 24.6 / 18.8 | 24.4 / 17.6 |
| `chart-3` / `chart-4`, ochre and plum | 16.5 / 14.1 | 17.5 / 15.6 |
| `chart-4` / `chart-5`, plum and olive | 28.9 / 19.2 | 26.5 / 15.4 |

Every neighbor pair passes in both themes, and `src/index.css.test.ts` passes. Dark teal reaches
7.75:1 on `background` and 7.12:1 on `popover`.

**Consequences.**

- Every chart of two or more series repaints its second and third series. A two-series chart
  draws navy and teal.
- The pairs that are not neighbors and miss a threshold are the same pairs of hues as before.
  Teal and olive are now `chart-2` and `chart-5` (12.7 / 12.3 light, 12.1 / 11.8 dark). Ochre and
  olive are now `chart-3` and `chart-5` (ΔE 7.9 for color-blind readers in the dark theme). On
  Side by Side (ADR 0007), these pairs meet only while a slot is free, as before.
- On Side by Side, navy and ochre meet as `chart-1` and `chart-3` when slot 2 is free, as in
  `?companies=AAPL,,NVDA`. They stay far apart: 24.7 / 23.6 light, 26.3 / 25.2 dark.

**Not covered.** Which charts give their colors a meaning, such as gains, losses, or measures
that belong together, and whether the five hues stay.
[STA-782](https://linear.app/state-machine/issue/STA-782) (accessed 2026-12-05) decides both.

## Amendment 3: A Champagne Accent

| Field | Value |
| ----- | ----- |
| Date | 2026-12-12 |
| Ticket | [STA-830](https://linear.app/state-machine/issue/STA-830/design-brand-foundation-designmd-adr-and-champagne-tokens) (accessed 2026-12-12) |

**Reason.** The new brand mark is champagne metal ([ADR 0028](./0028-apex-brand-mark.md)). "Open Questions" above names a brand color as a reason to reopen the accent. A navy or
periwinkle accent next to a champagne mark gives the page two brand colors. The lead chose the
champagne accent on 2026-12-12 from three versions in section 17 of the prototype page
([Arkadic logo motion and color](https://claude.ai/artifact/1H4ddqTADd33Qhgsq7FkDS), accessed
2026-12-12): "B, Champagne as the accent - later we can tweak the primary and secondary colors".

**Decision.**

1. **The accent is champagne in both themes.** `primary`, `ring`, `sidebar-primary`, and
   `sidebar-ring` take it. Light: `oklch(0.52 0.065 76)`. Dark: `oklch(0.77 0.06 81.3)`, the flat
   color of the champagne mark.
2. **The light accent is darker than the deep champagne of the mark.** The flat deep champagne,
   `oklch(0.569 0.07 77.9)`, gives ivory text on it only 4.12:1. At lightness 0.52 it reaches
   4.5:1.
3. **The chart colors stay.** `chart-1` stays navy. The accent marks state, and the chart colors
   name series.

**Measured** on 2026-12-12 with the WCAG contrast of `src/index.css.test.ts`.

| Pair | Light | Dark |
| ---- | ----- | ---- |
| `primary-foreground` on `primary` | 5.1:1 | 9.5:1 |
| `ring` on `background` | 5.1:1 | 9.5:1 |

**Consequences.**

- Every primary button, focus ring, active tab, and selected row mark turns champagne.
- The accent and `chart-1` now differ in hue, so a selected bar no longer shares the hue of the
  first series.
- The lead plans to tune the primary and secondary colors later. That reopens this amendment.

## Amendment 4: An Ink Accent on a Near-Neutral Paper

| Field | Value |
| ----- | ----- |
| Date | 2026-12-13 |
| Ticket | None. The project lead chose it in a chat with the agent that wrote [ironcapitaleu/frontend#514](https://github.com/ironcapitaleu/frontend/pull/514) (accessed 2026-12-13) |

**Reason.** Amendment 3 made the accent champagne because the brand mark was champagne metal.
[ADR 0028](./0028-apex-brand-mark.md), Amendment 1, made the mark flat ink. On 2026-12-13 the
lead asked: "But why the champagne accent then if the logo doesn't use it. Should we go with
another color". The agent showed four accents on the 404, sign-in, financials, and screener
pages, in both themes, each on a near-neutral paper. The lead chose B, ink.

**Decision.**

1. **The accent is the ink.** `primary`, `ring`, `sidebar-primary`, and `sidebar-ring` take the
   value of `foreground` in each theme. `primary-foreground` takes the value of `background`.
   This replaces part 1 of Amendment 3.
2. **The light paper moves toward neutral.** Its chroma drops from 0.009 to 0.004 at hue 85. Every
   warm token of the light theme moves with it:

   | Token | Before | After |
   | ----- | ------ | ----- |
   | `background`, `card` | `oklch(0.968 0.009 84.6)` | `oklch(0.975 0.004 85)` |
   | `popover` | `oklch(0.986 0.006 84.6)` | `oklch(0.99 0.003 85)` |
   | `foreground` and the other inks | `oklch(0.215 0.011 80.6)` | `oklch(0.2 0.006 70)` |
   | `secondary`, `muted`, `sidebar` | `oklch(0.947 0.012 84.6)` | `oklch(0.953 0.005 85)` |
   | `muted-foreground` | `oklch(0.463 0.016 78.2)` | `oklch(0.47 0.01 70)` |
   | `stripe` | `oklch(0.935 0.014 84.6)` | `oklch(0.942 0.006 85)` |
   | `accent`, `sidebar-accent` | `oklch(0.915 0.018 82.8)` | `oklch(0.92 0.007 85)` |
   | `border`, `input`, `sidebar-border` | `oklch(0.875 0.018 81.3)` | `oklch(0.885 0.007 85)` |

3. **The dark theme keeps its surfaces.** Only its accent changes, to the off-white ink
   `oklch(0.967 0 0)`.
4. **The chart colors, gains, losses, and `destructive` stay.**

**Measured** on 2026-12-13 with the WCAG 2 contrast ratio of each pair of `oklch()` values, the
same math as the `contrast` function of `src/index.css.test.ts`.

| Pair | Light | Dark |
| ---- | ----- | ---- |
| `primary-foreground` on `primary` | 16.85:1 | 17.88:1 |
| `muted-foreground` on `accent` | 5.40:1 | unchanged |
| Gains / losses on `accent` | 4.65:1 / 5.28:1 | unchanged |
| `stripe` on the page | 1.103:1, as before | unchanged |
| `accent` on `stripe` | 1.069:1 (1.063:1 before) | unchanged |

**Options.** Shown on 2026-12-13 as boards of four pages in both themes.

| Option | Light accent | Dark accent |
| ------ | ------------ | ----------- |
| A: Champagne | `oklch(0.52 0.065 76)` | `oklch(0.77 0.06 81.3)` |
| **B: Ink (chosen)** | `oklch(0.2 0.006 70)` | `oklch(0.967 0 0)` |
| C: Cobalt | `oklch(0.46 0.17 268)` | `oklch(0.72 0.13 268)` |
| D: Verdigris | `oklch(0.47 0.075 178)` | `oklch(0.77 0.07 175)` |

- B matches the flat ink mark, so the page carries one brand color: the ink.
- A keeps a metal accent that no brand asset uses any more.
- C sits close to navy `chart-1` in hue, so a selected bar and the first series read alike.
- D adds a second hue that no brand asset uses.

**Consequences.**

- Every primary button turns solid ink: black on light, off-white on dark. Focus rings, the
  active tab, the selected row mark, a pinned bar, and an on switch turn ink too.
- An accent in ink no longer stands apart from the text. Free cash flow, which reads in
  `primary` on the financial statements, now reads in the ink of the other rows. A pinned header
  keeps its rule, so it still stands apart.
- The light page loses most of its ivory tint and reads close to white paper.
- Emails and the favicon take the new ink and border in hex.

**Not covered.** Whether free cash flow needs another mark of emphasis now that `primary` is ink.

## Amendment 5: Free Cash Flow Stands Out by Weight

**Date:** 2026-12-13

**Reason.** Amendment 4 made `primary` the ink of the text. Free cash flow read in `primary` on
card 2.1 of the cash flow statement, so it read like the rows around it. It left open whether
free cash flow needs another mark of emphasis.

**Decision.**

1. **Free cash flow takes no color of its own.** On card 2.1 its row reads in semibold (600), a
   step above the medium weight (500) of a subtotal.
2. **The cash bridge stays as it is.** Its free cash flow bar is ink (`primary`), the darkest bar
   among `muted-foreground` totals, `chart-1` inflows, and `chart-3` outflows. Its label already
   reads in semibold, as every total of the bridge does.

**Options.** Asked on 2026-12-13 as a form with a text preview of the bridge and card 2.1. The
contrast of `chart-2` is the WCAG 2 ratio of `oklch(0.629 0.11 185.3)` on the page
`oklch(0.975 0.004 85)`, measured on 2026-12-13 with the same math as `src/index.css.test.ts`.

| Option | Bridge bar | Text on card 2.1 |
| ------ | ---------- | ---------------- |
| **A: Ink and weight (chosen)** | Ink | Semibold ink |
| B: A data color | `chart-2` | A darker tint of `chart-2`. `chart-2` reads at 3.10:1 on the light page, below the 4.5:1 that body text needs |
| C: A color of its own | A new gold token | The same gold |

- A adds no color, and ink stays the one mark of emphasis.
- B adds a text tint of a chart color, and `chart-2` names a series on other cards.
- C brings back a metal tone that Amendment 4 removed. A gold sits close to the brown of
  `chart-3`, the outflows of the same bridge.

**Consequences.**

- Free cash flow on card 2.1 differs from a subtotal by weight only. Weight carries no hue, so
  it holds for every reader and in both themes.
- No token changes.

**Not covered.** Free cash flow on other cards, such as the lines of cards 1.4, 2.4, and 4.4,
where it is a series with a chart color.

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
