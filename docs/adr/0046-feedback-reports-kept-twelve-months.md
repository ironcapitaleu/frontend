# ADR 0046: Feedback Reports Are Kept for 12 Months

| Field | Value |
| ----- | ----- |
| Status | Accepted by the owner on 2026-12-21 ([STA-870 comment `93fdd3b2`](https://linear.app/state-machine/issue/STA-870#comment-93fdd3b2), accessed 2026-12-21) |
| Date | 2026-12-21 |
| Deciders | The owner, in the chat |
| Ticket | [STA-870](https://linear.app/state-machine/issue/STA-870), accessed 2026-12-21: the Privacy Policy names what a feedback report carries |

## Context

The feedback panel and feedback mode send each report to a Pages Function. The function files the
report as a Linear issue of the team, with its screenshots as files of the issue
([ADR 0040](0040-feedback-reports-through-a-pages-function.md)). A report carries the answers and
notes of the visitor, the screenshots, the marks, and the facts of the page: the address, the
title, the page where the draft began, the theme, the window size, the language, the user agent,
and the time. A screenshot shows what the page showed the visitor.

The Privacy Policy has to say how long Arkadic keeps this data. On 2026-12-21 nothing deletes a
report: a Linear issue stays until a person deletes it. The contact form keeps its data for 90 days.

The choice binds the Privacy Policy page and the work that triages feedback reports, which has to
delete a report when its time ends.

## Decision

1. **Arkadic keeps a feedback report, with its screenshots, for at most 12 months from the day it
   arrives, then deletes it.** The Privacy Policy states this period.
2. **Deletion removes the Linear issue of the report, with its files.** Closing or archiving the
   issue does not count as deletion.

## Options Considered

| Option | Time to fix and check a problem | Fixed limit in the policy |
| ------ | ------------------------------- | ------------------------- |
| **12 months (chosen)** | A fix that takes months keeps its report | Yes |
| 90 days, as the contact form | A fix that takes longer than 90 days loses its report | Yes |
| Until the problem is fixed | Always | No, so a report on a problem that stays open is kept without end |

12 months gives the team time to fix a problem and check the fix, and still gives the visitor a
fixed date.

## Consequences

- The Privacy Policy states 12 months for feedback reports and 90 days for the contact form.
- A report older than 12 months has to be deleted. Until a routine or a person deletes such
  reports, the policy states a promise that nothing keeps.
- The rate-limit counters of the function are not covered. They hold a keyed hash of the visitor's
  IP address, not the address, and expire within one day by themselves.

## Open Questions

- Who deletes reports older than 12 months, and how often. The triage routine of feedback reports
  is the planned owner. The first report can reach 12 months no earlier than December 2027.

## Sources

- The choice of the owner on 2026-12-21, in the chat, to the question "How long should the Privacy
  Policy say Arkadic keeps a feedback report?": "12 months (Recommended)".
- `src/lib/feedback/report.ts` and `src/lib/feedback/pageContext.ts` on `dev` at `162947e`: the
  fields of a report.
- `src/lib/feedback/server/kvReportLimiter.ts` on `dev` at `162947e`: the counters expire after one
  hour and one day.
