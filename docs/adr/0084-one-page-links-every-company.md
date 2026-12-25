# ADR 0084: One Page Links Every Company

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat: "The company A-Z list is also not bad". The agent of STA-1090, within its task: the address, one page for all letters, and a separate file for the app |
| Ticket | [STA-1090](https://linear.app/state-machine/issue/STA-1090), accessed 2026-12-25 |

## Context

A crawler finds a page through a link or through a sitemap. On 2026-12-25, no public page had a link
to a company page in the HTML that the build writes. Only `sitemap-companies.xml` named the
company pages. The choice sets a public address, and it adds a file that the build must write.

The data of the companies is the product, so the page must not publish it.

## Assumptions

- A crawler reads an HTML file of 0.4 MB to its end. False if a search engine reports the page as cut.
- A link from a page of the site helps a search engine more than a line in a sitemap alone. False if
  Search Console shows no more indexed company pages after some months.
- The names and the tickers are public. `sitemap-companies.xml` and `/data/companies.json` hold them.

## Decision

1. **`/companies` lists each company of `sitemap-companies.xml`**, with a link, its ticker, and its
   name. One function of the build picks the companies for both.
2. **The page shows no figure.**
3. **The build writes every link into the HTML of the page.** Every reader gets the same file.
4. **The HTML shows the name as filed**, such as `Apple Inc.`, as the HTML of a company page does
   ([ADR 0034](0034-company-names-in-capitals.md), Amendment 1). The app shows the name in capitals.
5. **The app loads the list from `/data/listed-companies.json`**, which the build writes in the
   schema of `companies.json`.

## Amendment 1: The Footer Links to the Page

2026-12-25. Decided by the owner, in the chat. The question was "Should I merge the "Companies" footer
link into `dev` and release it to arkadic.com?", and the answer was "Yes".

- **Reason:** with a link on the sitemap page alone, a visitor needs two steps from any page. A
  link in the footer needs one.
- **Decision:** the footer links to `/companies` as "Companies", before "Privacy Policy".
- **Consequences:** the HTML of each public page that the build writes holds the link, because it
  holds the footer. This answers the open question below. The footer has one more link, which is
  one more line on a phone.

## Options Considered

Measured on 2026-12-25 on the output of
`CF_PAGES_BRANCH=dev npm run build` with 5,182 companies. "Compressed" is `gzip -c <file> | wc -c`.

| Option for the list of the app | Raw | Compressed | Tells which company is active |
| ------------------------------ | --- | ---------- | ----------------------------- |
| **A file of its own (chosen)** | 239 KB | 79 KB | Yes |
| `companies.json` | 682 KB | 202 KB | No |
| `companies.json` and `screener.json` | 3.8 MB | 975 KB | Yes |

The HTML of the page has 404 KB, and 82 KB compressed.

One page for each letter makes each file smaller, but it adds 27 addresses and a second step on the
way to a company. The HTML of one page is small enough, so the site has one page.

## Consequences

- A person who copies the page gets the names and the tickers, and no figure.
- A visitor who opens the address downloads the list twice: in the HTML, and in the file. The app
  replaces the HTML, so it cannot use the first copy without a second way to read the list.
- The page grows with the number of companies.
- `public/_routes.json` keeps `/companies` away from the function of the company pages, so the page
  stays a static file.
- A company without a ticker, or one that is not active, has no link on the page.

## Open Questions

- Only the sitemap page links to `/companies`. If search engines visit it too rarely, a link in the
  footer is the next step.

## Sources

- The function that picks the companies: `listedCompanies` in
  `scripts/gold-files/companySitemap.mjs` at commit `913f7b3`.
