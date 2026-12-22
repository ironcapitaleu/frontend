# ADR 0045: Feedback Mode Pauses to Hand the Page Back

| Field | Value |
| ----- | ----- |
| Status | Accepted by the owner on 2026-12-21 ([STA-871 comment `a0e16bc1`](https://linear.app/state-machine/issue/STA-871#comment-a0e16bc1), accessed 2026-12-21) |
| Date | 2026-12-21 |
| Amendments | Amendment 1 (2026-12-22): M resumes marking. Decided by the owner in the chat. Amendment 2 (2026-12-22): X, Enter, and M from any page. Decided by the owner in the chat, with the details by Claude. Amendment 3 (2026-12-22): "Open summary". Decided by the owner in the chat. Amendment 4 (2026-12-22): Escape leaves a paused mode, and M works in the panel. The owner asked for it in the chat, with the details by Claude |
| Deciders | The owner, in the chat: how a visitor uses the page in feedback mode. Claude, within its task: the keys and the layout of the bar |
| Ticket | [STA-871](https://linear.app/state-machine/issue/STA-871), accessed 2026-12-21: feedback mode |

## Context

In feedback mode a click on the page marks a value and does nothing else, so a link or a tab does
not take the visitor away. The owner found no clear way to change a tab, such as Financials to
Segments, while marking. A visitor left the mode with "Back to report" or with Escape, changed the
tab, and opened the mode again from the panel. The bar did not name Escape.

The choice binds every page that feedback mode covers, and the keys of the mode.

## Decision

1. **The bar of feedback mode has a Pause button. A paused mode hands the page back.** While the
   mode is paused, the page takes clicks, moves and keys as usual, and shows its usual pointer.
   The marks keep their outlines. The bar offers "Resume marking" and "Back to report".
2. **Escape pauses the mode.** Escape during a drag ends the drag, and Escape with a note open
   closes the note. Each keeps the mode marking. Escape does not leave the mode. "Back to report"
   does.
3. **Pause waits for an open note.** The button is disabled while a note is open, so a typed note
   is not lost behind the paused page.

## Amendment 1: M Resumes Marking

Date: 2026-12-22. Decided by the owner, in the chat.

**Reason.** The owner asked for a key that resumes marking, the reverse of Escape, so a visitor
who paused with the keyboard resumes without the pointer.

**Decision.** While the mode is paused, the M key resumes marking. M with ⌘, Ctrl or Alt does not,
as these keys belong to the browser. A key typed into a field of the page stays with the field.
The "Resume marking" button names the key, as the Pause button names Escape.

**Consequences.**

- A visitor pauses and resumes from the keyboard: Escape, then M.
- On a page with an M key of its own, a press of M while the mode is paused also resumes marking.
  No page of the site has such a key on 2026-12-22 (a search of `src/` for a handler of "m").

## Amendment 2: X, Enter, and M From Any Page

Date: 2026-12-22. Decided by the owner, in the chat. The owner also chose Enter as
the key that confirms a discard. Claude decided the focus, and where each key does nothing.

**Reason.** The owner asked for a key for each button of the bar, and for M as the way into the
mode: "x (the letter) when not being in a text box should just discard", "enter (the key) should
just open the report", and "M" to "open the feedback mode" from the page. The owner
then asked for controls that a keyboard reaches everywhere in the mode, "also when clicking discard
or when enter or canceling things".

**Decision.**

1. **While no note is open, X presses Discard and Enter presses "Open report".** Discard still
   asks first, because a discarded report is gone. Enter confirms, and a second X does nothing. An
   Enter that is held, or pressed with ⌘, Ctrl or Alt, does not confirm.
   While the question is open, Enter on the page, such as on a chart, confirms nothing. Each button names its key.
   Both keys work while the mode is paused too, but not while the page shows a dialog.
2. **M starts feedback mode from any page.** It keeps the marks of a started report. It does
   nothing while a dialog is open.
3. **No key works in a field or a list, with ⌘, Ctrl or Alt, or while it is held.** Enter on a
   focused link or button presses that link or button.
4. **The mode starts with the focus on "Open report"**, so Enter does the same with and without
   the focus on the bar.
5. **The report panel takes X too**, and the discard question has the same keys in both places:
   Enter discards, and Escape keeps the report and does not close the panel.
6. **The left and right arrow keys move between the buttons of a row**: the bar, the note, the
   footer of the panel, and the discard question. Tab works as before.
7. **The focus never gets lost.** A closed note gives it to "Open report", a kept report to
   Discard, the discard question to its red Discard, and a discarded report or a closed panel to the
   Feedback button. The Enter that saves a note does not open the report when it is held.
8. **"Open report" does not leave the mode while a changed note is open.** It leads back to the
   note, and the bar names the buttons that close it.
9. **The button that opens the report is named "Open report"**, not "Back to report". A visitor who
   starts on the page has not seen the report yet. The owner asked for another name in
   the chat, and Claude chose the words.

**Consequences.**

- Each action of the bar has a key: X, Escape, M and Enter.
- M is now a key of every page. A visitor who controls the browser by speech can start the mode by
  accident, and the site has no setting that turns a one-letter key off. WCAG 2.2, success criterion
  2.1.4 (Character Key Shortcuts), asks for such a setting, a way to change the key, or a key that
  works only with the focus on its control. This stays open.

## Amendment 3: The Button Is Named "Open summary"

Date: 2026-12-22. Decided by the owner, in the chat.

**Reason.** The panel is named "Your feedback summary" (ADR 0041, Amendment 4).

**Decision.** The button "Open report" of Amendment 2 is named "Open summary", and "Keep report" is
named "Keep feedback". Their keys and their effect stay.

## Amendment 4: Escape Leaves a Paused Mode, and M Works in the Panel

Date: 2026-12-22. The owner asked for it in the chat. Claude chose the button and its name.

**Reason.** A visitor who opened the mode, marked nothing and paused it had no way out of the mode
except "Open summary". "Discard" shows only once there is something to discard. In the panel, M did
nothing, although it marks the page everywhere else.

**Decision.**

1. A paused mode has an "Exit" button, and Escape presses it. Exit keeps the marks and asks nothing.
   The Feedback button then opens the summary, or the mode if there is no feedback yet. An Escape
   that is held only pauses the mode. An Escape in a dialog of the page stays with the dialog,
   and an Escape that clears a pin, a range, a focus or a tooltip of a chart stays with the chart.
   This replaces "Escape does not leave the mode" of part 2 of the Decision for a paused mode.
2. M in the open panel presses "Mark the page" or "Add a mark". In a field, M types the letter. This
   is the exception to "It does nothing while a dialog is open" of part 2 of Amendment 2.

**Consequences.** Two presses of Escape leave the mode. With marks, the paused bar holds four
buttons.

## Options Considered

The owner chose on 2026-12-21, in the chat, from three options.

| Option | Finds it | Works with a finger | Marks a tab or a button |
| ------ | -------- | ------------------- | ----------------------- |
| **A (chosen): a Pause button, and Escape** | A button on the bar | Yes | Yes |
| B: hold a key, such as Option, to use the page | Only from a hint | No | Yes |
| C: links, tabs and buttons always work | Needs nothing | Yes | No |

- A shows the way out on the bar and works on a phone.
- B has no key on a phone, and a visitor finds it only by reading the hint.
- C leaves no way to mark a tab or a button that looks wrong.

## Consequences

- A visitor changes a tab or a page in two clicks and keeps the marks.
- Escape no longer leaves the mode. A visitor who expects that sees the paused bar instead.
- The bar holds one more button, so on a phone its text takes a line of its own.

## Open Questions

- A mark made on another page shows no outline on the current page. A visitor sees it again in
  the list of the panel. A report of visitors who lose track of such marks reopens this.

## Sources

- The owner's answer in the chat of 2026-12-21: "Pause button (Recommended)".
- The owner's answer in the chat of 2026-12-22, for Amendment 1: "M (Recommended)".
