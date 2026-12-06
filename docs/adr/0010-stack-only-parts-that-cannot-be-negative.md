# ADR 0010: Stack Only Parts That Cannot Be Negative

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-05 ([STA-739 comment `f79bfd57`](https://linear.app/state-machine/issue/STA-739#comment-f79bfd57), accessed 2026-12-05). Amendment 1 accepted by the project lead on 2026-12-06 ([STA-809 comment `35573084`](https://linear.app/state-machine/issue/STA-809#comment-35573084), accessed 2026-12-06) |
| Date | 2026-12-05 |
| Deciders | The project lead |
| Ticket | [STA-739](https://linear.app/state-machine/issue/STA-739) (accessed 2026-12-05) |

## Context

The design of STA-698 stacked the parts of a whole in one bar per period, and drew a negative part
below the zero line. Card 3.2 of the company page, operating income by segment, used that rule.
The first build of `PeriodBarChart` in STA-739 drew Meta's card 3.2 that way. The project lead
reviewed it on 2026-12-05 and asked why the loss of a segment draws under the profit of the other,
on the same spot of the period axis, and not beside it.

A stack lets a reader read the whole from the height of the bar. With a negative part, no mark
shows the whole. Meta in fiscal year 2022: Family of Apps made $42.7B and Reality Labs lost $13.7B.
The stack spans from −$13.7B to +$42.7B, $56.4B of bar, while the operating income of the
company is $29.0B.

The choice binds every chart of parts on the company page: cards 3.1, 3.2, and 4.1 today, and any
later chart of parts.

## Decision

1. **Parts of a whole stack only when no part can be negative,** such as revenue by segment
   (card 3.1) or repurchases and dividends (card 4.1).
2. **A measure that can be negative in a part draws the parts side by side,** each against zero.
   Card 3.2 draws its segments side by side.
3. **`PeriodBarChart` keeps a negative part in a stack below the zero line,** so a stack whose
   part turns negative against the rule above still draws every value at its true sign.

## Amendment 1: Shares of One Whole in One Period

Date: 2026-12-06.

Card 2.3 of the balance sheet (STA-809) splits two wholes of one period into parts: total assets,
and total liabilities and equity. Shareholders' equity is a part of the second whole, and it can be
negative. Rule 1 then asks for parts side by side. The review of
[ironcapitaleu/frontend#475](https://github.com/ironcapitaleu/frontend/pull/475) (accessed
2026-12-06) found that the card stacks them.

The question of the Context does not arise in card 2.3. It draws one period, and a table under the
bar states the amount and the share of each part. Side by side bars of one period show the amounts
but not the share of the whole, which is what the card is for.

Counted on 2026-12-06 over the six fixtures of `goldCompanyFiles`, every annual and quarterly
period, with `ownsAndOwes` of that PR: no period holds a named part below zero. Four quarters of
Microsoft, from 2016-06-30 to 2017-03-31, hold liabilities plus equity above their total, so their
rest is below zero.

1. **A bar of the shares of one whole in one period stacks when no part is negative in that
   period.** Card 2.3 is such a bar.
2. **When a part is negative, the parts draw side by side, each against one zero line, and a
   sentence names the part.** The same holds when the parts add up to more than the whole, with
   the rest below zero. The table keeps the amount and the share of each part.
3. **Rules 1 and 2 of the Decision stay for every chart of parts over periods.**

Options put to the project lead on 2026-12-06:

| Option | A negative part |
| ------ | --------------- |
| No bar, a sentence names the part | Draws nothing |
| **Side by side when a part is negative (chosen)** | Draws below the zero line |
| Always side by side | Draws below the zero line, and no whole ever stacks |

The lead chose the second, so a reader still sees each part when equity turns negative.

Consequences: a company with negative equity shows the parts of its liabilities and equity side by
side on card 2.3, with the equity below zero. Its assets still stack.

## Options Considered

Read on 2026-12-05 from `src/test/fixtures/company/0001326801.json` (Meta, fiscal years 2019 to
2025) at commit `af0ef13` of `feat/period-bar-chart`.

| Option | Meta FY2022 shows the company total | Each segment reads against zero | Bars per period |
| ------ | ----------------------------------- | ------------------------------- | --------------- |
| **A, side by side for 3.2 (chosen)** | No | Yes | 2 |
| B, stacked with losses below zero (STA-698) | No, the bar spans $56.4B for a total of $29.0B | Only the part next to zero | 1 |
| C, stacked plus a line for the total | Yes | Only the part next to zero | 1, plus a line on a bar chart |

- **A** reads each segment at once, and the growing loss of Reality Labs reads from year to year.
- **B** is the design that the review questioned. Its height suggests a whole that does not
  exist.
- **C** mixes a line into a bar chart and still hides all parts but the first from zero.

## Consequences

- Card 3.2 takes as many bars per period as the company has segments, up to five. On a phone,
  five segments and seven years give narrow bars. The tooltip picks one bar by its column, as
  ADR 0011 says.
- The total of the segments is not on card 3.2. Card 3.3 and the income statement show it.
- A chart of parts asks of its data whether a part can be negative. The ticket of each card
  answers it from the field: revenue cannot be negative, and income can.

## Open Questions

- Card 4.1 assumes that repurchases and dividends are never negative in the file. STA-752 checks
  the fixtures and reopens this ADR if one is.

## Sources

- The review of the project lead in the session of STA-739 on 2026-12-05.
- Meta operating income by segment: `src/test/fixtures/company/0001326801.json` at commit
  `af0ef13`, the `segments` block: Family of Apps `42661000000` and Reality Labs `-13717000000` for
  the year that ends on 2022-12-31.
