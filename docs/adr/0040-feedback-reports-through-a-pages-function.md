# ADR 0040: Feedback Reports Go through a Pages Function to Linear

| Field | Value |
| ----- | ----- |
| Date | 2026-12-21 |
| Decided by | The owner, in the chat: a Cloudflare function on the free tier, Linear as the inbox, reports from any visitor, a per-IP limit, the frontend declaring its bindings in `wrangler.toml`. Claude, within its task: the ports, the checks and their order, the answers, and the environment variable |
| Ticket | None |
| Amendments | Amendment 1 (2026-12-21): reports land in Triage with a label per kind. Decided by the owner in the chat |

## Context

A visitor reports a value that looks wrong, a page that broke, or an idea, from a panel in the
app. The report holds a note, up to 6 screenshots with a note each, and the facts of the visit,
such as the theme and the URL. The team triages the reports in Linear.

The app has no sign-in yet, so anyone can send a report. The Linear key must stay off the
browser, so a server files the issue. The frontend deploys to Cloudflare Pages on the free tier.

Terms:

- **Environment:** `development` for preview deployments of the Pages project, which serve
  `arkadic.dev`, and `production` for the production branch, which serves `arkadic.com`.
- **Visitor ID:** the HMAC of the address of a visitor, as ADR 0139 of `ironcapitaleu/arkad`
  defines it.

## Decision

1. **A Pages Function at `/api/feedback` receives the reports.** It lives in this repository, in
   `functions/api/feedback.ts`, and deploys with each build of the frontend.
2. **The function files each report as a Linear issue** in the Backlog of the State-machine team,
   with the label `Reported` and one label per environment, `env:development` or
   `env:production`. The screenshots go to the file storage of Linear.
3. **The function checks in a fixed order, from cheap to costly:** the size of the request, the
   report, the screenshots, Turnstile, the per-visitor limit, then the issue. It answers one of
   `filed` (201), `invalid` (400), `not-human` (403), `limited` (429), or `failed` (502 or 503),
   and the panel picks its toast from the answer.
4. **The limit follows ADR 0139 of `ironcapitaleu/arkad`:** 5 reports an hour and 20 a day per
   visitor ID, counted in Workers KV, and soft. Where no namespace is bound, the function files
   the report without a count.
5. **`wrangler.toml` declares the variables and bindings of the Pages project.** It holds the
   build variables, `FEEDBACK_ENVIRONMENT`, and the binding `FEEDBACK_LIMITS`. The secrets
   `VITE_SUPABASE_ANON_KEY`, `TURNSTILE_SECRET_KEY`, `FEEDBACK_HASH_KEY`, and `LINEAR_API_KEY`
   stay in the dashboard. The OpenTofu root of `ironcapitaleu/arkad` creates the namespace and the
   widget, and the frontend names their IDs.
6. **The environment comes from `FEEDBACK_ENVIRONMENT`, never from the client.** Any value but
   `production` counts as development, so a preview deployment never files a production report.

## Amendment 1: Reports Land in Triage, Labelled by Kind

Date: 2026-12-21. Decided by the owner in the chat ("yes, for sure", in answer to the proposal of
Triage, kind labels and a new issue template).

**Reason.** The first test report landed in the Backlog with only `Reported` and its environment.
Nothing marked it as unchecked, and a broken page and an idea looked the same. The kinds take
different work: a data report is checked against the filings, a bug against the code, and an idea
needs a decision of a person.

**Decision.** This amendment replaces the Backlog of part 2.

1. **The function files each report in the Triage state** of the State-machine team. A person or
   the triage routine accepts, merges or declines it there.
2. **Each kind of the report adds its label:** `feedback:bug` for "Something broke",
   `feedback:data` for "Something looks wrong", and `feedback:idea` for "An idea", next to
   `Reported` and the environment label. The three labels belong to no label group, so Linear
   takes two of them on one issue.
3. **The kind sets the starting priority:** high for a bug, medium for data, none for an idea. A
   report with two kinds takes the higher one.
4. **The visitor's kinds are a first guess.** Triage checks them, changes the labels when they are
   wrong, and then acts by the labels.

**Consequences.**

- A view filtered by one `feedback:` label lists the reports of one kind.
- Triage can change a label and a priority, so neither is final when the issue is filed.
- A new kind in the questionnaire needs a new label in Linear and its ID in the function.

## Options Considered

Compared on 2026-12-21.

| Option | Runs on the free tier | Holds the Linear key off the browser | Deploys with the frontend |
| ------ | --------------------- | ------------------------------------ | ------------------------- |
| **A (chosen): Pages Function** | Yes, 100,000 requests a day | Yes | Yes |
| B: Supabase Edge Function | Yes | Yes | No. A second deploy path |
| C: a separate Worker | Yes | Yes | No. A second project and deploy |
| D: the browser calls Linear | Yes | No | Yes |

- A ships in the same build and the same PR as the panel.
- B and C add a deploy path that the frontend does not have today.
- D puts a key that writes to Linear into the public bundle.

For the bindings:

| Option | Visible in a review | Needs a token in the frontend repository |
| ------ | ------------------- | ---------------------------------------- |
| **A (chosen): `wrangler.toml`** | Yes | No |
| B: the dashboard by hand | No | No |
| C: OpenTofu in `ironcapitaleu/arkad` manages the Pages project | Yes, in the other repository | No |

C reverses ADR 0107 of `ironcapitaleu/arkad`, which keeps the Pages project out of OpenTofu, and
hands the wiring of the frontend to the backend repository.

## Consequences

- A change of a build variable is a PR to `wrangler.toml`. The dashboard shows the variables
  read-only.
- A replaced KV namespace gets a new ID, and `wrangler.toml` needs the new one. The CD of
  `ironcapitaleu/arkad` fails a plan that replaces a resource, so this happens only by hand.
- Production files reports without a per-visitor limit until its namespace exists (STA-867).
- A missing secret answers 503, so the panel shows a failed send and keeps the draft.
- The function runs only on Cloudflare. `npm run dev` serves no `/api/feedback`. Use
  `npx wrangler pages dev` to try it locally.

## Open Questions

- Sign-in. Once visitors sign in, the limit can count accounts, and the report can name the
  account. Reopen decision 4 then.
- Volume. Past about 500 reports a day, the KV writes of the free tier run out (ADR 0139 of
  `ironcapitaleu/arkad`).

## Sources

- [Pages Functions configuration](https://developers.cloudflare.com/pages/functions/wrangler-configuration/), accessed 2026-12-21: the file is the source of truth, `env.production` and `env.preview`, and the non-inheritable keys.
- [Pages Functions pricing](https://developers.cloudflare.com/pages/functions/pricing/), accessed 2026-12-21: Functions count against the Workers free plan of 100,000 requests a day.
- The current dashboard configuration, from `npx wrangler pages download config arkad-frontend`, run by the owner on 2026-12-21.
