# ADR 0052: Bound the Axis of Returns on Capital at −200% and 200%

| Field | Value |
| ----- | ----- |
| Date | 2026-12-23 |
| Decided by | The agent of STA-910 |
| Ticket | [STA-910](https://linear.app/state-machine/issue/STA-910) (accessed 2026-12-23) |

## Context

Overview card 1.8 draws two lines on one axis: the return on equity and the return on assets. Each
return is the net income of a fiscal year over the average of the balance at its start and its end.

An equity close to zero gives a very high return on equity. The axis then spans that value, and the
return on assets lies flat on the zero line. Buybacks and past losses both lower the equity of a
company, so this case is not an error in the data.

[ADR 0017](./0017-bound-the-axis-of-segment-margins.md) bounds the margins of card 3.4 at −100% and
100%, and it defines how a value past a bound draws. It does not cover returns. The ticket names no
bound. The choice binds card 1.8, and each later chart of returns on capital.

## Assumptions

- No company in the fixtures has a return on equity above 200% in most of its years. The highest
  value is 175.5%, Apple in FY2022.
- A return on assets seldom passes 100%. The highest value in the fixtures is 82.2%, NVIDIA in
  FY2025.

## Decision

1. **Card 1.8 draws returns to scale between −200% and 200%.** The axis still spans only the values
   within the bounds, so a company with low returns keeps a fine scale.
2. **A return past a bound draws as ADR 0017 says:** on the bound, with a triangle, and with a legend
   entry that names the bound. The tooltip, the end label, and the "Data" table keep the value.

## Options Considered

Measured on 2026-12-23 on the six gold fixtures in `src/test/fixtures/company/` at commit `d0a73e5`.
They hold 68 values of the return on equity. The last column takes a made-up company with a return on
equity of 5,000% and a return on assets of 10%. The plot of the card measured 250 px in Chromium, at a
window of 1280 px. Without a bound, the axis of that company ends at 6,000%.

| Option | Values of the return on equity past the bound | Height of the return on assets of 10% |
| ------ | --------------------------------------------- | ------------------------------------- |
| **A, ±200% (chosen)** | 0 of 68 | About 12 px |
| B, ±100%, as for margins | 8 of 68: Apple FY2021 to FY2026, NVIDIA FY2025 and FY2026 | 25 px |
| C, no bound | None | About 0.4 px |

- **A** keeps every value of the fixtures to scale, and the return on assets stays readable.
- **B** draws six years of Apple in a row flat on the bound, so the line loses its trend.
- **C** hides the return on assets of a company with a very small equity.

## Consequences

- A company with a very small equity shows both lines.
- The size of a return past 200% reads from the text of the card, not from the plot.
- The bound does not cover an average equity of zero or below. Such a year has no return on equity.

## Open Questions

- A company that stays past 200% in most of its years reopens the bound.

## Sources

- `src/test/fixtures/company/` at commit `d0a73e5`: `lines.NetIncome`, `lines.Equity`, and
  `lines.Assets` of the annual block.
- [ADR 0017](./0017-bound-the-axis-of-segment-margins.md): how a value past a bound draws.
- STA-910 (accessed 2026-12-23): the card, its two series, and its formula.
