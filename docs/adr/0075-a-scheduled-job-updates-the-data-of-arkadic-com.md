# ADR 0075: A Scheduled Job Updates the Data of arkadic.com

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | `@DeCa09` approved the daily update in the chat. The agent of STA-1054 chose the job |
| Ticket | [STA-1054](https://linear.app/state-machine/issue/STA-1054), accessed 2026-12-25 |

## Context

A build of the site downloads the latest data and puts it into the deployment. The daily run of
`arkad` starts a build of `dev` only. So arkadic.dev has new data each day, and arkadic.com gets it
only at a release. On 2026-12-25 arkadic.com served the data of 2026-12-24, and arkadic.dev the data
of 2026-12-25.

ADR 0109 of `arkad`, Amendment 2, asks whether the daily run also calls a deploy hook of `main`. A
deploy hook is an address of Cloudflare Pages. A `POST` to it builds one branch.

## Assumptions

- `main` and `dev` read the same bucket of data.
- The data is ready before 10:37 UTC. On 2026-12-25 it was ready at 09:14 UTC.
- A failed build of `main` keeps the last good deployment.

## Decision

1. **A GitHub workflow of this repository compares the date of the data on both sites, three times a
   day.** If arkadic.dev is newer, it calls the deploy hook of `main`.
2. **The job waits up to 20 minutes for the new data on arkadic.com, and fails if it does not come.**
3. **The hook is a secret of the GitHub repository**, `PRODUCTION_DEPLOY_HOOK_URL`.

## Amendment 1: Without the Hook, the Job Does Nothing

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | `@DeCa09` keeps the data update as it is for now, in the chat: "why can't we keep doing what we have so far for now". The agent, within its task: the job skips its work |
| Ticket | [STA-1054](https://linear.app/state-machine/issue/STA-1054), accessed 2026-12-25 |

**Reason.** No deploy hook of `main` exists, and the owner does not create one now. Without it, the
job fails on each day with new data.

**Decision.** If the secret `PRODUCTION_DEPLOY_HOOK_URL` is not set, a run writes one log
line and ends without an error.

**Consequences.**

- Until a person sets the secret, arkadic.com gets new data only when a build of `main` runs, such as
  at a release.
- The secret alone turns the daily update on. No code changes.
- If a person deletes the secret by mistake, no run fails. Only the log line shows it.

## Options Considered

| Option | New data normally reaches arkadic.dev first | A failed build is visible | Change in `arkad` |
| ------ | ------------------------------------------- | ------------------------- | ----------------- |
| **A scheduled workflow here (chosen)** | Yes | Yes, for `main`. The run fails | No |
| The daily run of `arkad` calls a second hook | No, both builds start together | No, the run ends after the call | Yes, the workflow, a secret, and OpenTofu |
| The app loads the data from the bucket | Not applicable | Not applicable | Yes, and the build no longer checks the data |
| A release each day | Yes | Yes | No, but a release also ships the code of `dev` |

## Consequences

- The build takes the commit of `main` that is already released. No other code reaches arkadic.com.
- arkadic.com gets new data up to a few hours after arkadic.dev.
- A wrong value in the data reaches arkadic.com on the same day, without a release.
- A new schema version that `main` does not read fails the build. arkadic.com then keeps its data
  until a release, and each run of the job fails.
- If the build of `dev` fails, arkadic.dev keeps its data, and the job sees no newer data. arkadic.com
  then gets no new data either, and the job does not fail.
- A build of `main` takes the latest release of the bucket. If arkadic.dev did not build that release,
  arkadic.com serves it first.
- A rollback in Cloudflare Pages lasts only until the next build. After a rollback, a person turns the
  workflow off until `main` holds the fix.
- A second release of data with the same date starts no build. arkadic.com gets it on the next day.

## Open Questions

- If production gets its own bucket, the two sites hold different data. The job then needs another
  comparison.

## Sources

- The branch rules and the bucket: `scripts/gold-files/deliver.mjs` at commit `415e383`.
- The daily run: `deploy/workflows/daily-run.yaml` of `arkad` at commit `7a5cf74`.
- The dates: `as_of` in `/data/screener.json` of both sites, and `Last-Modified` of `latest.json` in
  the bucket, read on 2026-12-25.
- A deploy hook builds one branch
  ([Deploy hooks](https://developers.cloudflare.com/pages/configuration/deploy-hooks/), accessed
  2026-12-25).
