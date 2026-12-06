# ADR 0020: Bound the Axis of the Cash Bridge at Twice Its Largest Total

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-06 ([STA-805 comment `edf05764`](https://linear.app/state-machine/issue/STA-805#comment-edf05764), accessed 2026-12-06) |
| Date | 2026-12-06 |
| Deciders | The project lead |
| Ticket | [STA-805](https://linear.app/state-machine/issue/STA-805) (accessed 2026-12-06) |

## Context

Card 2.2 of the company page draws the cash bridge of one period. Each row is a bar on one value
axis. A step runs from the running total, and a total, such as operating cash flow, runs from zero.

One large step sets the span of the axis and squeezes every other bar. On 2026-12-06 the project
lead asked to handle very negative cash flow with care, and approved a design in which the axis of
the bridge has a bound. A bar past the bound draws to the bound and ends in a break mark.

The choice binds `bridgeAxis` in `src/pages/company/tabs/cashBridge.ts`, and each later bridge of
the Financials tab that reuses it, such as the bridge from revenue to net income of STA-808.

In this ADR, a **bar from zero** is a row of the bridge that starts at zero: net income, a total
of a roll-up, free cash flow, and the net change in cash.

## Decision

1. **The axis of a bridge reaches at most twice its largest bar from zero on each side of zero.**
   The bars from zero always fit, so a total never draws cut.
2. **A step past the bound draws to the bound and ends in a break mark.** The amount beside the
   bar keeps its full value, so no figure is lost.
3. **A bridge whose bars from zero are all zero keeps the span of its bars.**

## Options Considered

Counted on 2026-12-06 over every annual and quarterly period of the six fixtures in
`src/test/fixtures/company/` at commit `8f27f1b`. A period counts when a running total of the
bridge passes the bound. The script compared the running totals after net income, operating cash
flow, free cash flow, investing, and financing with the bound.

| Option | Periods that draw a cut bar | Example of a period cut |
| ------ | --------------------------- | ----------------------- |
| No bound | 0 | none |
| 1.5 times the largest bar from zero | 14 | Apple FY2019: other investing of +$56.4B, against a largest bar of $69.4B |
| **2 times (chosen)** | 10 | NVIDIA FY2023: other investing of +$9.2B, against a largest bar of $5.6B |
| 2.5 times | 4 | Amazon Q3 FY2017: investing of −$18.5B, against a largest bar of $3.8B |

- **2 times** draws an ordinary year whole, such as Apple FY2019, and still cuts a step that
  dwarfs every total of its period.
- **No bound** lets one step squeeze every other bar, the case the lead raised.
- **1.5 times** cuts ordinary years, such as Apple FY2019, so a reader often sees a break mark.
- **2.5 times** cuts almost nothing, so an outlier squeezes the bars of most periods it appears in.

## Consequences

- The length of a cut bar no longer shows its amount. The amount beside it does.
- A step that crosses zero draws on both sides of the zero line. A dashed mark at its start and a
  tint below zero, which DESIGN.md §8 describes, keep it from reading as a bar from zero.
- The count rests on six companies. A broader set can shift the count of cut periods.

## Open Questions

- The bound comes from the six fixtures. When the company page serves every company of the gold
  files, a count over all of them reopens the factor.

## Sources

- The request of the project lead in the session of STA-797 on 2026-12-06, with a screenshot of
  Meta's bridge of FY2025, which ends at −$6.3B.
- The fixtures: `src/test/fixtures/company/0000320193.json` (Apple), `0001045810.json` (NVIDIA),
  and `0001018724.json` (Amazon) at commit `8f27f1b`.
