# ADR 0074: A Scheduled Job Tells IndexNow Which Pages Changed

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | `@DeCa09` chose the notice in the chat. The agent of STA-1047 chose the job and the public key |
| Ticket | [STA-1047](https://linear.app/state-machine/issue/STA-1047), accessed 2026-12-25 |

## Context

IndexNow is a protocol that tells a search engine which addresses changed. Bing takes part, and
Google does not. A notice needs three things: a trigger after the site changed, the list of the
changed pages, and a key that proves who sends it.

arkadic.com changes only at a build of `main`. This repository is public, so everyone can read a key
that it holds.

## Assumptions

- `lastmod` in the sitemap moves with each new report of a company.
- GitHub keeps a cache that a job reads every three hours.

## Decision

1. **A GitHub workflow compares the live sitemaps with those of the last comparison, every three
   hours.**
   It names only new addresses and addresses with another `lastmod`.
2. **The cache of GitHub holds the sitemaps of the last comparison.** A failed run does not change them,
   so the next run names the same pages again.
3. **The key is in the repository.** It proves only that a notice names pages of arkadic.com.

## Options Considered

| Option | Runs after the site changed | Knows the changed pages | Needs a step of the owner |
| ------ | --------------------------- | ----------------------- | ------------------------- |
| **A scheduled workflow (chosen)** | Yes, up to three hours later | Yes, from the cache | No |
| A step of the build | No. The build ends before the site changes | Yes, from the live sitemap | No |
| Crawler Hints of Cloudflare | Only for pages in the cache of Cloudflare. HTML is not there by default | Not applicable | Yes, a setting |
| A key that only GitHub and Cloudflare hold | As the chosen option | As the chosen option | Yes, a secret in two places |

## Consequences

- IndexNow says that only the owner and the search engines know the key. We accept that others can
  read it. With it, a person can send notices for pages of arkadic.com, but cannot change a page or
  read data. Many false notices can make IndexNow refuse ours with status 429. A new
  key in the repository does not end that, because everyone can read it too. A key outside the
  repository does.
- If GitHub loses the cache, the next notice names every page once.
- A change to the text or the layout of a page sends no notice, because `lastmod` stays the same.
- A page that leaves the sitemap sends no notice.
- Status 200 says only that IndexNow received the addresses. Status 202 says that it received them and
  did not check the key yet. The job reads the key file on arkadic.com before each notice, so no notice
  goes out before the key is live. No status promises an entry in a search engine.

## Open Questions

- If the job reports status 403 or 429 more than once, the key in the repository is open again.

## Sources

- The format, the limit of 10,000 addresses, the key, and the status codes: "Only you and the search
  engines should know the key and your file key location"
  ([Documentation](https://www.indexnow.org/documentation), accessed 2026-12-25).
- The build of `main` and the data: `scripts/gold-files/deliver.mjs` at commit `46725fa`.
- Cloudflare does not cache HTML by default
  ([Default cache behavior](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/),
  accessed 2026-12-25).
- A dry run of the script against arkadic.com on 2026-12-25, with a local function in place of
  IndexNow: the first notice names 5,189 addresses, and the second names none.
