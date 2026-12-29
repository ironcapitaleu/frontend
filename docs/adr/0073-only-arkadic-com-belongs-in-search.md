# ADR 0073: Only arkadic.com Belongs in a Search Engine

| Field | Value |
| ----- | ----- |
| Date | 2026-12-24 |
| Decided by | The agent of STA-1034, within its task |
| Ticket | [STA-1034](https://linear.app/state-machine/issue/STA-1034), accessed 2026-12-25 |

## Context

The development site arkadic.dev and every deployment on `pages.dev` serve the same pages as
arkadic.com. A search engine can list these copies in place of the real site. The choice binds
`public/_headers`, `public/robots.txt`, and each function that answers a page.

## Assumptions

- arkadic.com stays the only public host of the site. False if a second domain, such as arkadic.eu,
  serves the pages.

## Decision

1. **arkadic.dev and `pages.dev` send the header `X-Robots-Tag: noindex`.** arkadic.com does not
   send it.
2. **`robots.txt` blocks no page on these hosts.** A crawler sees the header only if it can read the
   page.

## Amendment 1: `robots.txt` Blocks No Search Engine

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, through [ADR 0072](0072-every-crawler-can-read-arkadic-com.md), Amendment 2 |
| Ticket | [STA-1073](https://linear.app/state-machine/issue/STA-1073), accessed 2026-12-25 |

**Reason.** `robots.txt` refuses six names for AI training, and every host serves the same file.

**Decision.** `robots.txt` blocks no search engine on these hosts. This replaces point 2 of the
decision.

**Consequences.** If a crawler for AI training obeys the file, it does not see the header
`noindex`. Search engines still see it. ByteDance publishes no purpose for `Bytespider`. If it also
serves a search, that search does not see the header.

## Amendment 2: `robots.txt` Blocks One of the Two Crawlers of Yep

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The agent of PR #851, within its task: keep the block of `AhrefsBot` with its effect on Yep. The owner chose the four names before anyone named this effect ([ADR 0072](0072-every-crawler-can-read-arkadic-com.md), Amendment 3) |
| Ticket | None |

**Reason.** `robots.txt` refuses `AhrefsBot`, and every host serves the same file. `AhrefsBot` is the
primary source of the search engine Yep, and `YepBot` is its second crawler
([YepBot](https://yep.com/yepbot/), accessed 2026-12-25, as an excerpt in a web search).

**Decision.** `robots.txt` blocks no search engine on these hosts, except the crawler `AhrefsBot` of Yep.
`YepBot` stays allowed. This replaces the decision of Amendment 1.

**Consequences.** `AhrefsBot` does not see the header `noindex`. If `YepBot` does not read
the page either, Yep can list an address of arkadic.dev or `pages.dev` that another site links to.

## Amendment 3: `robots.txt` Also Blocks the Crawler of Sofya

| Field | Value |
| ----- | ----- |
| Date | 2026-12-29 |
| Decided by | The agent of PR #935, within its task: keep the block of `SofyaBot` with its effect on these hosts. The owner chose the name before the review named this effect ([ADR 0072](0072-every-crawler-can-read-arkadic-com.md), Amendment 5) |
| Ticket | ([STA-1073](https://linear.app/state-machine/issue/STA-1073), accessed 2026-12-29) |

**Reason.** `robots.txt` refuses `SofyaBot`, and every host serves the same file. Sofya sells search to AI apps.

**Decision.** `robots.txt` blocks no search engine on these hosts, except `AhrefsBot` of Yep and `SofyaBot`.
`YepBot` stays allowed. This replaces the decision of Amendment 2.

**Consequences.** `SofyaBot` does not see the header `noindex`. Sofya can list an address of arkadic.dev
or `pages.dev` that another site links to.

## Options Considered

| Option | A search engine reads the copies | A search engine can list the copies |
| ------ | -------------------------------- | ----------------------------------- |
| **The header `noindex` (chosen)** | Yes | No, if it obeys the header |
| Only the canonical link to arkadic.com, which each public page already has | Yes | Yes. Google calls the link a hint, not a rule |
| A block in `robots.txt` | No | Yes, if another site links to them |
| A login in front of the hosts | No | No. Each reviewer and each check then needs access |

## Consequences

- Cloudflare Pages applies `_headers` to static files only. The function of the company pages copies
  the headers of `/app`. A new function that answers a page must send the header itself.
- The header hides nothing from a person. Anyone with the address can open arkadic.dev.
- The header speaks to search engines. An AI crawler can still read arkadic.dev and cite it.
- On 2026-12-25, `curl -sI` returned `x-robots-tag: noindex` for `/`, `/about`, and
  `/companies/AAPL` on arkadic.dev. The same addresses on arkadic.com returned no such header.

## Sources

- `public/_headers` and `public/robots.txt` at commit `50a12ab`.
- The copy of the headers in the function: `src/lib/head/server/companyPage.ts` at commit `e038e77`.
- The rules and the functions: "Custom headers defined in the _headers file are not applied to
  responses generated by Pages Functions"
  ([Headers](https://developers.cloudflare.com/pages/configuration/headers/), accessed 2026-12-25).
- The canonical link of each public page: [ADR 0064](0064-one-component-writes-the-head.md).
- The canonical link is not enough: "indicating a canonical preference is a hint, not a rule"
  ([Canonicalization](https://developers.google.com/search/docs/crawling-indexing/canonicalization),
  accessed 2026-12-25).
- The header needs a page that the crawler can read: "For the noindex rule to be effective, the page
  or resource must not be blocked by a robots.txt file"
  ([Block Search Indexing with noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing),
  accessed 2026-12-25).
- A blocked address can still appear: "we might still find and index a disallowed URL if it is
  linked from other places on the web"
  ([Introduction to robots.txt](https://developers.google.com/search/docs/crawling-indexing/robots/intro),
  accessed 2026-12-25).
