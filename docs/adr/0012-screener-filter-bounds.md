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

Only revenue and net debt have ready-made ranges in money. The bounds of revenue are 100M, 1B, 10B,
and 100B. The bounds of net debt are 0, 1B, and 10B. The Canadian dollar can be worth 0.63
to 1.11 US dollars, and the euro 0.14 to 1.33. At these rates, a conversion moves none of the 5
active rows across a bound:

| Active row | Currency | Revenue | Net debt | Rates in US dollars that keep its side |
| ---------- | -------- | ------- | -------- | -------------------------------------- |
| Canadian Pacific Kansas City | CAD | 16,007M | None | 0.625 to 6.25 |
| Imperial Oil | CAD | 55,993M | 554M | 0.179 to 1.79 |
| Enbridge | CAD | 89,929M | None | 0.111 to 1.11 |
| Canopy Growth | CAD | 308.3M | −117.1M | 0.324 to 3.24 |
| CECO Environmental | EUR | 750.0M | None | 0.133 to 1.33 |

The row of CECO Environmental is probably a data error. Its company file gives a revenue of exactly
750M for 2024 and for 2025, and no other figure. The ticket
[STA-997](https://linear.app/state-machine/issue/STA-997) (accessed 2026-12-24) checks it against
the filing. If the row reports in US dollars, 4 active rows stay, and the reason still holds.

### Decision

1. **An amount compares as filed everywhere on the screener:** in a filter, a sort, a distribution,
   a median, and the share of companies that sit lower in the preview. This confirms part 3 of the
   decision and closes its open question.
2. **The page names the currency of such a row.** The table writes it after the name of the
   company, such as `CAD`, and the preview says that its amounts are not converted.

### Options

- **Keep US dollar rows only in an amount filter:** it drops up to 5 companies from each
  amount filter, also those that match after a conversion.
- **Convert to US dollars:** it compares like with like, but the gold files hold no exchange
  rates. It needs a source of rates in `arkad` for 5 active rows.
- **Compare as filed, and name the currency (chosen):** it needs no new data.

### Assumptions

- Few active companies report in another currency. If a release of the gold files holds 60 of them,
  about 1% of the active rows, the decision is open again.
- No active row changes sides of a ready-made range after a conversion to US dollars. If one does,
  such as a new row in JPY or KRW, the decision is open again.

### Consequences

- A bound that the reader types can still put one of the 5 rows on the wrong side. For example, a
  revenue of at least 14B keeps Canadian Pacific Kansas City with CAD 16.0B. At a rate of 0.72,
  that is 11.5B US dollars.
- A reader who shows companies that stopped filing sees all 29 rows. One of them is in
  KRW, whose unit is worth far less than a US dollar, so its amounts look far too large.
- The page trusts the currency of the gold file. If the file gives a wrong one, the page names it.

### Sources

- The counts and the amounts: `https://arkadic.com/data/screener.json`, read on 2026-12-24. Its
  `as_of` is 2026-12-23, and its SHA-256 starts with `ae5a7cff33d25b8c`. The next gold release
  replaces the file at this address, so the table above keeps the amounts.
- The revenue of CECO Environmental: `https://arkadic.com/data/companies/0000003197.json`, with the
  same date, read on 2026-12-24.
- No exchange rate was measured. The table gives the range of rates that the decision needs, and the
  rate of 0.72 is an example.
- The ready-made ranges: `src/components/screener/filterMenu.logic.ts` at commit `7fd7770`.

## Amendment 3: Money Compares Within One Currency

Date: 2026-12-28. Decided by the owner, in the brief of the epic Foreign Filers
([STA-1185](https://linear.app/state-machine/issue/STA-1185), accessed 2026-12-28): the
screener never ranks amounts of different currencies. The agent of the ticket chose the order of the groups
and the rule for the distributions, the medians, and the preview.

### Reason

Amendment 2 compares amounts as filed, on the assumption that few active companies report in another
currency. It opens the decision again at 60 of them. The gold files will hold the foreign companies
that report in US GAAP. In 2026, at least 622 companies filed a 20-F or 40-F with US GAAP data, and
many report in CNY, JPY, or EUR. A sort by revenue as filed then puts a company with 1T yen above one
with 100B US dollars.

### Decision

This replaces part 3 of the decision and part 1 of Amendment 2.

1. **Money compares only within one currency.** The table compares money in US dollars. The preview
   compares it in the currency of the company.
2. **A sort by money places the other currencies after the US dollar rows,** in one group per currency. A
   filter on money drops them. The page says both.
3. **A distribution and a median of money cover the US dollar rows,** so the bars agree with the filter
   that a drag on them sets.
4. **Ratios and share counts compare across every company.**

Part 2 of Amendment 2 stays: the page names the currency of a row that is not in US dollars.

### Options

- **Compare as filed (Amendment 2):** wrong for hundreds of rows.
- **Convert to US dollars:** it compares every row, but needs a source of exchange rates in `arkad`. The
  owner decided that amounts stay in the currency of the company.
- **Compare within one currency (chosen):** it needs no new data and shows no wrong order.

### Assumptions

- Most readers compare US dollar companies. If readers ask for a table in another currency, a
  choice of the currency can replace the fixed US dollar.

### Consequences

- No filter on money finds a company that reports in another currency. The line under the count says how
  many it leaves out.
- The bars of the preview keep the scale made for US dollars. A company with 150B yen and one with 10T
  yen sit in the same last bar. The percentage beside the bars is right.
- A saved screen with a filter on money can match fewer companies than before.
- A new figure in money must go through `comparableRows` or `comparableValue`.

### Sources

- The count of 622 companies, and the decision on the currency: the brief of the epic,
  [STA-1185](https://linear.app/state-machine/issue/STA-1185), accessed 2026-12-28.
- The code: `src/components/screener/screener.logic.ts`.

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
