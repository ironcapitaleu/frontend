# ADR 0088: Each Statement Has an Address

| Field | Value |
| ----- | ----- |
| Date | 2027-01-01 |
| Decided by | The owner, on 2027-01-01: the addresses, `/financials` and `/income-statement` as one page for Google, and no change of the look. The agent of STA-1219: `/financials` as the canonical page, and the switch that opens an address |
| Ticket | [STA-1219](https://linear.app/state-machine/issue/STA-1219), accessed 2027-01-01 |

## Context

The Financials tab shows one of three statements, and a switch picks it. With one address for all
three, a link cannot open the balance sheet. A search engine lists addresses, so it has no page
whose subject is the balance sheet or the cash flow of a company.

## Assumptions

- People search for a statement by its name, such as "apple balance sheet". The searches that
  Search Console reports show whether this is true.
- Google combines two addresses with one canonical link into one page. Google calls the link a strong
  signal, not a rule. A search result with `/income-statement` shows this to be false.

## Decision

1. **The balance sheet and the cash flow have an address each**, `/companies/:symbol/balance-sheet`
   and `/companies/:symbol/cash-flow`. Each has its own title, description, and canonical link.
   The HTML without JavaScript holds the main lines of that statement.
2. **`/financials` stays the page of the income statement** and its canonical address.
   `/income-statement` shows the same page, and its canonical link names `/financials`. The title and
   the HTML of `/financials` name all three statements on purpose, because the address already has
   its place in search. STA-1219 shows whether it competes with the new pages.
3. **All of them open the Financials tab.** The tab strip has no new entry. The statement switch
   looks the same, and it opens the address of the chosen statement.
4. **The sitemap does not list the new addresses.** STA-1219 tests them with a group of companies first.

## Amendment 1: The Sitemap Lists the Statements of 100 Companies

2027-01-01. Decided by the agent of STA-1219, within the test that the owner asked for.

- **Reason:** no link leads to the balance sheet and the cash flow, so the sitemap decides which
  companies take part in the test.
- **Decision:** the sitemap lists the two pages for 100 companies. This replaces decision 4 for them.
  They come from the 4,093 listed companies with a revenue, equity, and a free cash flow in US
  dollars. The source is `screener.json` and `listed-companies.json` of arkadic.com on 2027-01-01.
  The companies are sorted by revenue and cut into 100 blocks. Each block gives two neighbours, and
  chance puts one into the test and one into the control group. Nine companies with other attention,
  such as a chart post, are left out.
- **Consequences:** the list stays as it is while the test runs. The control group and the result are
  in the experiment log of the Linear project "Organic Growth". The build logs how many companies of
  the test have a statement page in the sitemap, so a loss shows.

## Options Considered

Read on 2027-01-01.

| Option | A link to a statement | Pages for a search engine | Look of the page |
| ------ | --------------------- | ------------------------- | ---------------- |
| **A (chosen): an address per statement, in one tab** | Yes | Three per company | No change |
| B: one address with a query, such as `?statement=balance` | Yes | One, if the canonical link names the page without the query | No change |
| C: a tab per statement | Yes | Three per company | Two more tabs, and new numbers for the cards |
| D: `/income-statement` redirects to `/financials` | Yes | Three per company | No change |

- D gives Google a stronger signal. The owner wants both addresses to open a page.

## Consequences

- The addresses are public, so a later change needs a redirect.
- A new statement needs an entry in `STATEMENT_PAGES`, a title, and its lines for the HTML.
- No link leads to the new addresses. The switch is a group of buttons, and the HTML links only the
  six tabs. Until the sitemap lists an address, a search engine finds it only through a link from
  another site. So most companies outside the test stay out of search.
- A press on the switch adds an entry to the history of the browser.

## Open Questions

- Do the new pages get more impressions than `/financials` alone? STA-1219 answers this.

## Sources

- The signals for one page with several addresses: [How to specify a canonical URL](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), accessed 2027-01-01.
- The scope: [STA-1219](https://linear.app/state-machine/issue/STA-1219), accessed 2027-01-01.
