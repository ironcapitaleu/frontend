# ADR 0007: Hold the Companies of Side by Side in Five Color Slots in the URL

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-04 ([STA-706 comment `15c5273b`](https://linear.app/state-machine/issue/STA-706#comment-15c5273b), accessed 2026-12-04). The lead confirmed the corrected ΔE figures and the rule that an unknown ticker holds its slot, with its effect on the term "free slot" and Decision 3, on 2026-12-04 ([STA-706 comment `95d5a488`](https://linear.app/state-machine/issue/STA-706#comment-95d5a488), accessed 2026-12-04) |
| Date | 2026-12-04 |
| Deciders | The project lead |
| Ticket | [STA-706](https://linear.app/state-machine/issue/STA-706) |

## Context

Side by Side is a public page that puts up to five companies on one chart per metric (STA-706,
accessed 2026-12-04). The reader adds and removes companies, and the URL holds the view, so a link
opens the same chart.

ADR 0002 gives the charts five colors, `chart-1` to `chart-5`, in a fixed order. It sets two rules
that meet on this page:

- A chart assigns the colors in order. The CI check (`src/index.css.test.ts`) measures neighbor
  pairs only, such as `chart-2` and `chart-3`.
- A series keeps its color when others come and go.

ADR 0002 also notes that a chart where any two colors can touch holds at most three series. Five
crossing lines can put any two colors together, so this page relies on the labels of Decision 4,
not on color alone.

When the reader removes a company from the middle, the page keeps one rule and bends the other.

Terms:

- **Slot**: one of five places for a company, numbered 1 to 5. Slot `n` draws in `chart-n`.
- **Free slot**: a slot with no entry. An entry with an unknown ticker holds its
  slot until the reader removes it.

## Decision

1. **The page holds its companies in five slots, and each slot keeps its color.** A removed
   company frees its slot. The other companies keep their slots and colors. A new company takes the
   lowest free slot.
2. **The URL holds the slots in order.** `companies` lists the tickers by slot, and an empty entry
   is a free slot: `?companies=AAPL,,NVDA` draws Apple in `chart-1` and NVIDIA in `chart-3`. The
   page drops empty entries at the end.
3. **The page holds at most five companies.** "+ Add a company" turns off when no slot is free, so no series
   folds into a group.
4. **Color never names a company alone.** The legend and the direct labels name every line of the
   main chart, and the tooltip names the lines of every chart.

## Options Considered

Measured on 2026-12-04 from `src/index.css` at commit `1844515`, with the OKLab distance and the
Machado (2009) simulation at severity 1.0 of `src/index.css.test.ts`. ΔE is the distance in OKLab
times 100. The CI check asks ΔE 15 for normal vision and ΔE 8 for color-blind readers, between
neighbors. The table lists the pairs that are not neighbors and miss a threshold. The other three
pairs that are not neighbors pass in both themes.

| Pair | Light: normal / color-blind | Dark: normal / color-blind |
| ---- | --------------------------- | -------------------------- |
| `chart-3` / `chart-5` | 12.7 / 12.3 | 11.6 / 11.4 |
| `chart-1` / `chart-3` | 16.0 / 14.7 | 14.2 / 11.8 |
| `chart-2` / `chart-5` | 16.3 / 9.6 | 16.3 / 7.9 |

| Option | A removal repaints | Pairs that are not neighbors can meet | The URL shows the colors |
| ------ | ------------------ | ------------------------------------- | ------------------------ |
| **A: Slots, a removal leaves a free slot (chosen)** | No company | Yes, while a slot is free | Yes |
| B: No gaps, the companies after the removed one move up | Every company after it | No | Yes |

- A keeps the color of each company, which the reader learns while reading the chart.
- B repaints companies the reader did not touch. A reader who learned "NVIDIA is teal" loses that.
- The worst pair of A, `chart-2` and `chart-5` in the dark theme, falls to ΔE 7.9 for
  color-blind readers, below the floor of 8 that the CI check sets for neighbors. The legend and
  the direct labels name each line, so the reader does not need the color to tell two lines
  apart.

## Consequences

- A link with a free slot shows the same colors to every reader.
- A chart with a free slot can show pairs that the CI check does not measure. Three of them miss a
  threshold, and the worst is ΔE 7.9 for color-blind readers (`chart-2` and `chart-5`, dark).
- The page needs a legend or direct labels on the main chart in every state with two or more
  companies.
- A change of the chart tokens changes the table above. Measure the pairs again with the new
  values.
- The decision does not cover the small charts of the page, which carry no legend. Their tooltip
  names each company, and the chips above them carry the swatches.
- The decision does not cover other pages. A chart that adds and removes series elsewhere decides
  for itself.

## Open Questions

- A change of the chart tokens that brings a pair that is not neighbors below ΔE 7.9 for
  color-blind readers in either theme reopens this decision.

## Sources

- [STA-706](https://linear.app/state-machine/issue/STA-706), accessed 2026-12-04: the page, its
  five companies, and the five chart colors.
- ADR 0002 of this repository: the five chart colors, their order, and the rule that a series
  keeps its color.
- `src/index.css` and `src/index.css.test.ts` at commit `1844515`: the token values and the
  formulas of the measurement.
