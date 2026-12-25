# ADR 0080: The HTML Shows a Sample of the Data

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat: search engines read the figures of each tab, and this must not harm the business. The agent of STA-1068, within its task: the size of the sample |
| Ticket | [STA-1068](https://linear.app/state-machine/issue/STA-1068), accessed 2026-12-25 |

## Context

A function writes a hidden summary into the HTML of each company page
([ADR 0069](0069-a-function-answers-the-company-pages.md)). On 2026-12-25, the six tabs of Apple
sent the same 93 words. So a search engine had no way to tell the Financials tab from the Segments
tab.

The data is the product of the company. The owner said: "we don't want someone else using all we
worked for", and "it should be very good for SEO but in no way harm our website and business model".

The choice binds the HTML of every page that shows figures of a company. This includes pages that
later tickets add. A **sample** is a small part of the figures that a visitor sees in the app.

## Assumptions

- A search engine needs a few years of the main lines to match a page to a search. False if tabs
  with a sample get no visits from searches such as "Apple income statement", and longer tables of
  other sites do.
- A copier wants all years, all lines, and exact values. False if someone builds a product on the
  rounded values of five years.

## Decision

1. **The HTML of a tab shows a sample of its figures.** It holds five fiscal years at most, and only
   the main lines of the tab.
2. **Each value is rounded**, as the app prints it, such as `$478.8B`.
3. **The HTML holds no quarter, no full statement, and no filed facts behind a value.** The app
   shows them.
4. **Every reader gets the same HTML**, and each figure in it is also in the app.

## Options Considered

| Option | Each tab has its own text | What a copier gets from the HTML |
| ------ | ------------------------- | -------------------------------- |
| **Five years of the main lines, rounded (chosen)** | Yes | Five years at most of 13 lines, of up to 15 rows of revenue by segment, region, and product, and of up to 10 rows of operating income by segment and region. For segments, the older years, the exact values, and the business lines are missing |
| Every line and every year | Yes | The data set, already in tables |
| Key figures of one year, as before | No | Four figures |

- The full tables give the most to a copier.
- The key figures alone leave six pages with the same text.

## Consequences

- Each tab with figures has its own text. Overview, Filings, and a tab without figures show the key
  figures and the newest filings.
- The sample does not protect the data on its own. The files under `/data/` hold every figure, and a
  script can download them ([ADR 0072](0072-every-crawler-can-read-arkadic-com.md)). STA-1073
  compares the ways to limit that.
- Google runs the app when it renders a page, so it can read more than the sample.

## Open Questions

- Do full tables bring more visits than the sample? The first assumption says no, without a proof.
- Do the tabs bring visits from searches? Search Console shows it some weeks after the release.
- How are the files under `/data/` protected? STA-1073 answers it, and the owner decides.

## Sources

- The 93 words: `curl https://arkadic.com/companies/AAPL` and the same for the five other tabs, on
  2026-12-25, with the tags removed.
- Google and JavaScript: "a headless Chromium renders the page and executes the JavaScript"
  ([JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics),
  accessed 2026-12-25).
- The words of the owner: the chat with the agent on 2026-12-25.
