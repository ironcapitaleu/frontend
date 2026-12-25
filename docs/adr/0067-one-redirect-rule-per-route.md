# ADR 0067: Each Route Has a Rule in `_redirects`, and Any Other Address Answers 404

| Field | Value |
| ----- | ----- |
| Date | 2026-12-24 |
| Decided by | The agent of STA-1036 |
| Ticket | [STA-1036](https://linear.app/state-machine/issue/STA-1036), accessed 2026-12-24 |

## Context

The app runs in the browser, so the host knows no route of it. While a site has no `404.html` at
the top level, Cloudflare Pages answers every unknown address with `index.html` and the status 200.
A search engine can then index an address that has no page. The choice binds every route of
`src/App.tsx`.

## Assumptions

- The number of rules stays far below the limits that the Redirects page of Pages names. On
  2026-12-24 the app has 13 routes other than the home page, two of them with a placeholder. A
  route takes two rules.
- Pages accepts rules with a placeholder, such as `/companies/:symbol`.

## Decision

1. **`public/_redirects` holds one rule with the status 200 for each route.** The rule serves the
   HTML of the app and keeps the address.
2. **The build copies `index.html` to `404.html`.** Any other address gets this copy with the status
   404, and the app shows its "not found" page.
3. **An address with a slash at the end leads to the route without it**, with the status 301. Each
   route has its own rule for that. One rule for all addresses can send a visitor to another host,
   because an address can start with two slashes.

## Amendment 1: A Function Answers the Company Pages

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat |
| Ticket | [STA-1040](https://linear.app/state-machine/issue/STA-1040), accessed 2026-12-25 |

**Reason.** The owner chose a function for readable company pages
([ADR 0069](0069-a-function-answers-the-company-pages.md)). The function reads the list of
companies, so it can tell an unknown company from a known one.

**Decision.** The function answers `/companies/:symbol` and `/companies/:symbol/:tab`. An unknown
company or tab answers 404. The rules of these two routes stay. The rules with a slash at the end
still lead to the route without it. The rules with the status 200 serve the page if the function
fails. All other routes stay as decided above.

**Consequences.** If the function fails, an unknown company answers 200 again.

## Amendment 2: The Build Writes a File for Each Public Page

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat: readable text on the home page and the other public pages. The agent of STA-1044, within its task: files from the build |
| Ticket | [STA-1044](https://linear.app/state-machine/issue/STA-1044), accessed 2026-12-25 |

**Reason.** A reader without JavaScript got the title "Arkadic" and an empty body on every public
page.

**Decision.** The build writes one HTML file for each page of the sitemap, with its head and the
text of its component before any data loads. A public page has no rule with the status 200, because
a rule wins over a file (see Sources). Every other route, and the function of the company pages, use
`app.html`, a copy of the HTML without the text of a page. `index.html` holds the text of the home
page, so no other route can use it.

**Options.** A function can write the same text, as on the company pages. But the text changes only
with a build, and a file needs no code for each request.

**Consequences.**

- Every reader gets the same HTML. The class `js` hides the text from a visitor with JavaScript.
- Without JavaScript, every control of a page is off, so the contact form cannot send a message as
  part of the address.
- The screener and the comparison hold their texts, but no company, because their data loads in the
  browser. The comparison shows its loader.
- A component of a public page must render without a browser. If it does not, the build fails.
- The last step of the build fails if `dist/app.html` or the file of a public page is missing, as for
  `dist/404.html`.
- `/app` answers 200, as `/404` does. The app shows its "not found" page there, with `noindex`.

## Options Considered

Run with `wrangler pages dev` on 2026-12-24, on the build of commit `ac00ac8` plus the files of the
option. The function ran on the company pages only, in the prototype of STA-1037.

| Option | Unknown address | Unknown company | Runs code for each page |
| ------ | --------------- | --------------- | ----------------------- |
| **A rule per route and `404.html` (chosen)** | 404 | 200 | No |
| A Pages Function on every page | 404 | 404, with a look into the data | Yes |
| No `404.html` | 200 | 200 | No |

- The chosen option keeps every page a static file, so no error of a function can stop a page.
- Only code that reads the company list can tell an unknown company from a known one.

## Consequences

- A route without a rule answers 404, although the app shows its page. A test compares the rules
  with the route table.
- The rules are case-sensitive, and the router is not. `/About` shows the page with the status 404.
- `/404` answers 200, because Pages serves the file `404.html` there. The page carries `noindex`.
- The last step of the build fails if `dist/404.html` is missing.
- A missing file under `/data/` or `/assets/` answers 404 instead of the HTML of the app.

## Open Questions

- STA-1037 decides whether a function answers the company pages. It can then answer 404 for an
  unknown company.

## Sources

- The route table: `src/App.tsx` at commit `ac00ac8`.
- The answers of Pages without `404.html`:
  ([Serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/), accessed 2026-12-24).
- A rule and a file for one address: "Redirects are always followed, regardless of whether or not an
  asset matches the incoming request"
  ([Redirects](https://developers.cloudflare.com/pages/configuration/redirects/), accessed 2026-12-25).
- The rules and placeholders:
  ([Redirects](https://developers.cloudflare.com/pages/configuration/redirects/), accessed 2026-12-24).
