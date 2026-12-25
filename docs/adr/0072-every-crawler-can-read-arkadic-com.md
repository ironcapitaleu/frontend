# ADR 0072: Every Crawler Can Read arkadic.com, and Only arkadic.com Belongs in Search

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat: AI crawlers can read the site. The agent of STA-1034, within its task: `noindex` on the other hosts, and no file for AI readers only |
| Ticket | [STA-1034](https://linear.app/state-machine/issue/STA-1034), accessed 2026-12-25 |

## Context

The company wants search engines and AI tools to find arkadic.com and to name it as a source. A
site can refuse a crawler in `robots.txt`. The same company data is also the base of a paid API, so
free reading by AI crawlers is a business choice, not only a technical one.

The development site arkadic.dev and every deployment on `pages.dev` serve the same pages as
arkadic.com. A search engine can list these copies in place of the real site.

The choice binds every public page, `public/robots.txt`, and `public/_headers`.

In this document, a **crawler** is a program that reads pages for a search engine or an AI tool.

## Assumptions

- A reader from a search engine or an AI tool is worth more than the text that a crawler takes.
  False if the paid API loses customers to a tool that copies the pages.
- `robots.txt` reaches the crawler as the repository holds it. False if a setting of the Cloudflare
  zone changes or blocks it. The repository cannot show such a setting.
- No large AI crawler needs `llms.txt`. False if the documentation of one asks for the file.

## Decision

1. **`robots.txt` allows every crawler on every page.** This includes the crawlers that collect text
   to train AI models.
2. **Every crawler gets the HTML that a visitor gets.** No page looks at who asks.
3. **Only arkadic.com belongs in a search engine.** arkadic.dev and `pages.dev` send the header
   `X-Robots-Tag: noindex`. Their `robots.txt` blocks no page, because a crawler sees the header
   only if it can read the page.
4. **The site has no `llms.txt`.** The HTML and the two sitemaps serve every reader.

## Options Considered

| Option | Search engines list the site | AI tools can cite the site | AI models can train on the pages |
| ------ | ---------------------------- | -------------------------- | -------------------------------- |
| **Allow every crawler (chosen)** | Yes | Yes | Yes |
| Block only the crawlers for training, such as `GPTBot` | Yes | Yes | Not by crawlers that obey the file |
| Block every AI crawler | Yes | Less | Not by crawlers that obey the file |

- The owner allowed AI crawlers and made no exception for training. The second option stays
  possible, because OpenAI uses one name for search and another for training.
- A block of the other hosts in `robots.txt` hides the header from the crawler. A search engine can
  then still list an address that it found through a link.
- An `llms.txt` is one more copy of the content that can go out of date. Google Search ignores the
  file.

## Consequences

- An AI tool can answer a question about a company with our figures, and the reader never opens the
  site.
- A change of `robots.txt` stops later visits only. It does not remove text that a crawler already
  took.
- On 2026-12-25, arkadic.com answered 200 to a request with the name of `GPTBot`, `OAI-SearchBot`,
  `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`, and `Googlebot`. The requests came from our own
  machine, so they do not prove that Cloudflare lets the real crawlers in.
- The `/v1` API is not part of this decision.

## Open Questions

- Does the strategy for the paid API ask for a limit on the crawlers for training? The owner
  decides.
- Does the Cloudflare zone block an AI crawler? Only the owner can see the setting.

## Sources

- The answer of the owner on 2026-12-25 in the chat: "I also will allow 2) ai crawlers and robo.txt and
  all that".
- `public/robots.txt` and `public/_headers` at commit `dbdefbb`.
- The names of the crawlers of OpenAI: `OAI-SearchBot` for search and `GPTBot` for training
  ([Overview of OpenAI Crawlers](https://developers.openai.com/api/docs/bots), accessed 2026-12-25,
  as an excerpt in a web search, because the network of the agent blocks the page).
- `llms.txt`: "Google Search itself doesn't use them"
  ([AI features and your website](https://developers.google.com/search/docs/appearance/ai-features),
  accessed 2026-12-25).
- How the pages get their text: [ADR 0067](0067-one-redirect-rule-per-route.md), Amendment 2, and
  [ADR 0069](0069-a-function-answers-the-company-pages.md).
