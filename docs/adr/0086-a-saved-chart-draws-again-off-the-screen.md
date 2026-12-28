# ADR 0086: A Saved Chart Draws Again Off the Screen

| Field | Value |
| ----- | ----- |
| Date | 2026-12-28 |
| Decided by | The owner, in the brief of STA-1168: the content of the image, the theme, the button, and an image that the browser makes. The owner, in the chat: the large mark over the chart. The agent of STA-1168: the separate drawing, the fixed width, and the fallback |
| Ticket | [STA-1168](https://linear.app/state-machine/issue/STA-1168), accessed 2026-12-28 |

## Context

A reader saves a segment chart as an image, and the image names Arkadic and the SEC filings behind
its numbers. The button shows while the card shows its table, so the chart is not on the page at the
click. A phone draws a chart about 350 pixels wide, which reads badly in a post. The first version
covers cards 3.1, 3.2, and 3.4 of the company page. The other cards can get the button later, and
they must use the same picture.

## Assumptions

- `modern-screenshot` draws the fonts, the colors, and the SVG charts of the page. The feedback mode
  uses it too ([ADR 0043](./0043-mark-screenshots-drawn-from-the-page.md)). Checked here with
  Chromium only. A Safari that draws another font, or no chart, shows this to be false.
- Recharts draws the ticks of its axis only after it knows the width of its box. The code waits for
  the first tick. A version that draws the ticks earlier shows this to be false.

## Decision

1. **The picture is its own component, `ChartImage`, in its own React root off the screen.**
   `drawPng` renders it, waits for the chart and the fonts, and gives it to `modern-screenshot`. A
   change of the page in the meantime does not change the image.
2. **The picture is 800 CSS pixels wide, and the image holds two pixels per CSS pixel.** The screen
   of the reader changes neither.
3. **The filed facts and the image library load on the click.** The image never leaves the browser.
4. **The foot claims only what the data proves.** `sourceLines` counts the filings behind the drawn
   values. If one value has no known filing, or the facts do not load, it writes "Source: SEC
   filings" and no count.
5. **Every saved chart carries the large mark of `ChartWatermark`.** A crop through the middle keeps
   a piece of it.

## Amendment 1: The Button Stands With the Chart

2026-12-28. Decided by the owner, in the chat: "would be more intuitive if the actual chart could be
exported directly when you see it".

- **Reason:** the button showed only while the card showed its table. A reader who sees the chart
  and wants an image of it does not look for the button behind "Data".
- **Decision:** "Save as image" shows with the chart, left of "Data", and stays there with the table.
- **Consequences:** the chart is on the page at the click only while the card shows it. Option A
  still holds for two reasons. It needs no chart on the page, so the button also works with the
  table. It also gives the same 800 pixel picture on a phone. Each card with the button has one
  more control in its header.
- **New fact:** the owner saved images in Safari and in Firefox on arkadic.dev, and reported that both
  "seem to work fine". This answers the open question below.

## Amendment 2: The Button Is a Download Icon at the Right End

2026-12-28. Decided by the owner, in the chat, from mockups of four icons: download, image with an
arrow, camera, and share.

- **Reason:** the other charts get the button in a later PR, and with its text it is too wide for
  the cards on Overview. In a trial at 1280 px, the titles of cards 1.4 and 1.5 of AAPL wrap. In the
  story `SwitchKeepsThePlace`, the caption of card 1.3 wraps only in the quarterly view, so the page
  moves by 13 px when the reader changes the view.
- **Decision:** the button shows the download icon without text, after "Data" and "Facts". A tooltip
  and the accessible name read "Save as image".
- **Consequences:** at 1280 px with a mouse, the button is 93 px narrower. On a phone and on each
  touch screen, the icon is 44 px wide, so the button saves 16 px less there. All controls stay on
  one line, also on a phone. A touch screen shows no tooltip, so there the icon alone says what the
  button does.

## Options Considered

Measured on 2026-12-28 with the dev server and headless Chromium, on card 3.1 of AAPL.

| Option | Width of the image | Chart on the page needed | Time from the click to the file |
| ------ | ------------------ | ------------------------ | ------------------------------- |
| **A (chosen): draw `ChartImage` off the screen** | 1600 pixels on each screen | No | 0.8 to 0.9 s |
| B: draw the card of the page | About 700 pixels on a phone, at two pixels per CSS pixel | Yes | Not measured |
| C: a server draws the image | Any | No | Not measured |

- A gives one picture for every reader, and the page does not move while the browser draws.
- B needs the chart view, but the button shows only with the table. The image also takes the buttons
  and the width of the phone.
- C sends the choice of the reader to a server, which the brief forbids.

## Consequences

- An image of card 3.1 has about 150 KB.
- The picture reads no React context of the page. A chart that needs one gets its values as props.
- Another card reuses `SaveImageButton`, `ChartImage`, and `drawPng`. It needs its own list of the
  filings behind its values for `sourceLines`.
- The address in the foot is the one of arkadic.com, also in an image from a preview.

## Open Questions

- Safari and Firefox are not checked. A report of a wrong image from one of them reopens decision 1.

## Sources

- Time and size: a Playwright script against the dev server, with the company file and the facts
  file of AAPL from arkadic.dev, on 2026-12-28.
- Content of the image: [STA-1168](https://linear.app/state-machine/issue/STA-1168), accessed
  2026-12-28.
