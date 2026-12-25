# ADR 0081: The Filed Facts Load on a Click, From One File per Company

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat: one facts file per company in Cloudflare R2, loaded on a click, inside the free tier. The agent of STA-1076 chose the names of the files |
| Ticket | [STA-1076](https://linear.app/state-machine/issue/STA-1076), accessed 2026-12-25 |

## Context

The company file names the filed facts of two lines. A script measured the release of 2026-12-25. It
has 15,312 company files, each with the section `provenance`, and 12,641 of them name filed facts. The
script is not in the repository.

| Part of the company files | Size | Compressed with gzip |
| ------------------------- | ---- | -------------------- |
| The section `provenance` | 196 MB | 20 MB |
| The rest | 452 MB | 93 MB |

[STA-1017](https://linear.app/state-machine/issue/STA-1017), accessed 2026-12-25, adds 15 lines. If
each line takes as many bytes as the two lines do on average, the section grows to 1.7 GB, more than
the rest of the files. A reader needs the facts only to check a value, but every page load downloads
them.

Cloudflare Pages accepts 20,000 files in one deployment
([Limits](https://developers.cloudflare.com/pages/platform/limits/), accessed 2026-12-25). The release
has 15,312 company files, so a second file per company does not fit there.

## Assumptions

- Two builds of one gold release write the same bytes for a company whose facts did not change. If
  not, each build uploads more files than it must.
- The free tier of R2 holds 10 GB, 1 million writes, and 10 million reads per month
  ([Pricing](https://developers.cloudflare.com/r2/pricing/), accessed 2026-12-25).
- Pages Functions accept 100,000 requests per day on the free plan
  ([Pricing](https://developers.cloudflare.com/pages/functions/pricing/), accessed 2026-12-25). The
  other functions of the site use the same quota.

## Decision

1. **The page loads the facts when a reader opens them for the first time**, not with the page.
2. **`CompanyFile.facts` says where the facts are.** They are in the section `provenance` of the
   company file, or in a file of their own that the key `provenance_path` names. The page reads both.
3. **The files of their own go to R2, one per company.** The name of a file comes from its content,
   so a build uploads only the files that changed, and an older deployment still finds its facts.
   The site serves them under `/data/facts/`. A Pages Function answers only that folder and reads the
   file from R2. So `provenance_path` is a path, never a full URL, and the bucket stays private.
4. **A build without access to R2 leaves the facts in the company file.** So a local build, a CI
   build, and a deployment without a bucket show the same facts.

## Options Considered

The writes count one file for each of the 15,312 companies and 30 releases per month.

| Option | Files per company | Writes per month | New service |
| ------ | ----------------- | ---------------- | ----------- |
| **R2, named by content (chosen)** | 1 | Only the changed files | Yes |
| R2, a full copy per release | 1 | 459,360, and twice that if two sites upload | Yes |
| 3,001 shared files in the deployment | 1 file for about 5 companies | None | No |
| The section `provenance` in the company file | 0 | None | No |

The shared files need no new service, but a click loads the facts of about 5 companies. The owner
chose one file per company in R2, and gave no reason in the chat.

## Consequences

- The view needs a loading state and a failed state.
- The documentation of R2 names no spending cap. Usage above the free tier costs money.
- Old facts files stay in the bucket until a job deletes them.

## Open Questions

- How a build uploads the files, and when a job deletes old files.
  [STA-1081](https://linear.app/state-machine/issue/STA-1081), accessed 2026-12-25, answers it.
