# ADR 0015: The Chart Card Holds the Legend Focus

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-05 ([STA-780 comment `c7343147`](https://linear.app/state-machine/issue/STA-780#comment-c7343147), accessed 2026-12-05) |
| Date | 2026-12-05 |
| Deciders | The project lead |
| Ticket | [STA-780](https://linear.app/state-machine/issue/STA-780) |

## Context

[ADR 0009](./0009-legend-focus-fades-the-other-series.md) lets the reader focus a series from the
legend. Three facts set where the focus state lives:

- The tooltip and the "Data" table keep every series, and the rows of a faded series take
  `muted-foreground`. `ChartCard` swaps the chart for the table, so the chart unmounts while the
  table shows.
- The focus holds for a card until the page reloads. On Side by Side it lives in the URL instead
  (STA-781), so a page must be able to hold it.
- `PeriodBarChart` and `PeriodLineChart` each drew their own legend list. The focus belongs in
  one legend that both use, and that the comparison chart of Side by Side uses too.

The choice binds the props of `ChartCard`, of the new `SeriesLegend`, and of
`SeriesFocusProvider` in `src/components/ui/chart`. STA-781 builds on them.

## Decision

1. **`SeriesLegend` draws every legend above a plot.** With a focus, each series entry is a
   toggle button.
2. **A `SeriesFocusProvider` holds the focus, and `ChartCard` wraps its chart and its table in
   one.** The chart and the table read the same focus through `useSeriesFocus`, so the focus
   survives the swap to the table.
3. **The focus is uncontrolled by default and controlled on request.** `ChartCard` and
   `SeriesFocusProvider` take `focus` and `onFocusChange`. Without them, the provider keeps the
   focus in state. Side by Side passes the tickers of its URL.
4. **A chart outside any provider keeps its own focus.** `useSeriesFocus` falls back to local
   state, so a chart in a story or on a page without a card still focuses.
5. **The hover preview stays inside the provider.** A preview never reaches `onFocusChange`, so a
   pointer that crosses the legend never writes the URL.

## Options Considered

| Option | Focus survives the "Data" table | A page can hold the focus | Code in each chart |
| ------ | ------------------------------- | ------------------------- | ------------------ |
| **A, a provider in the card (chosen)** | Yes | Yes, through the card props | One hook call |
| B, state in each chart | No, the chart unmounts | Only through new props on each chart | State, handlers, and props per chart |
| C, state in each legend | No | No | Each chart still reads the fade |

- A keeps one source of the focus for the chart, the table, and the tooltip.
- B loses the focus when the reader opens the table, and every chart repeats the same state.
- C cannot fade the marks, because the chart cannot read the state of its legend.

## Consequences

- Every chart in a `ChartCard` gets the focus without code of its own beyond `useSeriesFocus`.
- A focus that names a key the chart does not draw fades nothing, so a URL with a stale ticker
  does no harm.
- Side by Side shares one focus across its charts by placing one `SeriesFocusProvider` around
  them, or by passing the same `focus` to each card.
