# ADR 0026: Pick a Range Only on Charts of Levels

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-06 ([ironcapitaleu/frontend#482](https://github.com/ironcapitaleu/frontend/pull/482), accessed 2026-12-06) |
| Date | 2026-12-06 |
| Deciders | The project lead |
| Ticket | None |

## Context

On 2026-12-06 the owner asked in the chat for a drag across the bars of a chart that shades a range
and states its change, as a stock chart does. `PeriodBarChart` gets the option, through the props
`range`, `rangeColor`, and `onRange`. Card 4.1 of Shareholder returns, the shares outstanding, is
the first chart that uses it. The range sets the quarters of card 4.2, the share count bridge.

`PeriodBarChart` draws every bar chart of the company page, so each later chart must decide
whether it takes a range. Two kinds of chart exist:

- **A chart of levels** draws an amount at a date or for a period, such as the shares outstanding
  at a quarter end. The change from one bar to a later bar is a fact the reader can use.
- **A chart of changes or ratios** draws a change against the period before, a growth rate, or a
  margin, such as the change bars under card 4.1. The change from one such bar to another has no
  meaning: a fall in growth from 8% to 2% is not a change of anything the company holds.

The charts of Financials take another click already. A click on a bar pins its period, and ⌘,
Ctrl, or a touch adds a period to the pins (DESIGN.md §8 "Financials"). A drag that starts with a
press on a bar ends in the same click.

## Decision

1. **Only a chart of levels takes a range.** A chart of changes, growth, or ratios passes no
   `onRange`.
2. **A chart that pins periods takes no range.** The charts of Financials keep the click that pins
   a period. A range there waits for a way to tell a drag from a pin that the owner accepts.

## Options Considered

| Option | Meaning of the readout | Clash with the pins of Financials |
| ------ | ---------------------- | --------------------------------- |
| **A (chosen): charts of levels without pins** | Always a change of an amount | None |
| B: every bar chart | None on a chart of changes or ratios | A press on a bar both starts a range and pins a period |
| C: charts of levels, Financials included | Always a change of an amount | As in B |

- A states a change only where the change means something, and leaves the pins as they are.
- B shows a readout such as `+3.1%` between two growth rates, which reads as a fact and is not one.
- C needs a rule that tells a drag from a click on Financials. No such rule exists yet.

## Consequences

- Card 4.1 is the only chart with a range. A later chart of levels, such as the shares on another
  tab, can take one with no new decision.
- A reader on Financials cannot pick a range. The pins and the change table of card 2.2 cover two
  periods at a time.
- `PeriodBarChart` cannot tell a chart of levels from a chart of changes. The card that passes
  `onRange` decides, and review checks it.

## Open Questions

- How a drag and a pin can share the charts of Financials. A request for a range on Financials
  reopens this decision.
