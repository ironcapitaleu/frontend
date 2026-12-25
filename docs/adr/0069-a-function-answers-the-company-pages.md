# ADR 0069: A Function Answers the Company Pages

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat: a function at Cloudflare for readable company pages. The agent of STA-1040, within its task: the shards, the fallback, and the text edit of the HTML |
| Ticket | [STA-1040](https://linear.app/state-machine/issue/STA-1040), accessed 2026-12-25 |

## Context

The app runs in the browser. The host sends the same HTML for every company, with the title
"Arkadic" and an empty body. A reader without JavaScript, such as a link preview, learns nothing
about the company. An unknown company answers 200, because a static file cannot look into the list
of companies (ADR 0067).

The choice binds every address under `/companies/`.

## Assumptions

- Many crawlers and link previews run no JavaScript. False if the crawlers in the log of the host
  load the files of the app.
- Cloudflare Pages hosts the site and runs its functions. False if the site moves to another host.
- The HTML of the app stays small, so a text edit of it costs little time. False if the dashboard
  shows a CPU time near the limit of the host.

## Decision

1. **A Pages Function answers every address under `/companies/`.** It writes the title, the
   description, the canonical link, the robots rule, and the link preview into the HTML of the app.
   Every reader gets the same HTML, because the function never looks at who asks.
2. **The head comes from the function that the app uses**, `companyHead`. So the HTML and the
   loaded page cannot name different things.
3. **An unknown company or tab answers 404**, and the app shows its "not found" page.
4. **If a step fails, the static files answer**, as they do without the function. The rules of
   `public/_redirects` for the company pages stay for this case.
5. **The build splits the list of companies into 61 small files.** The function reads one of them,
   not the list of all companies.

## Amendment 1: The Function Also Writes a Summary

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat: key figures that a crawler can read, and a summary that a visitor with JavaScript never sees. The agent of STA-1041, within its task: the content of the summary |
| Ticket | [STA-1041](https://linear.app/state-machine/issue/STA-1041), accessed 2026-12-25 |

**Reason.** A reader without JavaScript still got an empty body.

**Decision.** The function also reads the file of the company. It renders the name, the key figures,
and the newest filings into the body, with the components of the app. If only this step throws an
error, the page keeps its head.

Every reader gets the same HTML. A script in `index.html` adds the class `js`, which hides the
summary from a visitor with JavaScript. The owner saw the summary before the app loaded and rejected
it, because it looked ugly.

**Consequences.**

- The function does more than a text edit. In Node, it takes about 4 to 6 ms for large
  companies, and more on its first run.
- On a preview, 1,500 random companies and the 100 companies with the largest files answered 200.
  The large ones got eight requests each. No answer was an error of the CPU limit.
- The median time to the first byte of the 1,500 companies was 0.19 s, from another machine and
  another sample than the table below. The two numbers do not prove a slowdown.
- The CPU time on Cloudflare is still not measured. Above its limit, a visitor gets Error 1102 in
  place of the page.

## Options Considered

Measured on 2026-12-25 on preview deployments of two prototypes, with 25 requests for each of three
companies. The build time and the files come from the gold release of that day, with 15,312
companies. The prototype of the function had 64 lookup files.

| Option | Median time to the first byte | Extra build time | Files of the deployment | Companies |
| ------ | ----------------------------- | ---------------- | ----------------------- | --------- |
| **Function (chosen)** | 71 to 80 ms | 0.04 s | 15,425 | All, with all six tabs |
| HTML files at build time | 56 to 61 ms | 7.8 s | 20,544 | Active with a ticker, Overview only |
| No change | 92 ms | None | 15,361 | None |

- The function covers every company and every tab.
- The HTML files are faster, but they are more files than the check of the build accepts.
- A framework that renders on the server needs a rewrite of the app. It was not measured.
- A service that renders pages for crawlers adds a vendor, and can send a crawler other content
  than a visitor gets. It was not measured.

## Consequences

- Code runs for each request of a company page. An error that the function catches costs
  the head, not the page.
- The function cannot catch a limit of the host. Above the daily requests, the setting "Fail open"
  serves the static files in place of an error page.
- Above the CPU limit, the visitor gets an error page, whatever the setting is.
- The function shares the daily requests with the feedback function (ADR 0040). A crawl of every
  tab of every company sends 91,872 requests.
- Until the app has the list of companies, the first page keeps the head that the function wrote.
- The dev server does not run the function, so `npm run dev` shows the page without the head in its
  HTML.
- An address in lower case, such as `/companies/aapl`, answers 200. Its canonical link names the
  address in upper case.
- The body of the HTML is still empty. STA-1041 adds the name, the figures, and the filings.

## Open Questions

- The CPU time of the function on Cloudflare is not measured. The dashboard shows it after the
  first deployment.
- Is the project set to "Fail open"? Only the owner can see the setting in the dashboard.
- STA-795 can change the address of a company page. The function can then send the redirects.

## Sources

- The measurements: the Linear document "SPIKE Findings: Readable Company Pages (STA-1037)"
  ([link](https://linear.app/state-machine/document/spike-findings-readable-company-pages-sta-1037-5a2b4b13907a),
  accessed 2026-12-25).
- Crawlers and JavaScript: Google says that "not all bots can run JavaScript"
  ([JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics),
  accessed 2026-12-25).
- "Fail open": "static assets will continue to be served, even if Pages Functions would ordinarily
  have run first"
  ([Routing](https://developers.cloudflare.com/pages/functions/routing/), accessed 2026-12-25).
- The CPU time: "When a Worker exceeds its CPU time limit, Cloudflare returns Error 1102 to the
  client"
  ([Limits](https://developers.cloudflare.com/workers/platform/limits/), accessed 2026-12-25).
  The same page describes "Fail open" under the daily requests only.
- The answers of a site without a function: [ADR 0067](0067-one-redirect-rule-per-route.md).
