# ADR 0056: The Industry Template Selects the Rows, and the App Computes the Pretax Margin

| Field | Value |
| ----- | ----- |
| Date | 2026-12-23 |
| Decided by | The agent of STA-923. The project lead asked in the chat to show the industry templates to readers |
| Ticket | [STA-923](https://linear.app/state-machine/issue/STA-923), accessed 2026-12-23 |

## Context

From schema version 4, gold leaves the gross margin and the operating margin of a bank empty. The
company page drew both as series without a value. A reader can take them for missing data.

The company file has no pretax margin. The screener file has one, `pretax_margin_ttm`, for the
trailing twelve months alone.

The gold release of 2026-12-23 holds 940 companies with the template `bank`. In their fiscal years,
they hold these lines:

| Line | Banks with a value |
| ---- | ------------------ |
| `Revenue` | 701 |
| `PretaxIncome` | 611 |
| `OperatingIncome` | 23 |
| `GrossProfit` | 13 |

Insurers, broker-dealers, and real estate companies raise the same question later.

## Assumptions

- A pretax margin compares two banks better than no margin. If gold adds metrics for banks, such as
  a net interest margin, they join these rows.
- The rows of a template differ from the standard rows in a few places. If they differ in most, a
  row list of its own per template is simpler.

## Decision

1. **The template of the company selects the rows and the series.** A template without rows of its
   own, an unknown one, and `null` get the standard rows.
2. **A bank shows the pretax margin in place of the gross margin and the operating margin.** The rule
   holds even if the bank has a value in `GrossProfit` or `OperatingIncome`.
3. **The parser computes the pretax margin of each period** as `PretaxIncome` over `Revenue`.

## Amendment 1: No Ratio Over a Negative Revenue

Date: 2026-12-23.

### Reason

Gold divides by each revenue that is not zero, so a loss over a negative revenue gives a positive
margin. In the release of 2026-12-23, 38 banks have a period with a negative revenue and a pretax
income. Revenue growth has the same defect, because a rise from a negative revenue shows as a fall.

### Decision

1. **The parser leaves a ratio over revenue empty where the revenue is not above zero.** This holds
   for every company and for six ratios: the pretax margin, the gross, operating, net, and free
   cash flow margins, and the R&D share.
2. **The parser leaves the revenue growth empty where the revenue a year before is below zero.** It
   reads the sign from `revenue * (1 + growth)`.

### Consequences

- The company file and the screener file keep these values until gold drops them
  ([STA-800](https://linear.app/state-machine/issue/STA-800), accessed 2026-12-23). The screener
  shows them until then.
- Part 2 depends on the formula of gold, revenue over the revenue a year before, minus 1. If gold
  changes the formula, change the parser too
  ([metrics.sql](https://github.com/ironcapitaleu/arkad/blob/182c9a88bfaa2e60ff67e3627932a2ae359ae688/gold/sql/metrics.sql),
  accessed 2026-12-23).
- Part 2 does not cover a revenue that goes from below zero to exactly zero. The product is then
  zero and shows no sign, so the growth of -100% stays.

## Amendment 2: Gold Holds the Statement Rows

Date: 2026-12-24.

### Reason

This ADR left open which rows insurers, broker-dealers, and real estate companies need. The roll-up
of the lines lives in the `xbrl` crate of `arkad`. A second list of rows in the app can differ from
it.

### Decision

1. **`layouts.json` of gold holds the rows of the three statements for each template.** ADR 0154 of
   `arkad`
   ([Gold Publishes the Lines of a Template](https://github.com/ironcapitaleu/arkad/blob/06e8b14bd36a255a0f2e11133817cf323a038c71/docs/adr/0154-gold-publishes-the-lines-of-a-template.md),
   accessed 2026-12-24) records the decision for gold.
2. **The app reads the rows through `StatementLayoutSource`.** Never add a list of statement rows for
   a template to the app.

### Consequences

- The margins stay in the app, because the file does not hold them.
- A company without a template, or with an unknown one, gets the rows of `industrial`.
- [STA-1005](https://linear.app/state-machine/issue/STA-1005), accessed 2026-12-24, moves the
  Financials tab to these rows.

## Amendment 3: The Financials Tab Follows the Layout

Date: 2026-12-24. Decided by the agent of STA-1005.

### Reason

The layout gives each row an indent. In a bank, the interest income stands above the net interest
income that it adds up to. In the cash flow, the adjustments follow the net income, and all of them
add up to the operating cash flow. If each row closed over the deeper rows below it, the net income
would hide the steps to the next total.

### Decision

1. **The layout replaces the row lists of the app, for the table and for the CSV file.** The app
   adds the margins, the amounts per share, and the free cash flow. Never add another row.
2. **A row closes only over its own parts.** A row that is a step to the next total always shows.
   In the income statement, every row right below a key total is such a step. In the cash flow, so
   is every row right below a total that an "other" row starts from.
3. **A layout without operating income shows the pretax margin.** This replaces part 2 of the
   decision for the Financials tab, so an insurer gets the pretax margin too. Card 1.2 still reads
   the template.
4. **A row that reduces its total stands below zero on the balance sheet and in the cash flow.**
   The CSV file has the same sign as the table. A cost of the income statement stays above zero.
5. **The Financials tab shows an error if the layouts do not load.** A second list of rows as a
   reserve can differ from gold.

### Consequences

- The site needs a gold release that holds `layouts.json`.
- A reader of an older CSV file finds other labels, more rows, and outflows below zero.
- Cards 2.3 and 2.4 keep their own lines
  ([STA-932](https://linear.app/state-machine/issue/STA-932), accessed 2026-12-24).

## Amendment 4: The Income Bridge Follows the Layout

Date: 2026-12-25. Decided by the agent of STA-932 and STA-1083.

### Reason

Card 2.3 looked for the costs of an industrial company. For Berkshire Hathaway in FY2025, it put 289.0
billion USD into "Other items", and the file holds the lines behind that amount.

### Decision

1. **For a bank and an insurer, card 2.3 reads the income statement of the layout.** Its costs are
   the rows one level below the totals, between the revenue and the income before tax. If the revenue
   of a bank holds the interest income, the interest expense above the revenue is a cost too. Never
   add a list of lines per company.
2. **Every other template keeps the lines of card 2.3.** Their layouts hold an operating income.
3. **One row holds what the costs leave open before tax.** Its words are those of card 3.5. The
   layout of a bank holds no such row, so the pointer lights nothing in the table.
4. **If the file lacks the income before tax, the card adds the income tax to the net income and says
   so**, as card 3.5 does
   ([ADR 0059](0059-bank-and-insurer-flow-from-the-revenue-sources.md)). If the file lacks the income
   tax too, the card shows no income before tax.

### Consequences

- The count covers the latest fiscal year of 698 banks. For 658 of them, the costs explain the income
  before tax within 0.1 % of the revenue. For 15 more, they do so with the interest expense. 157 of
  the 190 insurers have a total of their costs and an income before tax, filed or computed. The total
  explains the income of 128 of them.
- A new cost row in the layout shows on card 2.3 without a change of the app.

### Sources

- The gold release of development of 2026-12-25, read on that date.

## Amendment 5: The Cost Structure Follows the Layout

Date: 2026-12-25. Decided by the agent of STA-932 and STA-1083.

### Reason

Card 2.4 looked for the cost of revenue, the R&D, and the SG&A of an industrial company. A bank and an
insurer file none of them, so the card was empty.

### Decision

1. **For a bank and an insurer, card 2.4 draws the costs that card 2.3 subtracts, split into their
   parts.** One more line holds the rest of a cost.
2. **A part takes a line if most periods hold it.** Count the periods in which the file holds the cost
   or a part. A part takes a line if more than half of them hold it. A part of fewer periods stays in
   the rest. If no part takes a line, the cost itself does. With a line for each part, 24 companies have
   no rest in most fiscal years. With a line only for a part without a gap, 18 companies lose a part
   that one or two years lack.
3. **If the file holds no total, each part takes a line**, because no rest can hold it. A total in a few
   periods is enough for part 2. The other option gives each part a line unless most periods hold the
   total. With it, GWG Holdings loses its cost of the latest fiscal year, and no company gains a line.
4. **The window of a desktop decides which parts take a line**, on a phone too. A phone shows fewer
   periods, so its own window can split the same cost in another way. A drawn part without a value
   in the periods of the phone takes no line there, and the rest holds what the other parts leave. If no
   drawn part has a value there, the cost itself takes the line.
5. **The rest has no share in a period that lacks a part with a line**, because it holds that part too. The
   table of card 2.1 counts the missing part as zero, so its rest shows a value there. The table also
   gives a part of too few periods its own row, so its rest is smaller in those periods.
6. **The page leaves out card 2.4 when no cost has a share**, for every template.

### Consequences

- In the annual view, card 2.4 has a line for 704 of 707 banks and for 187 of 190 insurers.
- For 11 companies, the parts exceed the cost in some fiscal year, so the line of the rest is below
  zero there. The card draws the lines as the file holds them. For State Auto Financial, the file holds
  a total of 7.3 million USD in FY2014 and 472.6 million USD of parts, so the total in gold needs a
  check.
- Two insurers file a cost for the latest period, but no part that has a line. So that cost has no share
  there: Voya Retirement Insurance and Annuity in the annual view, and AmerInst Insurance Group in the
  quarterly view.
- For Equitable Financial Life Insurance Company of America, the latest quarter has a part and no
  total. The part has too few quarters for a line, so card 2.4 leaves it out.
- Of 1,357 sampled companies with another template, 348 had an empty card 2.4. They show card 2.3
  alone.

### Sources

- The gold release of development of 2026-12-25, read on that date. The sample is every eighth company
  file of the other templates. The counts cover the files with a fiscal year.

## Options Considered

| Option | Why it lost |
| ------ | ----------- |
| **Rows by template, margin from the parser (chosen)** | |
| Hide each series without a value, for every company | A bank keeps the net margin alone, and a gap in the data of another company hides its row too |
| A pretax margin in the company file | It needs a new schema version, and the file already holds both lines |
| The pretax margin for every company | A fourth line on the margin card of each company, next to the operating margin |

## Consequences

- 606 of the 940 banks show both margins in the annual view. 95 have no pretax margin in any fiscal
  year and show the net margin alone. 239 show no margin: 233 of them have no fiscal year in gold,
  and 6 have no `Revenue`.
- Cards 2.3 and 2.4 of the income statement do not read the template
  ([STA-932](https://linear.app/state-machine/issue/STA-932), accessed 2026-12-23).
- The Side by Side page offers the operating margin for every company. It is empty for a bank.
- The rule for the pretax margin exists twice: in gold for the screener, and in the app for the
  company page. A change needs both.

## Open Questions

- Which rows insurers, broker-dealers, and real estate companies need.

## Sources

- The counts: the archive `releases/2026-12-23-a500129f-9859-4d42-ac54-3f9497cdeefa/gold.tar.gz` of
  the gold files of development, read on 2026-12-23.
