# ADR 0013: The Pointer on a Line Chart Shows the Whole Period

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-05 ([STA-741 comment `f99fe1bd`](https://linear.app/state-machine/issue/STA-741#comment-f99fe1bd), accessed 2026-12-05). Amendment 1: accepted by the project lead on 2026-12-05 ([ironcapitaleu/frontend#449](https://github.com/ironcapitaleu/frontend/pull/449), accessed 2026-12-05). Amendment 2: accepted by the project lead on 2026-12-17 ([ironcapitaleu/frontend#599](https://github.com/ironcapitaleu/frontend/pull/599), accessed 2026-12-17) |
| Date | 2026-12-05 |
| Deciders | The project lead |
| Ticket | [STA-741](https://linear.app/state-machine/issue/STA-741) (accessed 2026-12-05) |

## Context

[ADR 0011](./0011-bar-tooltip-names-one-bar.md) gives the pointer on a bar chart one bar. It leaves
the line chart open: STA-741 decides whether the pointer on a line shows one line or the whole
period.

`PeriodLineChart` draws every line chart of one company: the margins (card 1.2), the shares
outstanding (1.6), the R&D share (1.7), and the operating margin by segment (3.4). The build
tickets of those cards (STA-748, STA-749, STA-751) follow this choice.

The lines of one chart often lie close together. Margins of one company move together, and the
operating margins of the segments of one company lie in a narrow band.

Terms:

- **Slot**: the stretch of the period axis that belongs to one period.
- **Gap between two lines**: the vertical distance on the plot between two lines at one period.

## Decision

1. **The pointer on a line chart shows the whole period.** The pointer anywhere in the slot of a
   period picks that period. A vertical `border` hairline snaps to the period, each line draws its
   marker there, and the tooltip lists every line of the period in the order of the legend. A
   missing value reads "no value".
2. **The pointer and the keyboard show the same tooltip.** The plot stays one tab stop, and the
   arrow keys move the same tooltip between periods.
3. **No line fades under the pointer.** The hairline and the markers mark the period.

## Amendment 1: Side by Side Shows the Nearest Period of Each Company

Date: 2026-12-05.

**Reason.** The comparison chart of Side by Side (STA-740) draws several companies on a date axis.
Each point sits on the day its period ends, and the fiscal years of the companies end in different
months: NVIDIA in January, Microsoft in June, Apple in September, Amazon in December. The companies
share no period, so the chart has no slot for a hairline to snap to. This answers the open question
"Whether Side by Side follows".

**Decision.**

1. **On the comparison chart, the tooltip shows one period per company.** Each company shows the
   period whose end lies nearest the pointer, within half a period. A company with no period end
   that near takes no row. The tooltip still lists every company that has a row.
2. **The hairline follows the pointer and does not snap.** Each company marks its own period.
3. Decisions 2 and 3 hold as they are. The keyboard shows the same tooltip, and no line fades.

**Consequences.** The rows of one tooltip can name periods that end up to half a period apart.
Each row names the end date of its period, so the reader sees which period each value belongs to.

## Amendment 2: The Small Charts of Side by Side Read Under the Plot

Date: 2026-12-17.

**Reason.** Side by Side draws one main chart and three small charts. The tooltip of a chart sits
on the half of the plot away from the pointer. On a small chart no half is as wide as the tooltip,
so the tooltip covers most of the plot and the lines it names. The owner reported it with a
screenshot of the small chart "Free cash flow" at a desktop width.

Measured on 2026-12-17 in a Storybook build of `dev` at commit `0f11cfe`, on the page story
`FiveCompaniesDark` of `src/pages/public/SideBySidePage.stories.tsx`, with the pointer at 20%,
50%, and 80% of each plot:

| Width | Main chart covered | Small charts covered | Tooltip width ÷ small plot width |
| ----- | ------------------ | -------------------- | -------------------------------- |
| 1024 px | 16% | 55% to 79% | 1.02 to 1.06 |
| 1280 px | 13% | 64% to 66% | 0.79 to 0.81 |
| 1536 px | 10% | 52% to 54% | 0.64 to 0.66 |

**Decision.**

1. **A small chart puts its tooltip under the plot at every width.** It uses the slot that every
   chart uses below 768 px. The slot keeps the height of a tooltip with a row per company, so the
   page does not move when the tooltip opens.
2. **The main chart keeps its tooltip on the plot from 768 px.** It covers 10% to 16% of the plot.
3. **The hint under a small chart follows the input.** With a mouse, it asks the reader to point
   at the chart. With touch, it asks for a tap.

**Consequences.**

- Each small chart is taller at a desktop width by the height of its slot. The slot shows the hint
  until a date is picked.
- The reader looks down from the plot to read a small chart, and across the plot to read the main
  chart.
- If the small charts grow so that half a plot fits the tooltip, the measurement above no longer
  holds, and this amendment opens again.

## Options Considered

Measured on 2026-12-05 in Storybook at 1280 px, with the Apple fixture of
`src/test/fixtures/company/` at commit `f6ec826`. The plot is 250 px tall.

| Option | Target | Rows in the tooltip | Apple margins (3 lines, 13 years) | Apple segment margins (5 lines, 12 years) |
| ------ | ------ | ------------------- | --------------------------------- | ----------------------------------------- |
| **A, whole period (chosen)** | The slot, 86 px to 108 px wide, full plot height | 1 per line | Every period reads at once | Every period reads at once |
| B, one line, the nearest within 12 px | 24 px around each line | 1 | Two lines lie less than 24 px apart in 9 of 13 years. Their targets overlap | Two lines lie less than 12 px apart in 12 of 12 years. The smallest gap is 0.2 px |
| C, one line, the line itself as target | The 2 px stroke | 1 | as B, with a smaller target | as B, with a smaller target |

- **A** keeps the target of a period as large as its slot, and lines that cross or touch do not
  matter. The pointer and the keyboard show the same tooltip.
- **B** fails where the lines lie close. On the segment margins, two lines draw almost on top of
  each other in every year, and the pointer cannot tell them apart.
- **C** has the faults of B, with a target of 2 px.

## Consequences

- The pointer on a bar chart shows one bar, and the pointer on a line chart shows one period. A
  bar owns its column, but a line owns no column of its own.
- With five lines, the tooltip has five rows. It sits beside the hairline and covers no part of the
  period under the pointer, but it can cover the lines of the next periods.
- A reader who wants one line alone reads its end label or the "Data" table. The focus of the
  legend (`DESIGN.md` §3 "Focus") is not built yet, and the hover preview there is a separate
  gesture.
- Side by Side draws amounts as lines. Its comparison chart (STA-740) can take this decision, or
  decide on its own.

## Open Questions

- Whether Side by Side follows: STA-740 answers it.
- If readers ask for one line at a time, the legend focus answers that. It reopens this decision
  only if the focus does not.

## Sources

- The gaps between lines: the paths `.recharts-line-curve` of the stories `Margins` and
  `EndLabelsCollide` of `src/components/company/PeriodLineChart.stories.tsx`, read by a play test
  in Chromium at 1280 px on 2026-12-05. Apple margins: smallest gap per year 13.5 px to 31.8 px,
  slot 86 px. Apple segment margins: smallest gap per year 0.2 px to 8.4 px, slot 108 px.
- [ADR 0011](./0011-bar-tooltip-names-one-bar.md), accepted on 2026-12-05.
