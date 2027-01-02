# ADR 0090: Each Breakdown Has an Address

| Field | Value |
| ----- | ----- |
| Date | 2027-01-02 |
| Decided by | The owner, on 2027-01-01: the addresses, `/segments` as the main page, and no change of the look. The agent of STA-1241: the rule for a company whose first breakdown is not the business segments |
| Ticket | [STA-1241](https://linear.app/state-machine/issue/STA-1241), accessed 2027-01-02 |

## Context

The Segments tab shows up to three breakdowns of a company: by business segment, by region, and by
product. A switch picks one. With one address for all three, a link cannot open the products, and a
search engine has one page for three subjects. [ADR 0088](./0088-each-statement-has-an-address.md)
solved the same problem for the statements.

## Assumptions

- People search for one breakdown, such as "apple revenue by product". The searches that Search Console
  reports show whether this is true.
- Google follows the canonical link of a page that shows the same as another one. A search result with
  `/segments/business` shows this to be false.

## Decision

1. **The geographic segments and the products have an address each**,
   `/companies/:symbol/segments/geographic` and `/companies/:symbol/segments/products`. Each has its own
   title, description, and canonical link. The HTML without JavaScript holds the tables of that
   breakdown alone.
2. **`/segments` stays the main page.** It opens the first breakdown that the company reports, in the
   order business, geographic, product. Its HTML holds the tables of all breakdowns.
3. **An address that shows the same as `/segments` names it as its canonical link.** This holds for
   `/segments/business`, for the first breakdown of a company without business segments, and for a
   breakdown that the company does not report.
4. **All of them open the Segments tab.** The tab strip has no new entry. The switch looks the same, and
   it opens the address of the chosen breakdown.
5. **The sitemap does not list the new addresses.** A test with a group of companies comes first.

## Options Considered

| Option | Pages for a search engine | Look of the page |
| ------ | ------------------------- | ---------------- |
| **A (chosen): an address below `/segments`** | One per breakdown | No change |
| B: an address next to `/segments`, such as `/products` | One per breakdown | No change |
| C: a query, such as `?by=product` | One, if the canonical link names the page without the query | No change |
| D: `/segments/business` as the main page, and `/segments` without one | One per breakdown | No change |

- B hides that the page belongs to Segments.
- D gives up the address that search engines already list.

## Consequences

- The addresses are public, so a later change needs a redirect.
- The route of a company page has a third part, so `public/_redirects` has two more rules.
- A company that starts to report business segments moves its geographic segments from `/segments` to
  their own page.
- A press on the switch adds an entry to the history of the browser.

## Open Questions

- Do the new pages get impressions that `/segments` does not get? The test of STA-1241 answers this.

## Sources

- The signals for one page with several addresses: [How to specify a canonical URL](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), accessed 2027-01-01.
- The scope: [STA-1241](https://linear.app/state-machine/issue/STA-1241), accessed 2027-01-02.
