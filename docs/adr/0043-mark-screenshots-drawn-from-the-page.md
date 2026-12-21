# ADR 0043: Mark Screenshots Are Drawn From the Page

| Field | Value |
| ----- | ----- |
| Status | Accepted by the owner on 2026-12-21 ([STA-871 comment `08a6f445`](https://linear.app/state-machine/issue/STA-871#comment-08a6f445), accessed 2026-12-21) |
| Date | 2026-12-21 |
| Deciders | The owner, in the chat: each mark carries a cropped screenshot of the marked area. Claude, within its task: how the browser takes it, its size, and the limits of the function |
| Ticket | STA-871 |

## Context

In feedback mode a visitor clicks a value and says what they expected. A mark holds the page
path, the value, a CSS selector and a label. A selector belongs to the view of the moment. A
period of "10Y" or "Quarterly" moves the same cell, and a bar of a chart has no text. So the team
needs to see what the visitor saw. The owner chose a cropped screenshot per mark, taken when the
visitor marks it. The next step of STA-871 marks an area by a drag, and an area has no single
element, so it needs the same screenshot.

A web page cannot read the pixels of the screen without a prompt. So the browser has two ways to
take the screenshot: ask the visitor to share the screen, or draw the page again from a copy of
its elements.

The panel already takes up to 6 screenshots that the visitor adds (`MAX_CAPTURES`). A report holds
up to 10 marks (`MAX_MARKS`).

## Decision

1. **The browser draws the marked area again from the page, with `modern-screenshot`.** The
   library copies the elements into an SVG `foreignObject` and draws it on a canvas. It needs no
   permission and no prompt.
2. **The crop shows the mark and 160 × 90 CSS pixels of room around it, with an outline on the
   mark.** The crop stays inside the viewport. It draws the nearest ancestor that holds the whole
   crop, at the pixel density of the screen, at most 2, and with a longer side of at most 1600
   pixels. The drawn ancestor stays under 8 million pixels, as phone browsers give a blank canvas
   above about 16.7 million. It saves a WebP image, or a PNG image where the browser cannot
   encode WebP.
3. **The screenshot starts with the click and joins the draft in the background.** The visitor
   types the note while the browser draws. A send waits for a screenshot that is still on the way,
   for at most 10 seconds. After that the mark has no screenshot.
4. **The library loads on the first mark only.** It stays out of the main bundle.
5. **A mark screenshot is a capture of the report with an empty note.** A report holds up to
   `MAX_CAPTURES` screenshots that no mark points at, and one screenshot per mark. The function
   refuses a mark screenshot over 512 KB (`MAX_MARK_CAPTURE_BYTES`). The request limit grows by
   10 × 512 KB to 17.25 MB.
6. **A failed drawing leaves the mark without a screenshot.** The mark keeps its text.

## Options Considered

Measured on 2026-12-21 on `feat/feedback-area-marks` at `87442de` plus the change, with the dev
server and headless Chromium of Playwright, on the AAPL financials page, at 1440 × 900 and a pixel
ratio of 2.

| Option | Prompt | Added download | Time to a crop of a table cell | Size of the crop |
| ------ | ------ | -------------- | ------------------------------ | ---------------- |
| **A (chosen): `modern-screenshot` 4.7.0** | None | 8.5 KB gzip, on the first mark | 1.6 to 2.0 s, in the background | 15 KB WebP at 891 × 450 |
| B: `html2canvas` | None | About 45 KB gzip | Not measured | Not measured |
| C: screen share (`getDisplayMedia`) | A browser prompt on each visit | None | Not measured | Full screen, then a crop |
| D: no screenshot | None | None | None | None |

- A lets the browser lay out the copy, so the colours, fonts and SVG charts of the page draw as
  they are. It has no dependencies and an MIT licence.
- B lays out the page with its own engine. It does not read the `oklch()` colours that the theme
  of this site uses.
- C asks the visitor to share the screen. That is a large ask for one marked value, and a phone
  browser does not offer it.
- D leaves a mark on a chart, and a mark in another view, without a picture.

`html-to-image` does the same as A. It had a release on the day of this choice, and A had none for
eight months, so A was the calmer pick.

## Consequences

- Each mark shows its crop as a thumbnail in the panel, and the issue shows the crop in the
  section of the mark.
- The function uploads up to 16 files to Linear. Each upload takes two requests, so a report
  makes up to 34 subrequests, within the 50 of the Workers Free plan.
- The copy of the page takes about 1 s for a table of 500 elements on the test machine. A mark on
  a large section takes longer. The visitor does not wait for it, as it runs in the background.
- An image of another site on the page, which the browser does not let a canvas read, makes the
  drawing fail. The mark then has no screenshot.
- The Privacy Policy names the facts a report sends. It names the screenshots of marks as well
  (STA-870).

## Open Questions

- The time on a slow phone is not measured. If it passes a few seconds, the crop draws a smaller
  ancestor or a lower scale.

## Sources

- `npm view modern-screenshot@4.7.0`, read 2026-12-21: version 4.7.0, MIT, no dependencies, last
  change 2026-04-16.
- `npm view html-to-image`, read 2026-12-21: last change 2026-12-21.
- `npm run build` on the change, 2026-12-21: the chunk with `domToCanvas` is 8,515 bytes gzip, and
  the main bundle stays at 228.41 kB gzip.
- The debug log of `modern-screenshot` on the AAPL table, 2026-12-21: clone 1,049 ms, image to
  canvas 382 ms, 501 elements in the table.
