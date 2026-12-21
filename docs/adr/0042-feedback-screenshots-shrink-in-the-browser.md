# ADR 0042: Feedback Screenshots Shrink in the Browser

| Field | Value |
| ----- | ----- |
| Date | 2026-12-21 |
| Decided by | The owner, in the chat: screenshots that a visitor pastes or attaches. Claude, within its task: where a large screenshot shrinks, its size and its format |
| Ticket | None |

## Context

The feedback panel takes up to 6 screenshots per report. The `/api/feedback` function refuses a
screenshot over 2 MB (`MAX_SCREENSHOT_BYTES`), and a request over 6 × 2 MB plus 256 KB. These caps
keep each report small for the function and for the storage of Linear. Cloudflare accepts a
request body of up to 100 MB on the Free plan, so its body limit does not set the cap. A screenshot of a high-density screen,
such as the full window of a Mac with a Retina display, is a PNG of 2880 × 1800 pixels or more.
A PNG of a busy page at that size is often several megabytes. Without a change, the panel refuses
the most common screenshot.

## Decision

1. **The browser shrinks a screenshot over 2 MB before it joins the draft.** It scales the image
   so that its longer side is at most 2560 pixels, and saves it as a WebP image of quality 0.85.
2. **Where the browser cannot encode WebP, it saves a JPEG image of quality 0.85.** Safari hands
   back a PNG for a WebP request, and a PNG of that size can stay over the limit.
3. **A screenshot that fits stays as the visitor gave it.** A screenshot that still does not fit
   after the shrink is refused, and the panel asks the visitor to crop it.
4. **The limit of the function stays at 2 MB.** The function does no image work.

## Options Considered

| Option | Retina screenshots | Cost on the server | Detail kept |
| ------ | ------------------ | ------------------ | ----------- |
| **A (chosen): shrink in the browser** | Fit after the shrink | None | 2560 px, enough to read a number in a table |
| B: raise the limit of the function | Fit as they are | 6 × 6 MB or more per request, within the 100 MB body limit | Full |
| C: refuse and ask the visitor to crop | Refused | None | Full, after a crop |

- A keeps the function small and the request short, and the visitor does nothing.
- B moves the cost to every request and to the storage of Linear, for detail the team does not need.
- C turns the most common screenshot into an error.

## Consequences

- A shrunk screenshot loses detail above 2560 pixels and gains the artifacts of a lossy format.
- The shrink runs on the canvas of the browser, which jsdom lacks, so no unit test runs it. A
  check on the preview in Chrome and in Safari covers it.
- The send waits until every image has shrunk, so no image misses its report.

## Assumptions

- Safari's `canvas.toBlob` hands back a PNG for a WebP request. This is not checked here. The code
  checks the type it gets back, so a browser that encodes WebP keeps the WebP image.
- A screenshot scaled to 2560 pixels on its longer side fits in 2 MB as WebP or JPEG at quality
  0.85. "Open Questions" says how this gets checked.
- Cloudflare accepts a request body of up to 100 MB on the Free plan.

## Open Questions

- The claim that a shrunk Retina screenshot fits in 2 MB rests on the sizes of WebP and JPEG at
  quality 0.85, not on a measurement of this app. The reports in Linear will show the sizes. If
  the panel refuses many screenshots, lower the quality or the size.

## Sources

- `src/lib/feedback/server/handleFeedback.ts` and `src/lib/feedback/report.ts` at commit
  `c1d628c`: the limits of the function.
- ([Workers limits, "Request body size"](https://developers.cloudflare.com/workers/platform/limits/),
  accessed 2026-12-21): 100 MB on the Free and Pro plans.
