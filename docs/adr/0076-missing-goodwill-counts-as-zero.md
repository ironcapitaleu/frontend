# ADR 0076: Missing Goodwill Counts as Zero in the Tangible Equity

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner (the line always shows), and the agent of STA-1050 (the note) |
| Ticket | [STA-1050](https://linear.app/state-machine/issue/STA-1050) (accessed 2026-12-25) |

## Context

Overview card 1.8 draws the return on tangible equity: the net income over the average of the equity less
goodwill and intangible assets. A company file leaves out a line without a value. It does not say if the
company has no goodwill, or if the filing gives it in a form that the backend does not read. The balance
sheet cards count one missing line of "Goodwill and intangibles" as zero, and give no value if both are
missing.

The owner wants the line on every company page, in the legend, where the reader can pick it.

## Assumptions

- Most companies without a value have no goodwill, or an amount too small for a line of its own.
- The file has an equity for almost every year with a net income.

## Decision

1. **Goodwill or intangible assets that the file does not hold count as zero** in the tangible equity.
2. **The note under the chart names each such year** and the missing line. It also says what tangible equity
   is, and it names each year that has a return on equity but no return on tangible equity.
3. **A missing equity or net income still gives no value**, and neither does an average that is not above zero.

## Options Considered

Read on 2026-12-25 from the fixtures in `src/test/fixtures/company/`.

| Option | Apple, FY2015 to FY2026 | Alphabet, FY2016 to FY2025 |
| ------ | ----------------------- | -------------------------- |
| **A, a missing value counts as zero (chosen)** | A value in every year | A value in every year |
| B, a missing value gives no return | FY2015 to FY2017 only | No value for FY2023 to FY2025 |

- **A** gives a return that is too low if the company has goodwill that the file does not hold. The note tells
  the reader.
- **B** hides the line for most companies. In a sample of 190 companies with an equity, 69 hold both lines.

## Consequences

- For a company without goodwill and intangible assets, the line covers the return on equity. The legend
  names both.
- The end labels need 16 px between two lines. If the two returns on equity end closer than that, the card shows
  no end label, also for the return on assets. The legend still names each line.
- A company with goodwill above its equity in every year has a legend entry without a line. The note says why
  if the return on equity has a value. If the equity is missing, or its average is not above zero, neither
  return has a value, and the note gives no reason.
- The rule holds only for the tangible equity. A missing capital expenditure still gives no free cash flow.

## Open Questions

- If the company file tells a company without goodwill from a value that is not found, the decision is open
  again.

## Sources

- `src/test/fixtures/company/` at `9eda73a`: `Equity`, `Goodwill`, and `IntangibleAssets` of the annual lines.
- The sample of 190 companies: "Additional Notes" of
  [STA-1050](https://linear.app/state-machine/issue/STA-1050), accessed 2026-12-25. The triage of user feedback
  counted it on 2026-12-25.
