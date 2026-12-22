# ADR 0044: Charts Name Their Values for Feedback Marks

| Field | Value |
| ----- | ----- |
| Status | Accepted by the owner on 2026-12-21 ([STA-871 comment `e69a838e`](https://linear.app/state-machine/issue/STA-871#comment-e69a838e), accessed 2026-12-21) |
| Date | 2026-12-21 |
| Amendments | Amendment 1 (2026-12-22): the outline of a drag follows the pointer, the area never shrinks, and the value list reads the grown area. Claude decided this, within its task, after the owner reported the fault in the chat. A mark and its note stay on the page, as the owner asked in the chat |
| Deciders | The owner, in the chat: a visitor drags across an area, and a mark on a chart names its value. Claude, within its task: how a chart names a value, and how an area mark is kept |
| Ticket | STA-871 |

## Context

In feedback mode a visitor clicks a value and says what they expected. A mark holds the text of
the clicked element and a label, such as "Cost of revenue, FY2025". A bar, a slice or a point of
a chart is an SVG shape with no text. So a mark on it held an empty value and the nearest heading.
The owner asked for two things: name the values of charts, and let a visitor drag across an area.

Recharts draws a bar again when the pointer presses it. The pointer then lifts on a new element,
and the browser sends no `click`. Measured on 2026-12-21 on the AAPL financials page of the dev
server: `pointerdown` on the bar of FY2026, `pointerup` on a shape that was no longer in the page,
and no `click`.

## Decision

1. **A chart names each value it draws with two attributes: `data-feedback-value` holds the value
   as the chart writes it, and `data-feedback-label` holds where it sits.** `markName(value,
   label)` in `src/lib/feedback/marks.ts` gives both. A mark reads them before the text of the
   element. Every chart that draws a value as a shape follows this rule: `PeriodBarChart` (each
   bar), `PartsDonut` (each slice) and `PeriodLineChart` (each point it draws).
2. **A press of a mouse or a pen marks at its release, not at the click.** The release marks the
   element of the press. The click after it marks nothing. A finger still marks at the click.
3. **A drag of 8 CSS pixels or more with a mouse or a pen marks an area.** A finger drag scrolls
   the page, as on any page.
4. **An area mark keeps the element that holds the area and the area from its top left corner.** The
   area grows or shrinks to the edges of the named values and table cells whose middle lies inside
   the drag, so its outline wraps whole values. The outline shows this area while the visitor drags,
   and follows the element as the page scrolls. Its value lists the named values and the table cells
   whose middle lies inside the drag, in the order of the page. Its screenshot shows the area. The
   report format does not change: an area mark sends its value list, the selector of the element and
   the screenshot.

## Amendment 1: The Outline of a Drag Follows the Pointer

Date: 2026-12-22. Decided by Claude, within its task, after the owner reported in the chat that a
drag across a chart "will stop and get stuck at the edge of the chart".

**Reason.** Decision 4 draws the snapped area while the visitor drags. Inside a chart, that area ends
at the last bar or point whose middle lies inside the drag, so the outline stands still and then
jumps. Measured on 2026-12-22 with Playwright on the SNOW company page of `https://arkadic.dev`, in
a window of 1280 × 900 pixels, over 27 drags on four tabs: an edge of the outline was up to 616
pixels from the pointer. The saved area also shrank to the bars, so its screenshot lost a title or
an axis that the visitor had dragged across.

**Decision.** This replaces three parts of Decision 4: "grows or shrinks", "The outline shows this
area while the visitor drags", and the rule that the value lists what lies inside the drag.

1. While the visitor drags, the outline shows the dragged area and follows the pointer.
2. At the release, the area grows to hold each named value and table cell whose middle lies inside
   the drag. It never shrinks.
3. The value list names the values whose middle lies inside the grown area. So the list, the outline
   and the screenshot agree, and the mode finds the mark again when it reopens. The label is the
   nearest heading before the first value of the drag. A drag with no named value and no
   table cell takes the heading before its element, which can be the title of the card before it.
4. The outline of a mark and its note sit on the page and scroll away with the marked place. The
   owner asked for this in the chat on 2026-12-22, because a note that moves with the screen reads
   as detached from its mark. Escape brings back a typed note that is off the screen, and closes it
   only when the visitor sees it. On a phone the note docks above the feedback bar and stays there.

**Consequences.**

- The outline can cut through a bar or a cell during a drag, and through one at the edge of a saved
  mark whose middle lies outside the drag.
- The mark keeps the element that holds the grown area. This can be the whole card, or `body`.
- The report format stays as it is.

## Options Considered

| Option | Chart change | A mark on a chart holds |
| ------ | ------------ | ----------------------- |
| **A (chosen): named attributes on each shape** | Two attributes on each shape | The value and its place, as the tooltip writes them |
| B: read the tooltip at the click | None | The tooltip text, which only shows while the pointer is on the plot, and not at all on a phone |
| C: `aria-label` on each shape | One attribute | The same, but a screen reader then reads every bar of a chart one by one |

- A keeps the words of the chart and needs no screen reader change.
- B depends on the hover, which feedback mode changes, and on the layout of the tooltip.
- C changes what a screen reader reads on every chart.

## Consequences

- A new chart that draws a value as a shape adds `markName` to it. Without it, a mark holds the
  nearest heading and no value. The screenshot still shows the shape.
- `ComparisonLineChart` draws no points, so a click on a line names no value. A drag across it
  marks the area with its screenshot.
- An area mark with no value inside it holds the text of its element, which can be long. It is cut
  to `MAX_MARK_TEXT_LENGTH`.
- A saved area mark opens again only from the mark list of the panel. A click inside its area
  marks a new value.

## Open Questions

- A drag on a phone: a long press, or a second finger, can mark an area. Reopen this when reports
  from phones ask for areas.

## Sources

- Debug run of 2026-12-21 on the dev server, on commit `cfa6deb` of PR D: the event log of a click on
  a bar of the 2.2 chart of the AAPL financials page (`pointerdown path true`, `pointerup path
  false`, no `click`).
- ADR 0043, accepted: the screenshot of a mark.
