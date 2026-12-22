# ADR 0041: The Feedback Panel Asks Guided Questions and Keeps the Page Facts Out of View

| Field | Value |
| ----- | ----- |
| Date | 2026-12-21 |
| Decided by | The owner, in the chat: kinds a visitor can pick together, guided questions like the ticket templates, an example and a "why" for ideas, a short form, no promise of a reply, and no list of the page facts in the panel. Claude, within its task: the questions and choices, the rules of an answer, and the shape of the report |
| Ticket | None |
| Amendments | Amendment 1 (2026-12-21): a report carries the values and areas a visitor marks on the pages. Decided by the owner in the chat, with the format by Claude. Amendment 2 (2026-12-22): the note of a mark answers an open question. Asked for by the owner in the chat, with the words by Claude. Amendment 3 (2026-12-22): each mark has a kind and a name. Decided by the owner in the chat, with the format by Claude. Amendment 4 (2026-12-22): the panel is a summary of the marks. Decided by the owner in the chat, with the details by Claude |

## Context

ADR 0040 sends a feedback report from a panel in the app, through a Pages function, to Linear.
The first panel asked for one kind and one free note, and listed the facts of the page under
"Also sent".

The owner wants two things at once. A visitor fills in a report fast and is not put off. The
report holds enough detail that an agent routine or a person acts on it without a question back.

Terms:

- **Kind:** what a report is about: "Something looks wrong", "Something broke" or "An idea".
- **Page facts:** the URL, title, theme, window size, language, browser and time of
  the report.

## Decision

1. **A visitor picks one kind or more.** Each picked kind adds its own questions below the kinds.
2. **Each kind asks with chips first, then one written answer.** One chip or one sentence is
   enough for a kind. "Other" opens a text field. An idea also asks "Why would it help you?".
   Each written field shows an example of a useful answer.
3. **The report sends the answers as fields, not as one note.** The function checks each choice
   against the questionnaire and writes the issue in sections, one per kind, with each question
   and its answer. The panel and the issue take their words from one questionnaire.
4. **The panel does not show the page facts.** The report carries them for the team. A list of
   them confused a visitor and added nothing for the visitor to act on.
5. **The panel promises nothing back.** A filed report shows the toast "Thank you for your feedback."
6. **The draft stays until the report is filed.** A visitor can close the panel, look at the page,
   take a screenshot, or move to another page. The report names the page where the draft began,
   as "Started on", when it differs from the page it is sent from.

## Amendment 1: A Report Carries Marks

Date: 2026-12-21. The owner asked for a feedback mode in the chat: the panel shrinks, the visitor
points at a wrong value on the page and writes what they expected, like "Reply to Claude" in the
Claude apps, and the marks go as one report
([STA-871](https://linear.app/state-machine/issue/STA-871/frontend-feedback-mode-mark-values-on-the-page-and-note-what-you),
accessed 2026-12-21). Claude set the format below.

**Reason.** A note such as "the revenue is wrong" leaves the team to find the value. A mark names
the page, the text of the element and a selector that finds it again, so triage starts at the
value.

**Decision.** This amendment adds to "the shape of the report" of this ADR.

1. **A report holds up to 10 marks.** Each mark has the path of its page, the text of the marked
   element (empty for an area), a CSS selector, a note that answers "What did you expect?", and the
   index of its own screenshot in the captures of the report, or none. Each of the four texts holds
   up to 500 characters. The panel cuts the text of a long element to that length.
2. **A report with marks needs no answer.** The visitor who marks values has said what is wrong.
   A report without marks still needs an answer.
3. **A mark counts as "Something looks wrong".** The issue of a report with marks carries that kind,
   its label and its priority, even when the visitor did not pick it. Triage checks the kind, as
   for any report.
4. **The function accepts a report without the field `marks`** and reads it as no marks, so a panel
   from before this amendment still sends.

**Consequences.**

- The issue shows one section per mark, and the selectors sit in the agent notes.
- A mark on a broken button also arrives as "Something looks wrong". Triage changes the label.
- The function rejects a mark with no note, no selector, a page that is not a path on this site,
  a text over 500 characters, or two marks with one screenshot. A page path holds no whitespace,
  so a visitor cannot add Markdown structure to the issue through it.

## Amendment 2: The Note of a Mark Answers an Open Question

Date: 2026-12-22. The owner asked in the chat for a better prompt than "What did you expect?".
Claude chose the words.

**Reason.** "What did you expect?" fits a fault only. Visitors also mark a value to propose an idea,
such as a Sankey chart on the Segments tab (STA-885).

**Decision.** The note of a mark answers "What's on your mind here?". This replaces the question in
point 1 of Amendment 1. The questions of the panel stay as they are.

## Amendment 3: Each Mark Has a Kind and a Name

Date: 2026-12-22. The owner asked in the chat to label each mark in feedback mode, where the visitor
makes it, and to let the visitor name it. Claude set the format below.

**Reason.** One report holds marks from several pages. One mark is a wrong number, and the next one
is an idea. A kind for the whole report does not say which mark it describes.

**Decision.** This replaces point 3 of Amendment 1.

1. **The note of a mark takes one kind or none**: "Wrong data", "Bug" or "Idea". They are the kinds of
   the report, with short names.
2. **A mark starts with a name from the page**, such as "Cost of revenue, FY2025 · 221.0", or with
   its number. The visitor can change it. The report sends both names, so a new name hides nothing
   from triage.
3. **The kinds of a report are those of its answers and of its marks.** A report whose
   marks have no kind gets no kind label and no priority. A guess such as "Something looks wrong"
   reads like the choice of the visitor, so triage picks the kind from the note.
4. **The function accepts a mark without a kind, a name or a place**, so a panel from before this
   amendment still sends.

**Consequences.**

- The section of a mark in the issue opens with its name and its kind, so triage can file each mark
  as its own ticket.
- A mark with no kind in a report that has other kinds adds no label. Triage reads its note.

## Amendment 4: The Panel Is a Summary of the Marks

Date: 2026-12-22. The owner said in the chat that the guided questions are "a bit too much", and
asked for the label and the note on each mark, with the panel for the rest. The owner chose the
title and the last question. Claude set the details below.

**Reason.** Each mark carries its kind and its note (Amendment 3), so the questions of the panel ask
for the same facts a second time, and no answer says which mark it belongs to.

**Decision.** This replaces points 1 and 2 of the decision, and the rule that a report without marks
needs an answer.

1. **The panel is named "Your feedback summary".** It lists the marks under the name of their page.
   The visitor can rename and remove a mark there.
2. **The panel ends with one optional note**, "Anything else you would like to let us know?".
3. **Without marks, the panel asks for one kind or none, and one note.** The hint in the note
   changes with the kind. The chips and the questions of each kind are gone.
4. **A report needs a mark or a note.** A screenshot alone says nothing about its reason.
5. **The report has a field `kind`**, the kind of its note, or `null`. The function accepts a report
   without the field, and it accepts the answers to the guided questions, so a panel from before
   this amendment still sends.
6. **The kind "Idea" of Amendment 3 is named "Improvement".** The name also covers a dislike, such
   as a chart that is hard to read. The owner chose it over "Idea" and over "Other". A note without
   a kind already covers any other subject. The issue in Linear uses "An improvement", and the
   label stays `feedback:idea`.

**Consequences.**

- The team gets free text in place of picked symptoms. Triage reads the note.
- The function keeps the list of questions and choices only for older panels.
- The heading of a company page is its ticker, because a mark keeps the address of its page and not
  its title.

## Options Considered

| Option | Taps for a quick report | Detail the team gets |
| ------ | ----------------------- | -------------------- |
| **A (chosen):** guided chips and one written answer per kind | One chip and send | The kind, the chosen symptoms, the expectation, and for an idea the reason |
| B: one kind and one free note | One kind and a sentence | Whatever the visitor thinks of writing |
| C: a full form with every field required | Many | Much, from the few visitors who finish it |

- A keeps the quick path of B and adds structure that an agent reads without guessing.
- B leaves the team to ask for the missing detail, and the visitor gets no follow-up.
- C puts off the visitors the owner wants to hear from.

## Consequences

- The report format changes: `answers` replaces `kind`, and `note` can be empty. The function and
  the panel ship together, and no older client sends reports.
- A new choice or question is a change to the questionnaire alone. The function refuses a choice
  it does not know, so the panel and the function deploy together.
- A visitor does not see what the report sends beyond the answers.
- Screenshots are not part of this decision. They follow in a later change.

## Open Questions

- The Privacy Policy does not name the page facts yet. The owner decides whether it does, before
  the panel ships to production. [STA-870](https://linear.app/state-machine/issue/STA-870/frontend-name-the-page-facts-of-feedback-reports-in-the-privacy-policy)
  (accessed 2026-12-21) holds the decision and blocks the release of the panel.
- The choices of each kind rest on the owner's guess of common reports. The reports in Linear
  will show which choices go unused, and which "Other" answers repeat.
