# ADR 0070: The Backend Sends the Limits of a Plan

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the brief of the account area: no limit of a plan in the repository. The agent of STA-1028, within its task: the backend sends each limit |
| Ticket | [STA-1028](https://linear.app/state-machine/issue/STA-1028), accessed 2026-12-25 |

## Context

A plan limits what an account can do, such as the API calls per day or the number of active API
keys. The screens for API keys, usage, and the plan show these limits. This repository is public,
and the owner keeps the limits out of it. The choice binds each port and each screen of the account
area that shows a limit.

## Assumptions

- The backend enforces each limit, so it knows the number.
- The repository stays public.

## Decision

1. **The repository holds no limit of a plan.** This covers code, tests, stories, and documents.
2. **The port that needs a limit gets it from the backend**, in the same answer as the data that the
   limit applies to.
3. **A fake uses a made-up number that no plan has.** Its documentation says that the number is made
   up.

## Options Considered

Read from the code on 2026-12-25.

| Option | Limit in the public code | A change of a limit needs | Screen and backend can differ |
| ------ | ------------------------ | ------------------------- | ----------------------------- |
| **The backend sends the limit (chosen)** | No | A change in the backend | No |
| A table of plans in this repository | Yes | A change in both, and a release of the site | Yes |
| A variable of the build | In the files that the browser loads | A change in both, and a new build | Yes |

- The chosen option has one source for each number.

## Consequences

- A screen cannot show a limit before its request answers.
- Each new limit on a screen needs a field in the answer of the backend.
- A signed-in user still sees the limits of the own plan.

## Open Questions

- The public page with the prices is not covered. If it names limits, the owner decides where that
  page gets them.

## Sources

- The first port with a limit: `maxActive` in `src/lib/apiKeys/gateway.ts` at commit `e3949d0`.
