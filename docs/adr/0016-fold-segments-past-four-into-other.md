# ADR 0016: Fold the Parts Past the Fourth into "Other"

| Field | Value |
| ----- | ----- |
| Status | Proposed. The project lead confirms |
| Date | 2026-12-05 |
| Deciders | The project lead |
| Ticket | [STA-751](https://linear.app/state-machine/issue/STA-751) (accessed 2026-12-05) |

## Context

A chart has five series colors, `chart-1` to `chart-5`. The rule "Five colors at most" of
`DESIGN.md` §3 folded "a sixth series and later" into one group in `chart-5`. The Segments tab
(STA-751) is the first chart that folds. Read as written, the rule keeps five parts and adds the
group as a sixth part. The fifth part and the group then both draw in `chart-5`, and the reader
cannot tell them apart.

The fold has to pick which parts stay. The segments of a company come in the order of the file,
which is not the order of size. A company that renames its segments, such as NVIDIA and Alphabet,
lists old segments that report no revenue in recent years.

The choice binds every chart of one company that folds parts: cards 3.1, 3.2, and 3.4 today, and
`ShareBar`, whose callers fold the same way.

## Decision

1. **A chart with more than five parts keeps four and folds the rest into one "Other" part,**
   drawn in `chart-5`. A chart draws five parts at most, each in its own color.
2. **The parts take the order of their latest revenue.** A segment that reports a revenue in a
   later fiscal year comes first. Between two that report in the same year, the larger revenue
   comes first. So the fold takes the old and the small segments.
3. **In each year, "Other" sums the folded parts that hold a value in that year.** Its revenue or
   its operating income is missing when one of those parts misses it, so the margin of "Other"
   never divides the sums of different parts.

## Options Considered

Counted on 2026-12-05 from the six fixtures in `src/test/fixtures/company/` at commit `d76db9f`.

| Option | Colors in a chart of six parts | Parts drawn alone | Charts in the fixtures that fold |
| ------ | ------------------------------ | ----------------- | -------------------------------- |
| **A, four and "Other" (chosen)** | 5, each part its own color | 4 | 0 |
| B, five and "Other" | 5, the fifth part and "Other" share `chart-5` | 5 | 0 |
| C, small multiples | 1 per chart | 6 | 0 |

- **A** keeps the promise of §3 that each color names one series.
- **B** draws two parts in one color, so the legend cannot name either one.
- **C** turns one card into six charts. A card of the company page holds one chart.

No fixture holds more than five segments on an axis. Apple and NVIDIA hold five business segments,
and Amazon and Meta five geographic segments. So the fold changes no chart of the fixtures today.

## Consequences

- A company with six segments shows four of them and "Other", not five and "Other".
- The "Data" table and card 3.3 list "Other" as one row. The folded segments do not show by name.
- A company that reports a segment in one year with a missing operating income shows no operating
  income of "Other" for that year.

## Open Questions

- A company with more than five segments on one axis reopens the decision, when a reader compares
  the chart with the filing.

## Sources

- Segment counts per axis: `segments.segments[].axis` of each file in
  `src/test/fixtures/company/` at commit `d76db9f`, counted with a Python script on 2026-12-05.
