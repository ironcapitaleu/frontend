# ADR 0009: Focus a Series From the Legend by Fading the Others

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-05 ([ironcapitaleu/frontend#441](https://github.com/ironcapitaleu/frontend/pull/441), accessed 2026-12-05). Amendment 1 accepted by the project lead on 2026-12-05 ([ironcapitaleu/frontend#441](https://github.com/ironcapitaleu/frontend/pull/441), accessed 2026-12-05). Amendment 2 accepted by the project lead on 2026-12-05 ([STA-780 comment `c7343147`](https://linear.app/state-machine/issue/STA-780#comment-c7343147), accessed 2026-12-05) |
| Date | 2026-12-05 |
| Deciders | The project lead |
| Ticket | None yet. The build tickets follow the acceptance |

## Context

A chart with up to five series gets hard to read when the reader cares about two of them. On Side
by Side, five revenue lines over eleven years cross each other, and the reader cannot follow
Apple against Microsoft alone.

The lead asked on 2026-12-05 for a way to focus a subset of the series, after the charts of
Artificial Analysis. The lead chose three things in a form the same day:

- The focus applies to every chart with a legend, not only to Side by Side.
- On Side by Side, the focus lives in the URL, as `?focus=AAPL,MSFT`.
- A click sets the focus. A hover shows no preview.

Later the same day, the lead asked for a hover preview as well, on the legend and on the marks of
the plot, from two screenshots of Artificial Analysis.

The charts of Artificial Analysis were checked in a browser on 2026-12-05
([Artificial Analysis](https://artificialanalysis.ai), accessed 2026-12-05):

- Each legend entry is a button. A click on an entry keeps that series at full color and drops
  every other series to an opacity of 0.25. Further clicks add entries to the focus.
- The faded marks keep their place and their labels. The axes do not rescale.
- A focused entry takes a tint of its series color. Its tooltip reads "Remove highlight".
- A hover alone also fades the other series. The URL does not change. `Escape` does not clear
  the focus.

The choice binds the shared legend of `src/components/ui/chart`, every chart card that uses it,
and the URL contract of Side by Side.

## Decision

1. **A click on a legend entry focuses its series.** With no focus, the click focuses that series
   alone. With a focus, the click adds the series to the focus or takes it out. A focus that
   holds no series, or every series, clears itself.
2. **The other series fade to an opacity of 0.25.** Their marks, direct labels, and swatches fade.
   They keep their place, and the axes keep their range. A focused series draws above the faded
   ones.
3. **Each legend entry is a toggle button** with `aria-pressed`. A "Show all" link follows the
   legend while a focus holds. `Escape` on a legend entry clears the focus.
4. **A hover previews the focus.** On a device with a fine pointer, a hover on a legend entry or
   on a mark of the plot adds its series to the focus until the pointer leaves. With no focus, the
   hovered series alone keeps full color. A preview never changes the lasting focus or the URL.
   Keyboard focus on a legend entry previews it too. A touch shows no preview, because a tap
   opens the tooltip.
5. **The tooltip and the "Data" table keep every series.** The rows of a faded series take
   `muted-foreground`.
6. **On Side by Side, the focus lives in the URL** as the parameter `focus`, and applies to every
   chart and the table of the page. On another page, the focus holds for that chart card until
   the page reloads.

## Amendment 1: Show All Is a Button, and Faded Labels Keep Their Contrast

Date: 2026-12-05.

**Reason.** The review of ironcapitaleu/frontend#441 found two gaps. A chart card holds its focus
in state, not in a URL, so "Show all" has no target for a link, and a link with no target leaves
the tab order. A direct label is text, and at an opacity of 0.25 it falls far below the 4.5:1 that
ADR 0008 holds for text.

**Decision.**

1. "Show all" is a button.
2. The direct labels of a faded series take `muted-foreground` at full opacity. Their marks and
   swatches still fade to 0.25.
3. `Escape` clears the focus, so a keyboard user leaves a focus without a pointer. Artificial
   Analysis has no such key.

**Consequences.** A faded label stays readable. The faded lines carry less weight than their
labels.

## Amendment 2: A Bar Previews No Focus

Date: 2026-12-05.

**Reason.** The build of STA-780 found that decision 4 and
[ADR 0011](./0011-bar-tooltip-names-one-bar.md) disagree on a bar chart. The pointer on a bar
fades the other bars to 0.4 by ADR 0011. A preview from that bar would fade the bars of the other
series to 0.25 at the same time, so the two fades stack, and the story `HoverOneBar` of
`PeriodBarChart` fails.

**Decision.**

1. On a bar chart, the pointer on a bar fades the other bars as ADR 0011 says, and previews no
   focus. A hover on a legend entry still previews.
2. On a line chart, decision 4 holds: the nearest line within 12 px of the pointer previews its
   series.

**Consequences.** A bar chart has one hover fade, not two. A reader previews a bar series from the
legend only.

## Options Considered

- **A, fade the other series from a toggle in the legend, with a hover preview (chosen).** The
  reader keeps the context of the whole chart and sees where the focused series sit in it. A
  focus that adds no data needs no new load and no new axis. The preview shows the effect of a
  click before the click.
- **B, hide the other series and rescale the axes.** This is the default legend click of Recharts.
  A small series fills the plot, but the reader loses the scale against the others, and the axis
  jumps on each click. On Side by Side, a hidden company also breaks the rule that the chips name
  every line on the chart.
- **C, A without the hover preview.** The lead first chose it, then asked for the preview. A
  pointer that crosses the legend makes the chart flicker, and the 150 ms fade of the design
  softens it.
- **D, no focus.** The reader removes companies to compare fewer. That loses the slots and the
  colors of the removed companies.

## Consequences

- The shared chart legend becomes interactive. Each chart that uses it gets the focus without
  code of its own.
- A shared link to Side by Side opens with the same focus. The page cleans `focus` as it cleans
  `companies`.
- A faded series at 0.25 holds less than 3:1 against the page. It is context, not a reading
  target, and the tooltip and the table still give its values in full.
- The legend entry is a button, so the legend joins the tab order.
- A pointer that crosses the legend or the plot fades the chart in and out.

## Open Questions

- The small charts of Side by Side carry no legend. The chips act as their legend, so a click on
  a chip sets the focus too. A review of the build can ask for another control.
- The opacity of 0.25 comes from Artificial Analysis. A check of the faded lines in the dark theme
  can ask for another value.

## Sources

- [Artificial Analysis](https://artificialanalysis.ai) (accessed 2026-12-05): the legend, the
  opacity of 0.25, the hover preview, and the URL that stays the same.
- The form answers of the project lead in the session of 2026-12-05: scope, URL, and click only.
- The messages of the project lead later in that session: the hover preview, on the legend and on
  the marks.
