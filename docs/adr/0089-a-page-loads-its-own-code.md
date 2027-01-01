# ADR 0089: A Page Loads Its Own Code

| Field | Value |
| ----- | ----- |
| Date | 2027-01-01 |
| Decided by | The agent of STA-1221. The owner asked for a faster site on phones and on the desktop |
| Ticket | [STA-1221](https://linear.app/state-machine/issue/STA-1221) |

## Context

The build wrote the code of every page into one file of 545 KB, compressed. Each visitor loaded all
of it before the first page showed. On a phone, the largest part of the home page showed after 3.9 s
to 4.1 s in PageSpeed Insights on 2027-01-01. Google calls 2.5 s or less good.

The mark travels between the home page and another page
([ADR 0028](0028-apex-brand-mark.md), "Amendment 3"). The travel needs both pages on the screen in
one render. The choice binds every page of `src/App.tsx` and every test that renders the whole app.

## Assumptions

- The router changes the page inside a React transition. In a transition, React keeps the old page on
  the screen while the new one waits for its code.
- Most visitors start on one page, and many of them come from a search engine to a company page.
- A release gives a changed file a new name, and the old file can be gone.

## Decision

1. **Each page loads its own code when a visitor opens it.** The home page and the two pages for an
   error stay in the first file.
2. **A page waits without a fallback.** No `Suspense` stands around the pages. On a change of page,
   the old page stays until the new one is ready, and the travel of the mark then runs as before.
3. **The code of the other pages loads after the first use of the page,** such as a move of the
   pointer or a touch, and never before the code of the first page is there. The account pages are
   an exception: their frame shows first, and the code loads after the user lookup. A visitor who only
   reads the first page does not load it.
4. **A page whose code does not load shows the error page.** "Try again" loads the document again,
   because only a new document knows the new names of the files.

## Options Considered

Measured on 2027-01-01 with a local server and headless Chromium: 1.6 Mbit/s, 150 ms delay, a
processor four times slower, a window of 412 px. The two builds took turns. Each value is the median of
five loads for the home page, and of three for the others. "Largest part" is the time until the largest
part of the page shows.

| Option | First file, compressed | Home, largest part | Screener, largest part | Apple, largest part |
| ------ | ---------------------- | ------------------ | ---------------------- | ------------------- |
| One file (commit `256f28a`) | 545 KB | 4.4 s | 3.8 s | 7.1 s |
| **Each page loads its own code (chosen)** | 273 KB | 3.0 s | 2.7 s | 7.1 s |

Two forms of the chosen option lost:

- **`React.lazy` with a fallback:** around one page, the mark travels to an empty page, because the
  fallback does not wait for the code. Around all pages, the first load shows the footer under an empty
  page, and the footer then jumps. A `lazy` page
  also waits for one moment when its code is already there, so a test needs a wait in each case.
- **The code of the other pages right after the first page:** the load takes bandwidth from the data
  of the first page. PageSpeed also counts it as unused code.

## Consequences

- The home page and the screener show about 1 s earlier on a slow phone. Both stay above the
  goal of 2.5 s.
- A company page gains nothing. It loads the app, its code, the list of companies, and the
  company file one after the other. STA-1221 covers that in a second change.
- If a visitor opens another page before its code is there, the press has no visible effect until the
  code arrives. A second press on the same link during the wait adds a second entry to the history, so
  Back then needs two presses.
- The code of the other pages can still compete with the data of the first page, if the visitor uses
  the page before its data is there.
- A visitor with an old document can meet the error page after a release. One press loads the new one.
- A test that renders the whole app loads the pages first.

## Open Questions

- The client of Supabase, about 200 KB before compression, is still in the first file. If the first
  file must become smaller, it is the next part to move.

## Sources

- [STA-1221](https://linear.app/state-machine/issue/STA-1221), accessed 2027-01-01.
- [Core Web Vitals](https://developers.google.com/search/docs/appearance/core-web-vitals), accessed
  2027-01-01, for the goal of 2.5 s.
- `react-router` 8.5.5, `BrowserRouter` in `dist/development/lib/dom/lib.js`: it sets its state inside
  `startTransition`.
- The `vite build` output of commit `256f28a` and of this change, for the sizes.
