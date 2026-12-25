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

## Options Considered

| Option | A search engine reads the copies | A search engine can list the copies |
| ------ | -------------------------------- | ----------------------------------- |
| **The header `noindex` (chosen)** | Yes | No, if it obeys the header |
| A block in `robots.txt` | No | Yes, if another site links to them |
| A login in front of the hosts | No | No. Each reviewer and each check then needs access |

## Consequences

- Cloudflare Pages applies `_headers` to static files only. The function of the company pages copies
  the headers of `/app`. A new function that answers a page must send the header itself.
- The header hides nothing from a person. Anyone with the address can open arkadic.dev.
- The header speaks to search engines. An AI crawler can still read arkadic.dev and cite it.
- On 2026-12-25, `curl -sI https://arkadic.dev/` returned `x-robots-tag: noindex`, and the pages of
  arkadic.com returned no such header.

## Sources

- `public/_headers` and `public/robots.txt` at commit `50a12ab`.
- The header needs a page that the crawler can read: "For the noindex rule to be effective, the page
  or resource must not be blocked by a robots.txt file"
  ([Block Search Indexing with noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing),
  accessed 2026-12-25).
- A blocked address can still appear: "we might still find and index a disallowed URL if it is
  linked from other places on the web"
  ([Introduction to robots.txt](https://developers.google.com/search/docs/crawling-indexing/robots/intro),
  accessed 2026-12-25).
