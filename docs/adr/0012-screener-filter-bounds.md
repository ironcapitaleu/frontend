# ADR 0012: A Screener Bound Is a Number in the Unit of Its Field

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-09 ([STA-726 comment `87d06482`](https://linear.app/state-machine/issue/STA-726#comment-87d06482), accessed 2026-12-09) |
| Date | 2026-12-05 |
| Deciders | The project lead |
| Ticket | [STA-726](https://linear.app/state-machine/issue/STA-726) (accessed 2026-12-05) |

## Context

The screener filters the rows of `screener.json` by the eight numeric filters of `DESIGN.md` §7,
"Filters". `FilterState` in `src/components/screener/screener.logic.ts` holds the bound of each
filter. The filter rail (STA-731), the slider with a log scale (STA-730), the strip of medians
(STA-729), and the chips of the active filters (STA-733) all read or write this state. So the shape
of a bound binds four tickets.

The sample screener over `Stock` holds each bound as the string of a form input, and parses it when
it filters. The new rail uses `DistributionSlider`, which gives a number.

`screener.json` holds an amount in the currency the company reports in. The file of 2026-12-05
holds 15,299 rows. 15,270 report in USD. 29 report in another currency: CAD 14, CNY 6, EUR 4,
AUD 2, HKD 1, KRW 1, GBP 1. The gold files hold no exchange rates.

Terms:

- **Bound**: the minimum or the maximum of one numeric filter.
- **Amount**: a field in money, such as `revenue_ttm` or `net_debt`.
- **Ratio**: a field that is a share of another field, such as a margin or a growth rate.

## Decision

1. **A bound is `number | null`.** `null` means the filter is not set. No string and no parse step
   sit between the slider and the filter.
2. **A bound is in the unit of its field.** A ratio bound is a fraction, so `0.2` means 20%, as in
   `screener.json` and the presets of §7. An amount bound is a number of currency units, so `1.5e9`
   means 1.5 billion.
3. **An amount bound compares the amount as filed, whatever the currency of the row.** A chip shows
   no currency sign, such as `≥ 1.5B`. STA-787 decides the rule for rows in another currency.
4. **A bound is inclusive, and an active bound drops a row whose value is `null`.** A row whose
   value equals the bound stays.

## Amendment 1: A Bound Has Two Ends, on Any Numeric Column

Date: 2026-12-23. Decided by the project lead, who approved the design in the session of 2026-12-23.

### Reason

Each filter holds one end: a minimum, or a maximum for net debt and the change in shares. The
approved design sets a range on the distribution in the head of a column, such as a revenue of 1B
to 10B. One end cannot hold this. The design also bounds any numeric column, not eight of them.

### Decision

1. **A numeric filter holds a minimum and a maximum.** Each end is `number | null`, and `null` means
   that end is open. A filter with two open ends is not set.
2. **Every numeric field of `screener.json` that the table can show takes a filter.**

Parts 2, 3, and 4 of the decision stay: the unit of the field, the comparison as filed, and an
inclusive bound that drops a row without a value.

### Consequences

- An active filter drops many rows. On 2026-12-22, 4,656 of the 6,140 active companies reported no
  value for net debt. So the page says how many companies a filter leaves out for a missing value.
- The rule for amounts in another currency stays open (STA-787).

### Sources

- The counts: `screener.json` of 2026-12-22, read on 2026-12-23.

## Amendment 2: Amounts in Another Currency Stay as Filed

Date: 2026-12-24. Decided by the project lead, in the session of 2026-12-24. Ticket:
[STA-787](https://linear.app/state-machine/issue/STA-787) (accessed 2026-12-24).

### Reason

Part 3 of the decision left the rule for rows in another currency open. Amendment 1 did the same.
The screener now shows active companies only, unless the reader asks for the others. That leaves
few rows in another currency:

| Rows | All | In another currency |
| ---- | --- | ------------------- |
| In the file | 15,312 | 29: CAD 14, CNY 6, EUR 4, AUD 2, HKD 1, KRW 1, GBP 1 |
| Active | 6,140 | 5: CAD 4, EUR 1 |

The ready-made ranges of an amount end at 100M, 1B, 10B, and 100B. None of the 5 active rows
changes sides of one of these bounds if its amounts are converted to US dollars, as long as the
Canadian dollar is worth between 0.63 and 1 US dollar, and the euro between 1 and 1.33. The first row
to change sides is Canadian Pacific Kansas City, with a revenue of CAD 16.0B against the bound of 10B.

### Decision

1. **An amount compares as filed, in a filter, in a sort, and in a distribution.** This confirms
   part 3 of the decision and closes its open question.
2. **The page names the currency of such a row.** The table writes it after the name of the
   company, such as `CAD`, and the preview says that its amounts are not converted.

### Options

- **Keep US dollar rows only in an amount filter:** it drops 5 companies from each amount filter,
  and the reader does not expect that.
- **Convert to US dollars:** it is exact, but the gold files hold no exchange rates. It needs a
  source of rates in `arkad` for 5 active rows.
- **Compare as filed, and name the currency (chosen):** it needs no new data.

### Assumptions

- Few active companies report in another currency. If a release of the gold files holds 60 of them,
  about 1% of the active rows, the decision is open again.

### Consequences

- A bound that the reader types can still put one of the 5 rows on the wrong side. For example, a
  revenue of at least 14B keeps Canadian Pacific Kansas City with CAD 16.0B.
- A reader who shows companies that stopped filing sees all 29 rows, and the KRW row differs from US
  dollars by a factor of about a thousand.

### Sources

- The counts and the amounts: `https://arkadic.com/data/screener.json` with the date 2026-12-23, read
  on 2026-12-24.
- The ready-made ranges: `src/components/screener/filterMenu.logic.ts` on 2026-12-24.

## Options Considered

Counted on 2026-12-05 in `screener.json` of the gold release `2026-12-05-1fd6d414`.

| Option | Parse step | Unit the slider gives | Non-USD rows an amount bound compares wrongly |
| ------ | ---------- | --------------------- | --------------------------------------------- |
| **A, `number \| null` in the unit of the field (chosen)** | None | The same | 29 of 15,299 |
| B, the string of a form input, as the sample | At every filter | A number, turned into a string and back | 29 of 15,299 |
| C, A plus amounts in USD only | None | The same | 0, but the 29 rows leave every amount filter |
| D, A plus conversion to USD | None | The same | 0, but needs exchange rates in gold |

- **A** passes the number of the slider through, and the presets of §7 already use fractions.
- **B** adds a parse step and a second form of the same value. No input of the new rail gives text.
- **C** and **D** change which rows match. The project lead moved that choice to STA-787 on
  2026-12-05, so this ADR keeps the comparison as filed.

## Consequences

- Revenue ≥ 1B keeps a company that reports ₩1.2B of revenue, about $0.9M. A sort by an amount mixes
  currencies in the same way. This holds for 29 rows until STA-787 lands.
- A ratio filter compares like with like in every currency.
- A component that formats a bound reads the unit from the filter, not from the value.

## Open Questions

- The rule for amounts in another currency: STA-787 answers it, and amends this ADR.

## Sources

- The count of currencies: `screener.json` of
  `gs://arkad-dev-516509-gold-files/releases/2026-12-05-1fd6d414-5205-4d64-af61-0b45a05d5bb4/gold.tar.gz`,
  counted on 2026-12-05.
- The reviews of [ironcapitaleu/frontend#444](https://github.com/ironcapitaleu/frontend/pull/444)
  (accessed 2026-12-05).
- The answers of the project lead on the currency rule and on this ADR, quoted word for word
  ([STA-726 comment `dca45939`](https://linear.app/state-machine/issue/STA-726#comment-dca45939),
  accessed 2026-12-05).
