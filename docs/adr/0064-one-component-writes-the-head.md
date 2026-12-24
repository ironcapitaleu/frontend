# ADR 0064: One Component Writes the Head of Every Page

| Field | Value |
| ----- | ----- |
| Date | 2026-12-24 |
| Decided by | The agent of STA-1033 |
| Ticket | [STA-1033](https://linear.app/state-machine/issue/STA-1033), accessed 2026-12-24 |

## Context

Each page needs a title, a description, a canonical link, and a rule that says whether a search
engine can list it. In this document, these four parts are the head. The choice binds every page
and every later route.

Two pages can be on the screen at once. While the logo travels between the home page and another
page, `PageStage` keeps the page that the visitor left mounted.

A company page has several addresses. Each of its tickers and its CIK open the same page (ADR 0018).

## Assumptions

- The head of a page follows from its address and the list of companies alone. A page that needs
  other data for its title makes this false.

## Decision

1. **One component in the frame of the page writes the head.** It reads the address of the visitor.
   A page never sets its own title.
2. **One table holds the texts of all fixed pages, and one function builds the head of a company
   page.** A test compares the table with the route table.
3. **Every address of a company names one canonical address on `https://arkadic.com`.** It uses the
   first valid ticker, or the CIK if there is none. It leaves out the query.
4. **A private page and an address without a page carry `noindex`.**

## Options Considered

| Option | Heads during the travel of the logo | Check that every route has a title |
| ------ | ----------------------------------- | ---------------------------------- |
| **One component in the frame (chosen)** | One | A unit test reads one table |
| A `<title>` element in each page | Two `<title>` elements in the document | Each page needs its own test |
| A library for the head | Not measured | Each page needs its own test |

- With a `<title>` in each page, the order of the two elements decides the title. That order does
  not follow the address if the visitor turns back during the travel.
- The chosen option needs no rule for which of two pages wins, and it adds no dependency.
- A function without React builds the head, so code outside the browser can use it too.

## Consequences

- A new page needs an entry in the table, or a test fails.
- Search engines store the canonical addresses. A change of the company address needs a redirect.
- The head exists only after JavaScript runs. A crawler that runs no JavaScript gets the title
  "Arkadic" of the HTML file.

## Open Questions

- STA-1037 decides how a crawler without JavaScript gets the head.
- STA-795 can change the address of a company page, and with it the canonical address.

## Sources

- The two mounted pages: `src/components/PageStage.tsx` at commit `14d4b39`.
- The route table: `src/App.tsx` at commit `14d4b39`.
- Two `<title>` elements in the document: a render of two components with a `<title>` each, in
  Vitest with jsdom and `react-dom` 19.3.1 on 2026-12-24. The document held both elements, and
  `document.title` gave the one that rendered last.
