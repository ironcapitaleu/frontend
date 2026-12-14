# ADR 0033: Give Each Side of the Balance Sheet One Chart Color in Every Card

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-14 ([ironcapitaleu/frontend#554](https://github.com/ironcapitaleu/frontend/pull/554), accessed 2026-12-14) |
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
