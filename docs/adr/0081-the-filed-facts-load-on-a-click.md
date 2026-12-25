# ADR 0081: The Filed Facts Load on a Click, From One File per Company

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat: one facts file per company in Cloudflare R2, loaded on a click, inside the free tier. The agent of STA-1076 chose the names of the files |
| Ticket | [STA-1076](https://linear.app/state-machine/issue/STA-1076), accessed 2026-12-25 |

## Context

The company file names the filed facts of two lines.
[STA-1017](https://linear.app/state-machine/issue/STA-1017), accessed 2026-12-25, adds 15 lines, so
the facts become larger than the rest of the file. Few readers open them, but every page load
pays for them.

Cloudflare Pages accepts 20,000 files in one deployment. The site has about 15,400, so a second file
per company does not fit there.

## Assumptions

- Two builds of one gold release write the same bytes for a company whose facts did not change. If
  not, each build uploads more files than it must.
- The free tier of R2 holds 10 GB, 1 million writes, and 10 million reads per month
  ([Pricing](https://developers.cloudflare.com/r2/pricing/), accessed 2026-12-25).

## Decision

1. **The page loads the facts when a reader opens them for the first time**, not with the page.
2. **`CompanyFile.facts` says where the facts are.** They are in the section `provenance` of the
   company file, or in a file of their own that the key `provenance_path` names. The page reads both.
3. **The files of their own go to R2, one per company.** The name of a file comes from its content,
   so a build uploads only the files that changed, and an older deployment still finds its facts.
4. **A build without access to R2 leaves the facts in the company file.** So a local build, a CI
   build, and a deployment without a bucket show the same facts.

## Options Considered

A script measured the release of 2026-12-25: 15,312 files with facts, 196 MB, or 20 MB compressed. The
script is not in the repository. A month has 30 releases.

| Option | Files per company | Writes per month | New service |
| ------ | ----------------- | ---------------- | ----------- |
| **R2, named by content (chosen)** | 1 | Only the changed files | Yes |
| R2, a full copy per release | 1 | 459,360, and twice that if two sites upload | Yes |
| 3,001 shared files in the deployment | 1 file for about 5 companies | None | No |
| The section `provenance` in the company file | 0 | None | No |

The shared files need no new service. The owner chose one file per company in R2.

## Consequences

- The view needs a loading state and a failed state.
- R2 has no spending cap in its documentation. Usage above the free tier costs money.
- Old facts files stay in the bucket until a job deletes them.

## Open Questions

- How a build uploads the files, and when old files go.
  [STA-1081](https://linear.app/state-machine/issue/STA-1081), accessed 2026-12-25, answers it.
