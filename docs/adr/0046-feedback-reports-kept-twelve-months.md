# ADR 0046: Feedback Reports Are Kept for 12 Months

| Field | Value |
| ----- | ----- |
| Date | 2026-12-21 |
| Decided by | The owner, in the chat |
| Amendments | Amendment 1 (2026-12-22): the feedback triage routine deletes the reports. Decided by the owner in the chat. Amendment 2 (2026-12-22): the routine deletes a report up to 5 days early. Decided by the agent that wrote the routine |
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

## Assumptions

- Linear keeps a deleted issue for 30 days, then removes it for good
  ([Delete and archive issues](https://linear.app/docs/delete-archive-issues), accessed 2026-12-21).
- A report is a Linear issue, and its screenshots are files of that issue.

## Decision

1. **Arkadic keeps a feedback report, with its screenshots, for at most 12 months from the day it
   arrives, then deletes it.** The Privacy Policy states this period.
2. **Deletion removes the Linear issue of the report, with its files.** Closing or archiving the
   issue does not count as deletion. Linear removes a deleted issue for good within 30 days, and
   the Privacy Policy says so.

## Amendment 1: The Triage Routine Deletes the Reports

Date: 2026-12-22. Decided by the owner in the chat ("Start the triage routine for feedback
reports"), with STA-889, which names the triage routine as the home of the deletion.

**Reason.** The decision needs a job that deletes old reports, or the Privacy Policy states a
promise that nothing keeps.

**Decision.** The routine `.claude/routines/feedback-triage.md` runs each weekday. Each run deletes
every issue with the label `Reported` that was created more than 12 months before, archived and
closed ones included. It finds reports by the label, never by the title, and deletes the issue
with `issueDelete`.

The deletion of a report loses no useful feedback, because two other places hold it:

- **A work ticket**, for a report that asks for work now. It holds a title and a description the
  routine writes, the path of the page, its type and kind labels, and a priority.
- **The Linear document "Feedback Log"**, for a report that waits. It holds one row per topic in the
  words of the routine, the path of the page, the number of reports, their dates, and the status.
  When the routine deletes a report, it removes the line of that report from the log and keeps the
  topic.

Neither holds the label `Reported`, text of the report, a screenshot, or facts of the browser. So
both can outlive the 12 months. If a person moved a report into the work by hand, the routine files
its work ticket before it deletes the report.

**Consequences.**

- A report is gone from Linear at most 3 days plus 30 days after it turns 12 months old.
- A run that fails leaves old reports until the next run. The routine sends a push notification for
  a failed deletion.
- A report filed without the label `Reported` falls outside the routine.
- A discarded report, such as a test or spam, leaves no topic. Its content is gone after the
  deletion.

## Amendment 2: The Routine Deletes a Report up to 5 Days Early

Date: 2026-12-22. Decided by the agent that wrote the routine, after the review of
[ironcapitaleu/frontend#675](https://github.com/ironcapitaleu/frontend/pull/675), accessed
2026-12-22.

**Reason.** Decision 1 keeps a report for at most 12 months. Amendment 1 deletes a report only after
it is older than 12 months, and the routine runs on weekdays only. So a report that turns 12 months
old after the run of a Friday stays until Monday, and longer if that run fails.

**Decision.** Each run deletes every report that is older than 12 months or gets there within the
next 5 days. This replaces "more than 12 months before" in Amendment 1. The 5 days cover a weekend
and one failed run.

**Consequences.**

- The routine deletes a report from Linear before it is older than 12 months. Linear then removes it
  for good within 30 days, as Decision 2 says. This replaces the first consequence of Amendment 1.
- The routine can delete a report up to 5 days before it is 12 months old.
- If more than one run in a row fails, a report can still stay longer than 12 months. The routine
  sends a push notification for an API error or a failed deletion. A run that does not start, or
  stops before the deletion, sends none, and nothing reports that case.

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
  IP address, not the address, and expire one day after the visitor's last report.

## Open Questions

- Who deletes reports older than 12 months, and how often.
  [STA-889](https://linear.app/state-machine/issue/STA-889) (accessed 2026-12-21) holds this work,
  due 2027-11-30. The first report can reach 12 months no earlier than December 2027.

## Sources

- The choice of the owner on 2026-12-21, in the chat, to the question "How long should the Privacy
  Policy say Arkadic keeps a feedback report?": "12 months (Recommended)".
- `src/lib/feedback/report.ts` and `src/lib/feedback/pageContext.ts` on `dev` at `162947e`: the
  fields of a report.
- `src/lib/feedback/server/kvReportLimiter.ts` on `dev` at `162947e`: the counters expire after one
  hour and one day.
