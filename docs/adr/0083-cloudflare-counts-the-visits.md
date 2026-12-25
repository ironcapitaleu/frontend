# ADR 0083: Cloudflare Web Analytics Counts the Visits

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat |
| Ticket | None |

## Context

arkadic.com loads the script of Cloudflare Web Analytics from `static.cloudflareinsights.com`. A
setting in the Cloudflare dashboard adds the script, and no file of this repository names it. Until
2026-12-25 the Privacy Policy did not name it either.

The choice binds the Privacy Policy page, which has to say what the script records.

## Assumptions

- For each page view, the script records:
  - the page and the landing page, without the query string, and the referrer
  - the country, the browser, the operating system, and the type of device
  - the load times, the Core Web Vitals, and the elements of the page that caused a bad value
  - the memory that the page used
- The script stores nothing in the browser and reads no cookies. Cloudflare discards the IP address
  and does not store it. If one of these stops being true, the legal basis is open again.
- The dashboard shows the last six months.

## Decision

1. **Arkadic keeps Cloudflare Web Analytics.** It shows which pages people use and how fast they
   load. It also counts visits that do not come from Google Search.
2. **The Privacy Policy names it.** The policy says what a page view records, why, on which legal
   basis, and for how long Arkadic sees it. The legal basis is the legitimate interest in improving the
   website.

## Options Considered

| Option | What it shows | Script in the browser of the visitor |
| ------ | ------------- | ------------------------------------ |
| **Keep the analytics and name them (chosen)** | Visits from all sources, and load times. It misses browsers that block the script, and possibly visitors from Europe | Yes |
| Turn the analytics off, and use Google Search Console only | The searches in Google that lead to the site ([ADR 0072](0072-every-crawler-can-read-arkadic-com.md), Amendment 3) | No |

Cloudflare also has a setting that leaves out visitors from the European Economic Area, the United
Kingdom, and Switzerland. The owner did not compare it. See "Open Questions".

## Consequences

- A change of the setting in the dashboard needs a change of the Privacy Policy. No test finds a
  difference between the two.
- The policy repeats statements of Cloudflare that Arkadic cannot check.
- The decision covers no other analytics tool. A tool that stores data on the device needs its own
  decision about consent.

## Open Questions

- Does the setting of arkadic.com leave out visitors from Europe? The owner reads it in the dashboard.
  Cloudflare turns the analytics on for free customers with these visitors left out. If arkadic.com
  leaves them out, the statistics miss these visitors, and the policy names data that the script does
  not record for them.
- Does the text hold for a lawyer, also for the transfer of the data abroad? No lawyer has read it.
- Do accounts put a secret into an address? Cloudflare states that it does not log query strings.
  Check this before `/auth/confirm` opens in production.

## Sources

- [RUM beacon for Web Analytics](https://developers.cloudflare.com/speed/observatory/rum-beacon/),
  accessed 2026-12-25:
  - The table of fields: referrer, landing page, load times, Core Web Vitals, and memory.
  - "The RUM beacon script does not store any data in the browser or access any storage data, such as
    cookies, localStorage, sessionStorage, IP address, or IndexedDB."
  - Cloudflare "discards the IP address at the nearest Cloudflare data center and does not store it in
    core databases or logs".
  - The data "may be processed in a different country or region from where it originated".
  - "Free customers have RUM enabled automatically, with EEA/GB/CH traffic excluded".
- [Dimensions](https://developers.cloudflare.com/web-analytics/data-metrics/dimensions/), accessed
  2026-12-25: host, path, referrer, country, browser, operating system, and type of device.
- [Core Web Vitals](https://developers.cloudflare.com/web-analytics/data-metrics/core-web-vitals/),
  accessed 2026-12-25: Largest Contentful Paint, Interaction to Next Paint, Cumulative Layout Shift,
  and the elements behind them.
- [FAQ](https://developers.cloudflare.com/web-analytics/faq/), accessed 2026-12-25: "Cloudflare Web
  Analytics do not log query strings to avoid collecting potentially sensitive data" and "you can
  access data for the previous six months". It also says that ad blockers block the script.
- A browser run against arkadic.com on 2026-12-25: each page requests
  `static.cloudflareinsights.com`.
