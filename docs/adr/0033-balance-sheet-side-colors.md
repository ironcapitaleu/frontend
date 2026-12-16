# ADR 0033: Give Each Side of the Balance Sheet One Chart Color in Every Card

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-14 ([ironcapitaleu/frontend#554](https://github.com/ironcapitaleu/frontend/pull/554), accessed 2026-12-14). Amendment 1 accepted by the project lead on 2026-12-14 ([ironcapitaleu/frontend#554](https://github.com/ironcapitaleu/frontend/pull/554), accessed 2026-12-14). Amendment 2 accepted by the project lead on 2026-12-15 ([ironcapitaleu/frontend#571](https://github.com/ironcapitaleu/frontend/pull/571), accessed 2026-12-15). Correction of the seam figures of Amendment 2 confirmed by the project lead on 2026-12-15 ([ironcapitaleu/frontend#573](https://github.com/ironcapitaleu/frontend/pull/573), accessed 2026-12-15). The name of the source file in the last consequence of Amendment 2 confirmed by the project lead on 2026-12-16 ([ironcapitaleu/frontend#585](https://github.com/ironcapitaleu/frontend/pull/585), accessed 2026-12-16) |
| Date | 2026-12-14 |
| Deciders | The project lead |
| Ticket | None |

## Context

Four cards draw the sides of the balance sheet:

- Card 1.4 draws the assets and the liabilities as pairs of bars, short term and long term.
- Card 2.3 draws the assets in one column, and the liabilities and the equity in a second column
  on the same scale.
- Card 5.2 draws the liabilities and the equity as bars at each fiscal year end.
- Card 5.3 draws them as a ring at one fiscal year end.

Before this decision, card 2.3 drew the assets in `chart-3` (ochre), the liabilities in `chart-1`
(navy) and the equity in `chart-2` (teal). Cards 5.2 and 5.3 took the colors in chart order, so the
liabilities were `chart-1` and the equity `chart-2`. Card 1.4 drew the assets in `chart-1` and the
liabilities in `chart-2`. The project lead asked on 2026-12-14 for the
assets in blue, the liabilities in a red hue, and the equity in green as before.

ADR 0002 gives the charts five colors, `chart-1` to `chart-5`, in a fixed order. A chart assigns
them in order, and the CI check (`src/index.css.test.ts`) measures neighbor pairs only. The colors
of this decision skip a step, so the pairs they form need their own check.

Terms:

- **Side**: the assets, the liabilities, or the equity.
- **Side color**: the chart color that a side takes in every card.

## Decision

1. **Each side takes one chart color in every card.** The assets take `chart-1` (navy blue), the
   liabilities `chart-4` (plum), and the equity `chart-2` (teal). One module,
   `src/pages/company/tabs/balanceSideHues.ts`, holds the map. Cards 1.4, 2.3, 5.2 and 5.3 take
   these colors.
2. **The parts of a side start in its color and never take the color of another side.** In card
   2.3 and the ring of card 5.3, the parts of an open side step from the full color to a tint
   mixed into the card. In the bars of card 5.2, where five parts touch, the three current
   liabilities take `chart-4` at 100%, 65% and 30%, and the two non-current liabilities take
   `chart-3` at 100% and 50%. The equity runs `chart-2`, a 55% tint of it, and `chart-5`. A
   tint is a mix with the card in OKLab, and a share below 100% is a tint.
3. **The liabilities take plum, not `negative`.** `negative` marks a loss in data (DESIGN.md §3).
   A debt is no loss, so a red that reads as "bad" would judge the company.
4. **The CI check measures the pairs that the cards draw side by side.** `chart-1` with `chart-4`,
   `chart-4` with `chart-2`, and each pair of neighbor parts in card 5.2 must meet the thresholds
   of neighbors: ΔE 15 for normal vision and ΔE 8 for color-blind readers.

## Amendment 1: The Ring of Card 5.3 Takes the Part Colors of Card 5.2

Date: 2026-12-14.

**Reason.** Cards 5.2 and 5.3 sit on one panel and show the same five liability parts. Under
part 2, the long-term debt was ochre in the bars of 5.2 and a pale plum in the ring of 5.3, so a
reader who matched a part across the two cards by its color matched the wrong part. The ring
also stepped five tints of plum from 100% to 45%, the option that the table below rejects at
ΔE 7.7 and 6.2. The arcs of a ring touch as the bars of a stack do. The ring closes, so the last
part of each side also touches the first part of the other side.

**Decision.**

1. **The ring of card 5.3 takes the part colors of card 5.2.** A closed side keeps its color from
   part 1. The parts of an open side take the colors of the same parts in card 5.2. Card 2.3 keeps
   the shades of part 2.
2. **The last non-current liability takes `chart-3` at 35%, not 50%.** At 50%, it touches the
   teal of the equity where the ring closes and misses ΔE 8 for color-blind readers in the light
   theme.
3. **The CI check also measures the seams of the ring:** the last liability part with `chart-2`,
   and `chart-5` with `chart-4`.

Measured on 2026-12-14 from `src/index.css` at commit `dbc4e80`, as in the table below.

| Pair | Light: normal / color-blind | Dark: normal / color-blind |
| ---- | --------------------------- | -------------------------- |
| `chart-3` 50% / `chart-2` (rejected) | 17.2 / 5.7 | 37.0 / 33.6 |
| `chart-3` 35% / `chart-2` (chosen) | 21.5 / 12.3 | 42.5 / 39.7 |
| `chart-3` / `chart-3` 35% | 33.5 / 33.0 | 29.2 / 26.0 |
| `chart-5` / `chart-4` | 28.8 / 19.2 | 26.6 / 15.4 |

**Consequences.**

- A part keeps one color in cards 5.2 and 5.3.
- The ring no longer reads as two arcs of one color each. The switch of card 5.3 and the legend
  name each part.

## Amendment 2: Card 2.3 Draws Every Part as a Tint of at Most 65%

Date: 2026-12-15.

**Reason.** Card 2.3 writes the name of each part on its fill. Under part 2, a current part took
the full color and wrote its label in the primary foreground, and every tint took the text color.
So the labels of one column changed color, and in dark mode the cash and the accounts payable read
black among white labels. No text color reaches 4.5:1 on every full color in both themes. In the
dark theme, the full plum gives 4.2:1 with white text and 4.3:1 with black text. Small labels need
4.5:1.

**Decision.**

1. **Every part of card 2.3 takes a tint of its color, at most 65%.** A current part takes 65%, any
   other part 45%, and the rows of an open part step down by 15 points each, to no less than 20%.
   For card 2.3, this replaces the full color of part 2 and the last sentence of Amendment 1,
   decision 1. The side keeps its color, as part 1 says. Cards 1.4, 5.2 and 5.3 keep their colors.
2. **Every label of card 2.3 takes the text color.** At 65%, the text color reaches 4.5:1 on each
   color of the card in both themes.
3. **The CI check measures the text color on each color of card 2.3 at 65%,** in both themes.

Measured on 2026-12-15 from `src/index.css` at commit `66c584b`, with WCAG contrast and ΔE as in
part 4.

| Text color on the 65% tint | Light | Dark |
| -------------------------- | ----- | ---- |
| `chart-1` | 6.75 | 6.61 |
| `chart-2` | 8.40 | 5.08 |
| `chart-4` | 4.78 | 7.74 |
| `chart-5` | 7.27 | 5.72 |

| Current part against the non-current part of its side | Light: normal / color-blind | Dark: normal / color-blind |
| ------------------------------------------------------ | --------------------------- | -------------------------- |
| `chart-1` 100% / 45% (part 2) | 24.6 / 23.2 | 26.8 / 26.1 |
| `chart-1` 65% / 45% (chosen) | 8.9 / 8.3 | 9.8 / 9.5 |
| `chart-4` 100% / 45% (part 2) | 30.8 / 30.0 | 24.7 / 21.5 |
| `chart-4` 65% / 45% (chosen) | 11.2 / 10.9 | 9.0 / 7.8 |
| `chart-4` 30% / `chart-2` 45% (rejected) | 8.7 / 0.6 | 14.8 / 11.6 |

A tint of 75% fails the text color: `chart-4` in the light theme and `chart-2` in the dark theme
fall below 4.5:1. A non-current part at 30% sets the current parts further apart, but the
non-current liabilities then touch the equity at ΔE 0.6 for color-blind readers in the light
theme.

**Consequences.**

- Every label of card 2.3 takes one color, and each reaches 4.5:1.
- The current parts stand apart from the other parts by ΔE 8 to 11, not 22 to 31. They stay the
  strongest fill of their column, and the working capital band names them.
- A change of a token or of the 65% cap that breaks the text contrast fails CI.
- The decision does not cover the seam of an open non-current liability part and the equity. Its
  rows step to 30% and 20%. In the light theme, for color-blind readers, its last row touches the
  equity at ΔE 0.6 when that row is at 30%, and at ΔE 2.5 when it is at 20%. Measured on
  2026-12-15 from `src/index.css` at commit `ee6bb03`, as in part 4. The 2 px rule between the
  blocks keeps them apart.

## Options Considered

Measured on 2026-12-14 from `src/index.css` at commit `aa75f07`, with the OKLab distance and the
Machado (2009) simulation at severity 1.0 of `src/index.css.test.ts`. ΔE is the distance in OKLab
times 100. The color-blind figure is the smaller of protan and deutan.

| Pair | Light: normal / color-blind | Dark: normal / color-blind |
| ---- | --------------------------- | -------------------------- |
| `chart-1` / `chart-4` (assets / liabilities) | 21.3 / 14.3 | 18.1 / 10.2 |
| `chart-4` / `chart-2` (liabilities / equity) | 30.8 / 19.5 | 26.9 / 11.6 |
| Five tints of `chart-4`, from 100% to 45%, neighbors (rejected) | 7.7 / 7.5 | 6.2 / 5.4 |
| Liability parts of 5.2, weakest neighbors (`chart-4` / `chart-4` 65%) | 19.6 / 19.0 | 15.7 / 13.7 |
| Liability parts of 5.2 with `chart-5` olive for the last part (rejected: olive reads as the green of the equity), weakest neighbors | 17.3 / 11.2 | 30.0 / 27.4 |
| Equity parts of 5.2, weakest neighbors (`chart-2` / `chart-2` 55%) | 16.3 / 13.9 | 25.3 / 24.6 |

| Option | Assets | Liabilities | Equity | Meets the thresholds |
| ------ | ------ | ----------- | ------ | -------------------- |
| **A: Side colors from the chart tokens (chosen)** | `chart-1` | `chart-4` | `chart-2` | Yes, both pairs in both themes |
| B: Liabilities in `negative` | `chart-1` | `negative` | `chart-2` | Not measured by the CI check |
| C: Colors in chart order per card | `chart-3` in 2.3 | `chart-1` | `chart-2` | Yes, but the assets in card 2.3 take ochre, not blue |

- A gives the hues the lead asked for, and both pairs pass in both themes. Its parts in card 5.2
  pass too. Five tints of plum in a stack fail, so the non-current liabilities take ochre.
- B reads as a loss and clashes with a negative amount drawn in `negative` on the same card.
- C keeps the order rule but not the requested hues.

## Consequences

- A side keeps its color across cards 1.4, 2.3, 5.2 and 5.3, so a reader who learns "plum is the
  liabilities" reads every card the same way.
- Card 5.2 draws no part of the liabilities in blue or teal, and no part of the equity in blue or
  plum. Five tints of one color touch too closely in a stack, so the non-current liabilities take
  `chart-3`, and the equity takes `chart-5` for its last part. The legend names each part.
- A change of the chart tokens changes the table above. The CI check fails when a pair falls under
  a threshold.
- The decision does not cover the other liabilities and equity of card 2.3, a part that holds the
  rest of the total, such as noncontrolling interest. It keeps `chart-5`.
- The decision does not cover the other cards of the company page. A card that draws one side of
  the balance sheet alone decides for itself.

## Open Questions

- `chart-2` and `chart-5` miss ΔE 15 for normal vision in both themes: 12.7 in the light theme and
  12.1 in the dark, measured as above. They meet where the equity
  stands next to the other liabilities and equity in card 2.3, which this decision does not
  change. The project lead decides whether that part takes another color.

## Sources

- [ADR 0002](./0002-broadsheet-palette.md): the five chart colors, their order, and the CI check of neighbors.
- `src/index.css` and `src/index.css.test.ts` at commit `aa75f07`: the token values and the
  formulas of the measurement.
- The request of the project lead in the chat of 2026-12-14: "Assets blue, Equity green as it is,
  Red-ish for liabilities".
