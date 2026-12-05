# ADR 0011: The Pointer on a Bar Chart Shows One Bar

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-05 ([STA-739 comment `31ea0e37`](https://linear.app/state-machine/issue/STA-739#comment-31ea0e37), accessed 2026-12-05) |
| Date | 2026-12-05 |
| Deciders | The project lead |
| Ticket | [STA-739](https://linear.app/state-machine/issue/STA-739) (accessed 2026-12-05) |

## Context

The design of STA-698 gave every chart one tooltip per period. The pointer anywhere in the slot of
a period showed every series of that period, and a fill over the whole slot marked the period. The
first build of `PeriodBarChart` in STA-739 drew that design with the Recharts tooltip.

The project lead reviewed the build on 2026-12-05 and questioned three parts of it:

- The fill over the slot is too big. It spans the full height of the plot and draws the eye away
  from the bars.
- The line with the period and its end date is too loud. It led the tooltip in mono `foreground`.
- The pointer on one bar shows every series. The reader points at one bar and wants that bar.

The choice binds every bar chart of one company on the company page: the cards of Overview,
Financials, Segments, and Shareholder Returns. The line chart (STA-741) and the comparison chart of
Side by Side (STA-740) share the tooltip component, so their tickets decide whether they follow.

Terms:

- **Slot**: the stretch of the period axis that belongs to one period.
- **Column of a bar**: the part of a slot nearest the center of one bar, from the top to the bottom
  of the plot. In a stack, all parts share one column.

## Decision

1. **The pointer on a bar chart shows one bar.** The tooltip names the series of that bar and its
   value. A quiet line under it, in `muted-foreground` at the size of the row, names the period
   and the months it covers, such as `FY2025 · Oct 2024 – Sep 2025`. The exact end date stays in
   the Filings tab.
2. **A bar owns its column.** The pointer anywhere in the column picks the bar, so a short bar is
   as easy to hit as a tall one. In a stack, the pointer height picks the part, or the part
   nearest to it. The column of a missing value picks its series, and the tooltip reads "no value".
3. **The other bars fade to 40% opacity** while the pointer is on one bar. Nothing else marks the
   bar: no fill over the slot and no outline.
4. **The keyboard shows the whole period.** The plot stays one tab stop. The arrow keys move
   between periods, and the tooltip lists every series of the period. `Escape` hides it.
5. **The "Data" table shows every value at once.** No new gesture, such as a drag over periods,
   shows a summary of several series.

## Options Considered

Measured on 2026-12-05 in Storybook on commit `af0ef13` of `feat/period-bar-chart`, with the
Apple fixture of `src/test/fixtures/company/` (13 fiscal years, two series) and the Apple quarters
(20 quarters, one series).

| Option | Target of one bar at 1280 px | Target of one bar at 390 px | Rows in the tooltip | Mark of the hovered bar |
| ------ | ---------------------------- | --------------------------- | ------------------- | ----------------------- |
| **A, one bar, column target (chosen)** | 44 px wide, full plot height | 10 px wide, full plot height | 1 | Other bars at 40% |
| B, one period, slot target (STA-698) | 89 px wide, full plot height | 20 px wide, full plot height | 2 | A fill over the slot |
| C, one bar, bar shape as target | 24 px wide, the height of the bar | 7 px wide, the height of the bar | 1 | Other bars at 40% |
| D, A plus a drag over periods | as A | as A | 1, or a summary | as A, plus a band over the range |

- **A** answers all three points of the review. The column keeps the target of a small bar, such
  as a net income of a few pixels, as large as that of a tall one.
- **B** is the design that the review questioned.
- **C** loses short bars: a 1 px reported zero, or a small loss under a large segment, is near
  impossible to hit.
- **D** adds a gesture that a reader has to find, and the "Data" table already shows every value.
  It stays open as a later ticket if readers ask for it.

## Consequences

- A reader compares two series of one period by moving the pointer between their bars, by the
  keyboard, or by the "Data" table.
- The pointer and the keyboard show different tooltips: one row, or one row per series. Both
  share `PeriodTooltip`.
- On a phone, a bar of a grouped chart of 13 years owns a column of about 10 px. That is under the
  24 px target of `DESIGN.md` §3. A tap still picks the nearest bar, and the keyboard reaches every
  value.
- A click with the mouse does not move the focus to the plot, so it never opens the keyboard
  tooltip under the pointer.
- The decision does not cover line charts. STA-741 decides whether the pointer on a line shows one
  line or the whole period.

## Open Questions

- Whether the line chart follows: STA-741 answers it.
- Whether a drag over periods earns its place: a later ticket, if readers ask for a range summary.

## Sources

- The review of the project lead in the session of STA-739 on 2026-12-05, with a screenshot of the
  slot fill and the tooltip.
- Widths: Playwright on the Storybook stories `RevenueAndNetIncome` and `DerivedQuarters` of
  `src/components/company/PeriodBarChart.stories.tsx` at commit `af0ef13`, on 2026-12-05. The plot
  is the chart width less the 48 px value axis and the 8 px right margin.
