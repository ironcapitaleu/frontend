# ADR 0072: Every Crawler Can Read arkadic.com

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat: AI crawlers can read the site. The agent of STA-1034, within its task: no file for AI crawlers only |
| Ticket | [STA-1034](https://linear.app/state-machine/issue/STA-1034), accessed 2026-12-25 |

## Context

The company wants search engines and AI tools to find arkadic.com and to name it as a source. A
site can refuse a crawler in `robots.txt`. The company data is the product. So free reading by AI
crawlers is a business choice, not only a technical one.

Commit `50a12ab` added a `robots.txt` that allows every crawler on 2026-12-24, before the owner
decided. The owner confirmed it on 2026-12-25, before the file reached arkadic.com.

The choice binds `public/robots.txt`, every public page, and the data files under `/data/`.

In this document, a **crawler** is a program that reads pages for a search engine or an AI tool.

## Assumptions

- A visitor from a search engine or an AI tool is worth more than the text that a crawler takes.
  False if a tool that copies the pages takes more visitors than it sends.
- No setting of the Cloudflare zone stops an AI crawler. False if the firewall refuses one, or if
  `https://arkadic.com/robots.txt` differs from the file in the repository.
- No large AI crawler needs `llms.txt`. False if the documentation of one asks for the file.

## Decision

1. **`robots.txt` allows every crawler on every address.** This includes the crawlers that collect
   text to train AI models.
2. **Every crawler gets the HTML that a visitor gets.** No page looks at who asks.
3. **The site has no `llms.txt`.** The HTML and the two sitemaps serve every crawler.

## Amendment 1: A Browser Does Not Let Other Websites Read the Site

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat: "we don't want someone else using all we worked for". The agent of STA-1074, within its task: the rule for every path, and the exception for the font |
| Ticket | [STA-1074](https://linear.app/state-machine/issue/STA-1074), accessed 2026-12-25 |

**Reason.** Cloudflare Pages adds `Access-Control-Allow-Origin: *` to every file. With it, any
website can read the data files and the company pages in the browser of its visitors, and show our
live data. On 2026-12-25, `curl -sD- https://arkadic.com/data/screener.json` returned this header.

**Decision.** `public/_headers` removes the header from every path except the font of the
system emails. The app loads its files from its own origin and does not need it. An email loads the
font from another origin, and a browser refuses a font without the header.

**Consequences.**

- `robots.txt` and the HTML for crawlers stay as they are. A crawler does not read this header.
- A script on a server can still download every file. STA-1073 compares the ways to limit that.
- Another website can still show a whole page in an `<iframe>`. This header does not control that.
- A tool on another origin that has to read the files in a browser needs its own rule.

## Amendment 2: Six Names for AI Training Stay Out

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat: "let's do it and block the AI training crawlers". For the names of Meta, Apple, and ByteDance: "I think we should". The agent recommended the names |
| Ticket | [STA-1073](https://linear.app/state-machine/issue/STA-1073), accessed 2026-12-25 |

**Reason.** The owner does not want others to use the work of the company. A crawler for training
sends no visitor. OpenAI, Anthropic, Meta, and Apple use another name for search, so a site can refuse
one and allow the other.

**Decision.** `robots.txt` refuses six names and allows every other crawler. This replaces point 1 of
the decision.

| Name | Why it stays out | What stays allowed |
| ------- | ---------------- | ------------------ |
| `GPTBot` | OpenAI trains with the pages it collects | `OAI-SearchBot`, for the search of ChatGPT |
| `ClaudeBot` | Anthropic trains with the pages it collects | `Claude-SearchBot` and `Claude-User`, for the answers of Claude |
| `CCBot` | Common Crawl publishes the pages it collects as a free data set, and AI projects train with it | |
| `meta-externalagent` | Meta trains with the pages it collects, and also uses them to improve its products | `Meta-WebIndexer`, for the search of Meta AI |
| `Applebot-Extended` | It fetches no page. It tells Apple not to train with the pages of `Applebot` | `Applebot`, for search on Apple devices |
| `Bytespider` | ByteDance publishes no purpose. Cloudflare lists it as a crawler for training | |

`Google-Extended` stays allowed. It controls training, and also "grounding (providing content from
the Google Search index to the model at prompt time)". If the file refuses `Google-Extended`, Gemini finds
fewer facts on the site.

**Rule for a name that serves training and a product.** If an AI search needs the name, it stays
allowed, as Gemini needs `Google-Extended`. If no AI search needs the name, it stays out. Meta AI
searches with `Meta-WebIndexer`, so `meta-externalagent` stays out.

**Consequences.**

- The block covers six names only. A crawler for training with another name stays allowed.
- `Amazonbot` is on the list of Cloudflare too. It stays allowed. The owner was not asked about it,
  and the agent did not check whether a search needs it. The owner decides.
- The products of Meta can show less of the site, because `meta-externalagent` also serves them.
- Reports disagree on whether `Bytespider` obeys the file.
- Google can still train its models with the pages, because `Google-Extended` stays allowed.
- This answers the open question on the crawlers for training. The question on the files under
  `/data/` stays open.
- The block is a request. A crawler that ignores the file still reads the site.
- The block covers later visits only. A model keeps the text that it learned before.
- A later AI model can know less about Arkadic from its training. AI tools whose
  search uses an allowed name still find the site.
- The setting "Bot Preference Sync" of Cloudflare can add rules to the file, and its rules refuse
  `Google-Extended`. Keep it off.

**Sources**, all accessed 2026-12-25:

- OpenAI: "Each setting is independent of the others"
  ([Overview of OpenAI Crawlers](https://developers.openai.com/api/docs/bots), as an excerpt in a web
  search, because the network of the agent blocks the page).
- Anthropic: the names and the purpose of its three crawlers
  ([Anthropic Help Center](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler)).
- Common Crawl: the name `CCBot` and its rule for `robots.txt`
  ([CCBot](https://commoncrawl.org/ccbot), as an excerpt in a web search, for the same reason).
- Google: the quote on grounding
  ([Google-Extended](https://developers.google.com/crawling/docs/google-extended)).
- Meta: the crawler serves "training foundation AI models or improving products by indexing content
  directly". `Meta-WebIndexer` serves the results of Meta AI ([Meta Web Crawlers](https://developers.facebook.com/docs/sharing/webmasters/web-crawlers),
  as an excerpt in a web search, for the same reason).
- Apple: a site opts out of training through `Applebot-Extended`, and `Applebot` serves search
  ([About Applebot](https://support.apple.com/en-us/119829), as an excerpt in a web search, for the
  same reason).
- `Bytespider`: Fortune reported in 2024 that it ignores `robots.txt`. ppc.land writes
  that others report the opposite, and names nobody in the excerpt ([ppc.land](https://ppc.land/bytespider/), as an excerpt in a web search).
- Cloudflare: its list of names for training, and the rules that the setting adds
  ([robots.txt setting](https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/)).

## Amendment 3: Four Names for SEO Data Stay Out

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat: "yes, block all four of them". The agent recommended the names |
| Ticket | None |

**Reason.** On 2026-12-25 the owner saw a jump of the visitors of arkadic.com in Cloudflare. Of ten
lines in a sample of the log, nine came from addresses on the list of Ahrefs. Ahrefs sells data about
websites, and so do Semrush, Majestic, and Moz. A competitor can read in the data of these four
companies which pages of the site exist and who links to them. Each company page that their crawlers
open also sends a request to the function of the company pages. Google and Bing collect pages with
their own crawlers, so the block does not affect them.

The agent recommended the block without naming one cost: `AhrefsBot` also fills the index of Yep, a search
engine of Ahrefs. The review of the PR found this after the owner decided, and the agent then told the owner.
The agent kept the block, because it is easy to reverse: remove the line from `robots.txt` and from its test.

**Decision.** `robots.txt` also refuses four names. Every other crawler stays allowed, except the six
names of Amendment 2.

| Name | Company |
| ---- | ------- |
| `AhrefsBot` | Ahrefs |
| `SemrushBot` | Semrush |
| `MJ12bot` | Majestic |
| `DotBot` | Moz |

**Consequences.**

- The tools of these companies show less about arkadic.com, also to the owner. Google Search Console and
  Bing Webmaster Tools show the searches of the site without them.
- Yep can lose pages of arkadic.com, and then it sends fewer visitors. Its second crawler, `YepBot`,
  stays allowed. The agent found no figure for the share of Yep in all searches ([ADR 0073](0073-only-arkadic-com-belongs-in-search.md),
  Amendment 2, covers the other hosts).
- The four companies still learn about the site from the links on other websites.
- Ahrefs, Semrush, and Moz use more names for single tools, such as `AhrefsSiteAudit`,
  `SiteAuditBot`, and `rogerbot`. These stay allowed.
- The sample of the log shows addresses, not names of crawlers. If the visits came from another crawler
  of Ahrefs, they go on.
- The block is a request. It does not stop a program that copies the data. STA-1073 covers that.

**Sources**, all accessed 2026-12-25, as excerpts in a web search:

- Ahrefs: its crawlers follow `robots.txt` ([Ahrefs Bots](https://ahrefs.com/robot/site-audit)), and the
  [list of its addresses](https://help.ahrefs.com/getting-started-with-ahrefs/ahrefs-explained/what-is-the-list-of-your-ip-ranges).
- Yep: `AhrefsBot` is the primary source of its data, and `YepBot` is its second crawler ([YepBot](https://yep.com/yepbot/)).
- Semrush: the names of its crawlers, and the rule for `SemrushBot`
  ([SemrushBot](https://semrush.com/bot.html)).
- Majestic: `MJ12bot` follows `robots.txt` ([About MJ12Bot](https://mj12bot.com/)).
- Moz: the name `DotBot` ([Cloudflare Radar](https://radar.cloudflare.com/bots/directory/dotbot)).

## Amendment 4: No Other Website Can Show a Page in a Frame

| Field | Value |
| ----- | ----- |
| Date | 2026-12-27 |
| Decided by | The agent of STA-1166 |
| Ticket | ([STA-1166](https://linear.app/state-machine/issue/STA-1166), accessed 2026-12-27) |

**Reason.** On the page `/oauth/consent`, a user allows an app to access the account. A website that
shows this page in an `<iframe>` can lay its own content over "Allow", and the user clicks it without
seeing the question. The browser checks the header of the document that it loaded. The app moves
between its pages without a new document, so a rule for `/oauth/consent` alone leaves a gap.

**Decision.** `public/_headers` sends `Content-Security-Policy: frame-ancestors 'none'` on every path.
This replaces the consequence of Amendment 1 that another website can show a whole page in an `<iframe>`.

**Consequences.**

- No website, including one of the company, can embed a page of the site. A widget for other websites
  needs its own rule.
- The header controls only frames in a browser. It does not change the text of a page.

## Amendment 5: ElevenLabs and Sofya Stay Out

| Field | Value |
| ----- | ----- |
| Date | 2026-12-29 |
| Decided by | The owner, in the chat. The question was "Should I add ElevenLabs and Sofya to `robots.txt` and open the pull request against `dev`?", and the answer was "yes". The agent recommended the names |
| Ticket | ([STA-1073](https://linear.app/state-machine/issue/STA-1073), accessed 2026-12-29) |

**Reason.** On 2026-12-29 Cloudflare listed the names of the crawlers that read arkadic.com. The
agent found no sign that two of them bring a visitor, and did not measure it. The pages that
`ElevenlabsCrawler` collects can train the models of ElevenLabs, so the rule of Amendment 2 applies. Sofya
sells search and the content of web pages to AI apps through an API. The block of `SofyaBot` is an exception
to the rule that a name for AI search stays allowed. Exa says that its users can find and cite a page. The
agent found no such statement of Sofya.

**Decision.** `robots.txt` also refuses two names. Every other crawler stays allowed, except the names of
Amendments 2 and 3.

| Name | Why it stays out | What stays allowed |
| ---- | ---------------- | ------------------ |
| `ElevenlabsCrawler` | The pages can train the models of ElevenLabs | `ElevenlabsBot`, which reads pages for the agents of ElevenLabs |
| `SofyaBot` | Sofya sells the content of the pages, and the agent found no benefit for the site | |

`ExaSearchBot` stays allowed. Exa runs a search for AI apps, and its users can find and cite a page of the site.

**Consequences.**

- An AI app that searches with Sofya finds less of the site.
- The agent found no statement on whether `SofyaBot` obeys the file. The owner also refuses both names with a
  firewall rule in Cloudflare. That rule covers arkadic.com only, and it is not in this repository.
- For these two names, the firewall rule replaces point 2 of the decision. The assumption that no setting of
  the zone stops an AI crawler no longer holds, and the open question on firewall rules has its answer.
- To allow one of the names again, change `robots.txt`, its test, and the firewall rule.
- On arkadic.dev, `SofyaBot` does not see the header `noindex` ([ADR 0073](0073-only-arkadic-com-belongs-in-search.md), Amendment 3).
- A crawler can send another name. Neither the file nor the rule stops it.

**Sources**, all accessed 2026-12-29, as excerpts in a web search:

- ElevenLabs: the purpose of both crawlers, and the rule for `robots.txt`
  ([ElevenLabs bots](https://elevenlabs.io/docs/bots.md)).
- Exa: the purpose of `ExaSearchBot`, and its rule for `robots.txt` ([ExaSearchBot](https://crawler.exa.ai/)).
- Sofya: a directory of crawlers describes its business
  ([SofyaBot](https://docs.centinelanalytica.com/crawlers/sofyabot)). The agent did not read a page of Sofya.

## Options Considered

| Option | Search engines list the site | AI tools can cite the site | AI models can train on the pages |
| ------ | ---------------------------- | -------------------------- | -------------------------------- |
| **Allow every crawler (chosen)** | Yes | Yes | Yes |
| Block only the crawlers for training, such as `GPTBot` | Yes | Yes | Not by crawlers that obey the file |
| Block every AI crawler | Yes | Less | Not by crawlers that obey the file |

- The owner allowed AI crawlers and made no exception for training. The second option stays
  possible, because OpenAI uses one name for search and another for training.
- An `llms.txt` is one more copy of the content that can go out of date. Google Search ignores the
  file.

## Consequences

- An AI tool can answer a question about a company with the figures of the site, and the person never opens the
  site.
- The rule also covers the files under `/data/`. A crawler can download the figures of every company
  as JSON, without a page. The owner knew this before the decision. A block in `robots.txt` does not
  protect the files, because anyone can download them without a login.
- Each crawler adds requests to the function of the company pages. One crawl of every tab of every
  company sends 91,872 requests ([ADR 0069](0069-a-function-answers-the-company-pages.md)). Above
  the daily requests of Cloudflare, the pages lose their text or answer with an error.
- arkadic.dev and `pages.dev` serve the same `robots.txt`. A block in it also hides the header
  `noindex` on these hosts from that crawler
  ([ADR 0073](0073-only-arkadic-com-belongs-in-search.md)).
- A change of `robots.txt` stops later visits only. It does not remove text that a crawler already
  took.
- On 2026-12-25, `curl https://arkadic.com/robots.txt` returned the text of `public/robots.txt`.
- On the same day, `curl -A "Mozilla/5.0 (compatible; <name>)" https://arkadic.com/about` answered
  200 for `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`, and `Googlebot`.
  The requests came from the machine of the agent. So they do not prove that the firewall lets the real
  crawlers in.
- The API of the company is not part of this decision.

## Open Questions

- Do the crawlers for training, or the files under `/data/`, need a limit? The owner decides.
- Does a firewall rule of the Cloudflare zone block an AI crawler? Only the owner can see the rules.

## Sources

- The files under `/data/`: the agent told the owner in the chat on 2026-12-25 at 01:01 UTC that "your
  data is already public", and named the company files and `screener.json`.
- The answer of the owner in the chat on 2026-12-25 at 01:02 UTC. Question: "Do we allow AI crawlers?" Answer:
  "I also will allow 2) ai crawlers and robo.txt and all that".
- `public/robots.txt` at commit `50a12ab`. It reached `main` with release `258d364` on 2026-12-25 at
  02:34 UTC.
- The names of the crawlers of OpenAI: `OAI-SearchBot` for search and `GPTBot` for training
  ([Overview of OpenAI Crawlers](https://developers.openai.com/api/docs/bots), accessed 2026-12-25,
  as an excerpt in a web search, because the network of the agent blocks the page).
- `llms.txt`: "Google Search itself doesn't use them"
  ([AI features and your website](https://developers.google.com/search/docs/appearance/ai-features),
  accessed 2026-12-25).
- How the pages get their text: [ADR 0067](0067-one-redirect-rule-per-route.md), Amendment 2, and
  [ADR 0069](0069-a-function-answers-the-company-pages.md).
