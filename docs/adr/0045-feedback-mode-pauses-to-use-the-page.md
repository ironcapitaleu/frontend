# ADR 0045: Feedback Mode Pauses to Hand the Page Back

| Field | Value |
| ----- | ----- |
| Status | Accepted by the owner on 2026-12-21 ([STA-871 comment `a0e16bc1`](https://linear.app/state-machine/issue/STA-871#comment-a0e16bc1), accessed 2026-12-21) |
| Date | 2026-12-21 |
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
