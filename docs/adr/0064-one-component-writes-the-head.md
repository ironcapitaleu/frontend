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
2. **One module holds the texts of all fixed pages, and one function builds the head of a company
   page.** A test compares the module with the route table.
3. **Every address of a company names one canonical address on `https://arkadic.com`.** It uses the
   first valid ticker, or the CIK if there is none. It leaves out the query.
4. **A private page and an address without a page carry `noindex`.**

## Amendment 1: A Function Also Writes the Head of a Company Page

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat |
| Ticket | [STA-1040](https://linear.app/state-machine/issue/STA-1040), accessed 2026-12-25 |

**Reason.** A reader without JavaScript got no head. The owner chose a function for the company
pages ([ADR 0069](0069-a-function-answers-the-company-pages.md)).

**Decision.** For a company page, a function also writes the head into the HTML. The component
still writes the head of every page in the browser. On the first page, it keeps the head
of the function until the list of companies loads.

**Consequences.** Both use `companyHead`. Only the function writes the link preview. All other
pages still get their head from JavaScript.

## Amendment 2: `index.html` Holds the Shared Tags of the Link Preview

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner, in the chat: the look of the image. The agent of STA-1042: the place of the tags |
| Ticket | [STA-1042](https://linear.app/state-machine/issue/STA-1042), accessed 2026-12-25 |

**Reason.** Only the company pages had a link preview, and it had no image.

**Decision.** `index.html` holds the tags of the link preview that every page shares: the site name,
the type, the image, the card type, and the title "Arkadic". For a company page, the function
replaces the title, and adds the description and the address.

**Consequences.** All pages share one image at `https://arkadic.com/link-preview.png`. A network can
keep an old image in its cache, so a new image needs a new file name. A chat shows the title
"Arkadic" for every page other than a company page.

## Amendment 3: The Build Also Writes the Head of a Public Page

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The agent of STA-1044, as part of the readable public pages that the owner approved in the chat |
| Ticket | [STA-1044](https://linear.app/state-machine/issue/STA-1044), accessed 2026-12-25 |

**Reason.** Without JavaScript, every public page had the title "Arkadic" and no description.

**Decision.** The build writes the head and the link preview of each public page into its file
([ADR 0067](0067-one-redirect-rule-per-route.md), Amendment 2). It uses `pageHead`, as the
component does, so the two cannot name different things.

**Consequences.** Only a private page and an unknown address outside `/companies/` still get their
head from JavaScript alone. If the function of the company pages fails, a company page does too. A chat shows
the title "Arkadic" for these pages only.

## Amendment 4: The Title of a Company Tab Also Depends on the Company File

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The owner approved the titles and the rule, in the chat. The agent of STA-1070: the way to load the file, the words for each case, and "Total Long-Term Debt" in place of the approved "Total Debt" |
| Ticket | [STA-1070](https://linear.app/state-machine/issue/STA-1070), accessed 2026-12-25 |

**Reason.** The assumption above no longer holds. A title now names figures, such as "Dividend and
Buyback History", and names only what the company has. Of a random sample of 200 companies plus
Apple, 71 report neither a dividend nor a buyback. The list of companies does not say this.

**Decision.** `companyHead` also takes the company file. The function already loads that file for
the summary. In the browser, the component loads it through the same source as the page, and the
source keeps the last file, so both share one request. Without the file, the title names the tab in
general words.

**Consequences.** After a visitor opens another company, the title shows the general words until the
file loads. The function and the browser build the same title from the same file. A list with these
facts from `arkad` can replace the file later, without a change of the titles.

## Options Considered

| Option | Heads during the travel of the logo | Check that every route has a title |
| ------ | ----------------------------------- | ---------------------------------- |
| **One component in the frame (chosen)** | One | A unit test reads one module |
| A `<title>` element in each page | Two `<title>` elements in the document | Each page needs its own test |
| A library for the head | Not measured | Each page needs its own test |

- With a `<title>` in each page, the order of the two elements decides the title. That order does
  not follow the address if the visitor turns back during the travel.
- The chosen option needs no rule for which of two pages wins, and it adds no dependency.
- A plain function builds the head, so code outside the browser can use it too.

## Consequences

- A new page needs an entry in the module, or a test fails.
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
