# ADR 0081: The Filed Facts Load on a Click, From Shared Files of the Site

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat: load the facts on demand, and use no service that can cost money before the launch to paying customers. The agent of STA-1076 chose the shared files and their number |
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

## Assumptions

- Cloudflare Pages accepts 20,000 files in one deployment on the free plan, each of 25 MiB at most
  ([Limits](https://developers.cloudflare.com/pages/platform/limits/), accessed 2026-12-25).
- Requests for static files are free and have no limit
  ([Pricing](https://developers.cloudflare.com/pages/functions/pricing/), accessed 2026-12-25).
- The release holds 15,312 company files, and the site has about 100 other files.
- Fewer than one in five page loads opens the facts. No measurement exists yet.

## Decision

1. **The page loads the facts when a reader opens them for the first time**, not with the page.
2. **`CompanyFile.facts` says where the facts are.** They are in the section `provenance` of the
   company file, or in a facts file that the key `provenance_path` names. The page reads both.
3. **A facts file is a static file of the site, and several companies share it.** It holds the
   section `provenance` of each company under its CIK of ten digits, such as `0001640147`.
   `provenance_path` is a path under `/data/`, such as `facts/147.json`.
4. **The build writes 2,000 facts files.** The number of the file is the CIK modulo 2,000, so a
   company keeps its file from release to release.

## Amendment 1: One Load Gives Every List of a Company

| Field | Value |
| ----- | ----- |
| Date | 2026-12-27 |
| Decided by | The agent of STA-1154 |
| Ticket | [STA-1154](https://linear.app/state-machine/issue/STA-1154), accessed 2026-12-27 |

The section `provenance` holds several lists, such as `values` and `segments`. The port
`ValueOriginSource` keeps its one method `origins`, which returns a `CompanyOrigins` with one field
per list. A later list adds a field. The section always holds `values`. If it does not hold another
list, that list is empty.

One method per list lost. A facts file holds all lists of a company, so one load already gives them
all. With one method per list, each new list adds a method to the adapter and to every fake.

## Amendment 2: The Measured Size of a Click

Date: 2026-12-28. Decided by: the agent of STA-1060.

- **Reason:** the 57 KB of "Options Considered" is an estimate from two lines. The company files of
  the release of 2026-12-27 hold the facts of 26 lines, of the segments, and of the share counts.
- **Measurement:** a script grouped the 15,312 company files of that release by CIK modulo 2,000, and
  compressed each group with gzip at level 6. The script is not in the repository. The 2,000 files
  take 57 KB in the median. One in ten takes more than 100 KB, and the largest takes 187 KB. As a
  check, arkadic.dev sent `facts/193.json` with 51 KB on 2026-12-28, against 55 KB from the script.
  The data is the same, and gzip at level 9 also gives 51 KB.
- **Decision:** the site keeps 2,000 facts files. The median equals the estimate. A page loads the
  file only on the first click that needs the facts. That is a click on "Facts", on a value, or on
  "Save as image" of a chart that looks for its filings
  ([ADR 0086](0086-a-saved-chart-draws-again-off-the-screen.md)). Other charts, such as the flow of
  the segments, save without the facts. The assumption of one in five counts the page loads with at
  least one click that needs the facts.
- **Consequences:** if the facts of more lines join, measure the size again. More files then make a
  click smaller, but they use the room for new companies.

## Options Considered

| Option | Files in the deployment | A click loads | Can cost money |
| ------ | ----------------------- | ------------- | -------------- |
| **2,000 shared files (chosen)** | About 17,400 | 7 KB in the median, 23 KB at most | No |
| 1,000 shared files | About 16,400 | 13 KB in the median, 29 KB at most | No |
| 3,001 shared files | About 18,400 | 4 KB in the median, 16 KB at most | No |
| One file per company in the deployment | About 30,700, above the limit | 1.3 KB in the median | No |
| One file per company in Cloudflare R2 | About 15,400 | 1.3 KB in the median | Yes |
| The section `provenance` in the company file | About 15,400 | Nothing, but each page load has the facts | No |

A script measured the sizes on 2026-12-25. They are those of the two lines, compressed with gzip. With
17 lines, a click loads about 8.5 times as much: 57 KB in the median.

2,000 files won because they keep room for about 2,600 more files, and 3,001 files keep room for only
about 1,600. 1,000 files double the size of a click. With 17 lines, a click loads about as much as the
facts add to five company files on average. So the choice saves data only if fewer than about one in
five page loads opens the facts.

R2 has a free tier of 10 GB, 1 million writes, and 10 million reads per month
([Pricing](https://developers.cloudflare.com/r2/pricing/), accessed 2026-12-25). The facts fit into it.
But its documentation names no spending cap, and Cloudflare bills the use above the free tier. The
owner does not accept that risk before the launch.

## Consequences

- The view needs a loading state and a failed state.
- The site has room for about 2,600 more files. The build fails above the limit of Pages, so a
  release with too many companies does not deploy. A smaller number of facts files then makes room.
- A facts file keeps its name, and its content changes with each release. If a page is open during a
  deployment, its values come from the old release and its facts from the new one. They can differ
  until the reader reloads the page. After a change of the number of files, the facts of such a page
  can fail to load.
- A move to R2 later changes only the build and the value of `provenance_path`, if the files keep
  their shape.

## Open Questions

- [STA-1081](https://linear.app/state-machine/issue/STA-1081), accessed 2026-12-25, writes the facts
  files in the build. Until then, the facts stay in the company file.
