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

## Amendment 1: The Host Names the Company and the Code of Its Page

Date: 2027-01-01. Decided by the agent of STA-1221.

**Reason.** A company page loaded the app, the code of the page, the list of companies, and the
company file one after the other. The app needed the list, 209 KB compressed, only to find the CIK
of one ticker. The function of the company pages knows this CIK
([ADR 0069](0069-a-function-answers-the-company-pages.md)).

**Decision.**

1. The HTML of a company page links to each code file of the page with `modulepreload`. The build finds
   the files in the manifest of Vite.
2. The function writes the symbol and the CIK into the meta tag `arkadic-company`. The app then loads
   the company file without the list. At the first address, the list loads after the
   company file.
3. The HTML does not link to the company file. Such a link hands the address of the data to each program
   that reads the HTML, and the file is small, so the gain is small.

**Consequences.** The largest part of the page of Apple shows after 6.0 s, and after 7.2 s before both
changes, measured as in "Options Considered". The 7.2 s come from a second run of the build with one file,
so they differ from the 7.1 s there. The company file is there after 4.0 s. The rest is the
time to draw every chart of the page. Without the function, such as in `npm run dev`, the app finds the CIK
in the list as before.

## Amendment 2: The Charts on the Screen Draw First

Date: 2027-01-02. Decided by the agent of STA-1221.

**Reason.** A company page drew all of its charts before it showed. On a simulated slow phone, the
largest part of the page of Apple showed after 6.0 s, measured on 2027-01-01.

**Decision.** A chart on the screen draws with the page. The other charts draw right after that, one at a
time. A chart that the visitor scrolls to goes first, and a print draws every chart at once.

**Option not taken.** A chart draws only when the visitor scrolls near it. A fast scroll then shows
empty charts, and the search of the browser does not find the text of a chart that did not draw yet.
With the chosen order, every chart draws soon after the page shows.

**Consequences.** The largest part shows after 4.5 s, measured on 2027-01-02 as in "Options
Considered". A chart needs a frame with a fixed height. A chart without `ChartContainer`, such as
`FlowChart`, has no turn and draws at once.

## Amendment 3: The Sign-In Loads Only for a Visitor Who Needs It

Date: 2027-01-01. Decided by the agent of STA-1221.

**Reason.** The client of Supabase, 57 KB compressed, was in the first file. Most visitors have no
account, and production has no accounts today.

**Decision.**

1. The client of Supabase loads when the browser stores a session, when another tab stores one, when the
   address carries the answer of an OAuth provider, or when the visitor signs in. For every other visitor
   the app knows without the client that nobody is signed in.
2. A site without accounts never loads it.

**Consequences.** The first file has 216 KB compressed, and 273 KB before, from the output of `vite build`
on 2027-01-01. The app reads the storage key of Supabase, so a new key must change in
`src/lib/auth/supabaseSession.ts` only. The first step of a sign-in waits for the client. A signed-in
visitor waits for one more file before the app knows the user. The app reads the answer of a provider only
in the form `#access_token`, the default of the client.

## Amendment 4: The First View Loads Only What It Shows

Date: 2027-01-02. Decided by the agent of STA-1221. The owner set the goal on 2027-01-02: "continue until the
apple page is under 2.5 s".

**Reason.** A company page loaded the code of all its tabs, of the charts, of each menu, and of the
feedback panel before it showed anything. That is 490 KB compressed with the first file, from the output
of `vite build` on 2027-01-02.

**Decision.**

1. Code that the first view does not show loads later, through `pageOnDemand`. A tab loads its code when the
   visitor opens it. Overview is part of the page, because most visitors open it first.
2. The text and the numbers of a page show before its charts. Recharts loads next to them.
3. A menu, a note, a tooltip, a toast, or a panel loads at the first use of the page. Its button is there
   from the start, looks the same, and passes the first press on.
4. The first use of the page loads the rest, as Decision 3 of this ADR says for pages.

**Options not taken.** A lighter chart library changes the look of every chart. A page that the server renders
in full is a different architecture, and STA-1221 leaves it out.

**Consequences.** In a prototype with all four points, the largest part of the page of Apple shows after
2.3 s. The phone is the simulated one of "Options Considered", over HTTP/2, with five loads on 2027-01-02.
A point can take more than one pull request.

The HTML links to the code of the page with Overview only. The code of another tab loads next to the
company file. In four loads on the same phone, `/companies/AAPL/financials` shows its largest part after 3.8 s.
Before the change, it took 4.0 s. A link to the code of the tab in the HTML brought no gain, so
there is none. If a visitor presses a tab before its code is there, the old tab stays until the code
arrives. After a release, a tab of an old document can show the error page.

A direct import of one of these modules puts its code back into the first view without an error. The
manifest of the build does not show it, because the module keeps a file of its own. For the tabs, a unit
test reads the imports of the app and fails on a direct one.

## Amendment 5: A Small Script Requests the Company File Before the App Starts

Date: 2027-01-02. Decided by the agent of STA-1221.

**Reason.** The browser requested the company file only after the app ran. Amendment 1 put no link to the
file into the HTML, because such a link hands out the address and the gain was small. Once the charts
load after the text, the wait for this file is a large part of what is left.

**Decision.** The HTML of a company page ends with a script of less than 1 KB. It reads the CIK from the meta tag
`arkadic-company` and requests the company file. The app later gets the same answer, so the file loads
once. The address of the file stays out of the HTML, as Decision 3 of Amendment 1 says.

**Consequences.** In a prototype that also loads the charts after the text, the largest part of the page of
Apple shows about 0.2 s earlier. The phone is the simulated one of "Options Considered", over HTTP/2, on
2027-01-02. Without the later charts, the gain is smaller. If the script fails, the app requests the file as
before.

The script shares the code that reads the meta tag with the app. The build writes this code into a file of
its own, and every page of the site loads it. The file has 306 bytes, or 242 compressed, from the output
of `vite build` on 2027-01-02.

## Amendment 6: The Name of the Company Shows Before the Code of the Tab

Date: 2027-01-02. Decided by the agent of STA-1221. The owner agreed to the change for the Financials tab
on 2027-01-02.

**Reason.** On the address of a tab other than Overview, nothing showed until the code of the tab was there,
because Decision 2 puts no `Suspense` around a page. The list of companies loaded at the same time and
took bandwidth from that code. The Financials tab also asked for `layouts.json` only after its code ran.

**Decision.**

1. A `Suspense` stands around the panel of a company tab. The name and the tab strip show first, with the
   mark below them. Decision 2 still holds for the pages.
2. The early script of Amendment 5 also requests `layouts.json` on the addresses of the Financials tab.
3. `DocumentHead` does not load the list of companies while the head of the host or the company file names
   the company. This replaces the last sentence of Decision 2 in Amendment 1. It also replaces what
   [ADR 0064](0064-one-component-writes-the-head.md) and [ADR 0069](0069-a-function-answers-the-company-pages.md)
   say about the head of the first page: it now stays until the visitor opens another address.

**Consequences.** Measured on the simulated phone of "Options Considered", over HTTP/2, with three loads on
2027-01-02.

| Tab of Apple | Name, before | Name, after | Content, before | Content, after |
| ------------ | ------------ | ----------- | --------------- | -------------- |
| Financials | 2.96 s | 2.14 s | 3.58 s | 3.06 s |
| Segments | 3.16 s | 2.15 s | 3.16 s | 2.90 s |
| Shareholder returns | 3.07 s | 2.10 s | 3.07 s | 2.48 s |
| Capital structure | 2.91 s | 2.03 s | 2.91 s | 2.63 s |
| Filings | 2.23 s | 2.01 s | 2.23 s | 2.37 s |

The largest part of Financials shows after 2.16 s, and after 2.99 s before. Part of the gain comes from the
code of the period menu, which no longer loads with a tab. The content of Filings shows 0.14 s later.
React 19 keeps the mark for 300 ms before it shows the content (`FALLBACK_THROTTLE_MS` in the code of
`react-dom`), and the code of Filings is small and arrives sooner. Overview does not change.

A change of tab is a transition of React, so the old tab stays until the code of the new one is there, as
before.

## Amendment 7: CI Fails If a Page Gets Slow

Date: 2027-01-02. Decided by the agent of STA-1221. The owner asked for the test: "just make sure you put
this performance work into regression tests inside CI", and "should be separate, like a performance test".

**Reason.** One direct import can undo this ADR, and the build says nothing. The sign-in is the largest such
case, because arkadic.com gets it back when the accounts open.

**Decision.**

1. A CI job of its own runs `npm run check:page-speed`, and the branch rulesets depend on it through `ci`.
2. A size test limits the code that loads before a page shows: 164 KB for the home page and 213 KB for a
   company page. It measures the output of `vite build` with the accounts on, after gzip. On 2027-01-02, the
   pages have 160.3 KB and 209.1 KB.
3. A load test limits the time until the largest part of a page shows on the simulated phone of "Options
   Considered". The limit is 2.5 s for the home page, for the overview of Apple, and for its Financials tab.
   On 2027-01-02, the machine of CI measured 2.0 s, 2.1 s, and 2.0 s.
   On the Financials tab, the largest part is the name of the company. So the test also limits the time
   until the income statement is there, to 3.7 s. On 2027-01-02, three runs of CI measured 2.7 s to 3.1 s.
4. One simulated phone stands for a computer too. A computer loads the same code over a faster connection.
5. The size test and the unit test `firstView.test.ts` read one list of the modules that load later,
   `src/lib/pages/laterModules.json`.

**Consequences.** Amendment 4 says that the manifest does not show a direct import. The sizes do. If the
code of a module moves into the page, its own file shrinks to about 0.1 KB, and the test finds that. The
size test does not check the toasts and `tooltip.tsx`, because the build gives them no file under their
own name. `firstView.test.ts` checks them.

The load test does not see a slow chart, a slow host, or a slow company file. It also does not see text
that fades in late, such as the name on the home page with a long delay, because Chromium does not
report that text as the largest part. A machine of CI that is much slower than today can fail the load
test.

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
