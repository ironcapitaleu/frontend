# Arkadic Frontend

A modern React + Vite application for Arkadic's investment partnership website (arkadic.com).

## Features

- **Timeless-meets-modern Design Language** - A classical foundation (serif
  display type, black-on-white, restrained palette) reinterpreted with modern
  app craft (elegant motion, an accent spark); see [DESIGN.md](./DESIGN.md)
- **Stock Screener** - Filter and sort companies by the fundamentals of their filings
- **Company Search** - Find a company by name, ticker, or CIK from the home page or the screener
- **Companies from A to Z** - Browse each active company with a ticker at `/companies`
- **Responsive Design** - Optimized for all device sizes
- **TypeScript** - Full type safety and better developer experience

## Tech Stack

- **React 19** with TypeScript
- **Vite** for build tooling and development server
- **React Router** for client-side routing
- **Tailwind CSS v4** with design tokens defined in `src/index.css`
- **shadcn / @base-ui** component primitives, catalogued in Storybook
- **Cloudflare Pages** deployment ready

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Installation

1. Clone the repository:

   ```bash
   git clone <repository-url>
   cd frontend
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start development server:

   ```bash
   npm run dev
   ```

4. Build for production:

   ```bash
   npm run build
   ```

### Development

The application uses an editorial, print-inspired design language built on
Tailwind CSS v4, with all design tokens defined in `src/index.css`. See
[DESIGN.md](./DESIGN.md) for the full design language, [AGENTS.md](./AGENTS.md)
for layout and CSS methodology, [DOCUMENTATION.md](./DOCUMENTATION.md) for the
documentation conventions, and [TESTING.md](./TESTING.md) for the frontend
testing doctrine. In short:

- Classical serif display type (Playfair Display) with Inter for UI text
- Restrained, low-chroma `oklch` color palette with class-based dark mode
- Hairline borders for separation; shadows reserved for floating surfaces
- Small, tactile interactions and content-aware height animations

### Sign-In Against the Local Supabase Stack

The sign-in page at `/login` has no password. A visitor continues with Google,
with GitHub, or with an email. The email gets one mail with a 6-digit code and a
link to `/auth/confirm`. The same form signs in a known email and creates the
account for a new email.

A signed-in user finds the account page at `/account/profile`. A signed-out
visitor who opens it goes to `/login` and returns after the sign-in. The tab at
`/account/api-keys` creates, lists, and revokes API keys through the Arkadic API
at `VITE_API_URL`. The tab at `/account/usage` shows the API calls of the last 30
days, the calls per API key, and the limits of the plan. Without this variable, the site hides both tabs.
With a new key, the tab of the API keys also shows the command that connects
Claude Code to the MCP server, at the path `/mcp` of the same address.
[ADR 0061](./docs/adr/0061-reading-needs-no-account.md) says what needs a
sign-in, [ADR 0062](./docs/adr/0062-account-area-under-account.md) says where a
screen of the account lives, and
[ADR 0063](./docs/adr/0063-return-path-in-the-router-state.md) says how a visitor
returns.

An app that signs in through Supabase Auth, such as Claude, sends its user to
`/oauth/consent?authorization_id=…`. The page shows the name and the host of the
app, and the user allows or refuses the access.
[ADR 0085](./docs/adr/0085-an-app-gets-access-at-a-web-address.md) says which
addresses the page opens. The page needs the OAuth server of Supabase Auth to be
on, and the path `/oauth/consent` in its settings.

Keep the OAuth server off until both of these tickets are done. Before that, the token of an app can
do more than the page says:

- ([STA-1165](https://linear.app/state-machine/issue/STA-1165), accessed 2026-12-28) limits what the
  token can do in the Arkadic API.
- ([STA-1169](https://linear.app/state-machine/issue/STA-1169), accessed 2026-12-28) limits what the
  token can do to the account in Supabase Auth.

The backend repository `arkad` runs Supabase locally, with a mail viewer. Its
README section "Local Supabase Stack" starts the stack. Then:

1. Copy `.env.example` to `.env.local`. Git ignores `.env.local`.
2. Set `VITE_SUPABASE_ANON_KEY` to the publishable key that `supabase status`
   prints in the `arkad` repository.
3. Start the app with `npm run dev -- --host 127.0.0.1 --port 3000`. The link in
   the mail points to this address.
4. Open <http://127.0.0.1:3000/login>. Read the mail at <http://127.0.0.1:54324>.

Google and GitHub need OAuth apps in the Supabase config. Without them, only
their buttons fail.

`scripts/check-sign-in.mjs` checks the sign-up and the sign-in in a headless
browser. It reads each mail through the JSON API of the mail viewer. CI starts
no Supabase, so run the check by hand while the app runs:

```bash
node scripts/check-sign-in.mjs
```

### Deployment

This application is configured for Cloudflare Pages deployment:

- Build command: `npm run build`
- Publish directory: `dist`
- `VITE_ACCOUNTS=off` builds the site without accounts. The header then shows no "Sign in", and the
  sign-in and account pages lead to the home page. `wrangler.toml` sets it for production
- Cloudflare Web Analytics counts the visits to arkadic.com. A setting in the Cloudflare dashboard adds
  its script, so no file of this repository does. If you change the setting, also change
  `src/pages/public/PrivacyPage.tsx`, which says what the script records.
  [ADR 0083](./docs/adr/0083-cloudflare-counts-the-visits.md) says why
- `scripts/public-pages.mjs`, a step of the build, writes a file for each page of the sitemap, such
  as `about.html`. The file holds the title and the text of the page, so a crawler reads both without
  JavaScript. A visitor with JavaScript never sees this copy of the text. The file of the home page
  also holds the structured data of the site. The file of `/companies` holds a link to each company
  of `sitemap-companies.xml`. `npm run dev` does not write the files
- `public/_redirects` holds the rules of every other route of `src/App.tsx`. The route answers with
  `app.html`, the HTML of the app without the text of a page, and the status 200. Each address with a
  slash at the end leads to the one without it. `src/redirects.test.ts` fails if a route has no rules
- The build also writes `404.html`, the same HTML as `app.html`. Any other address answers with
  this file and the status 404, and the app shows its "not found" page
  ([Serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/),
  accessed 2026-12-24). [ADR 0067](./docs/adr/0067-one-redirect-rule-per-route.md)
  says why
- `functions/companies/[[path]].ts` answers the company pages with `app-company.html`. The build
  writes this file. It is `app.html` with a link to each code file that the company page needs for
  Overview. The browser loads these files next to the first file. The function also writes the CIK of
  the company into a meta tag, so the app does not wait for `companies.json`. A small script of the page
  (`src/companyAhead.ts`) reads the tag too. It requests the company file before the app starts, and on
  Financials also `layouts.json`. The app gets the same answers. The function adds the title, the
  description, the canonical link, the link preview, and the structured data of the company to the
  HTML of the app. The name keeps the case of the filing, such as `Apple Inc.`. The function also
  writes the component `CompanySummary` into the body: the name, and a
  sample of the main figures of the tab. Overview and Filings get the key figures of the last fiscal
  year and the newest filings. The summary also links to the six tabs. A crawler reads all of it
  without JavaScript, and a visitor with JavaScript never sees the summary. An unknown company or tab
  answers 404. If the head fails, the page opens without any of these parts. If only the summary
  fails, the page keeps the rest. If the company file fails, the title also names the tab in general
  words. Each failure writes a line `company_page_failure` to the log.
  Above the CPU limit of Cloudflare, the visitor gets Error 1102, and the log has no such line.
  Set the project to "Fail open" under Settings > Runtime. Above the daily requests of Cloudflare,
  the page then opens without any of these parts
  ([Routing](https://developers.cloudflare.com/pages/functions/routing/), accessed 2026-12-25).
  [ADR 0069](./docs/adr/0069-a-function-answers-the-company-pages.md) says why. `npm run dev`
  does not run the function. Use `npm run build && npx wrangler pages dev`
- `public/robots.txt` refuses seven names that stand for the training of AI models:
  `GPTBot`, `ClaudeBot`, `CCBot`, `meta-externalagent`, `Applebot-Extended`, `Bytespider`, and
  `ElevenlabsCrawler`. It also refuses four crawlers of companies that sell SEO data: `AhrefsBot`,
  `SemrushBot`, `MJ12bot`, and `DotBot`. It refuses `SofyaBot` too, because its company sells the content
  of web pages to AI apps. It allows every other crawler. It names both sitemaps: `sitemap.xml`
  with the fixed pages, and `sitemap-companies.xml` with the company pages.
- `public/_headers` sends `X-Robots-Tag: noindex` on `arkadic.dev` and on every
  `pages.dev` host. The header asks search engines to list only `arkadic.com`
  ([Headers](https://developers.cloudflare.com/pages/configuration/headers/),
  accessed 2026-12-25).
  The file also removes `Access-Control-Allow-Origin` from every answer except the font of the
  emails. So a browser does not let other websites read the pages and the data files. A script on a
  server can still download them. The file also keeps every page out of the frames of other websites.

### Search Engines and AI Tools

This table names each part that a search engine or an AI tool reads, its source, and the ADR that
says why. "Deployment" above says how most parts work.

| Part | Source | Decision |
| ---- | ------ | -------- |
| Title, description, and canonical link of each page, and `noindex` for a page that stays out of search | `src/lib/head/pageHead.ts` | [ADR 0064](./docs/adr/0064-one-component-writes-the-head.md) |
| Link preview | `index.html`, `src/lib/head/server/headHtml.ts` | [ADR 0064](./docs/adr/0064-one-component-writes-the-head.md), Amendments 1 to 3 |
| Structured data (schema.org) of the home page and the company pages | `src/lib/head/server/structuredData.ts` | None |
| Text of the public pages, written by the build | `scripts/public-pages.mjs` | [ADR 0067](./docs/adr/0067-one-redirect-rule-per-route.md), Amendment 2 |
| Text of the company pages, written for each request | `functions/companies/[[path]].ts` | [ADR 0069](./docs/adr/0069-a-function-answers-the-company-pages.md) |
| How many figures the HTML of a company page shows | `src/components/company/TabFigures.logic.ts` | [ADR 0080](./docs/adr/0080-the-html-shows-a-sample-of-the-data.md) |
| Status 404 for an address without a page | `404.html` from `scripts/public-pages.mjs`, `functions/companies/[[path]].ts` | [ADR 0067](./docs/adr/0067-one-redirect-rule-per-route.md) |
| Link to each company page, at `/companies` | `src/pages/public/CompaniesPage.tsx`, `scripts/gold-files/listedFile.mjs` | [ADR 0084](./docs/adr/0084-one-page-links-every-company.md) |
| Address of a company page | `src/lib/company/search.ts` | [ADR 0018](./docs/adr/0018-company-page-by-cik.md) |
| Lists of the pages | `public/sitemap.xml`, `scripts/gold-files/sitemap.mjs` | None |
| Notice to Bing about changed pages, every three hours | `.github/workflows/index-now.yaml`, `scripts/index-now/` | [ADR 0074](./docs/adr/0074-a-scheduled-job-tells-indexnow.md) |
| Which crawlers can read the site | `public/robots.txt`, and a firewall rule in Cloudflare for `ElevenlabsCrawler` and `SofyaBot` | [ADR 0072](./docs/adr/0072-every-crawler-can-read-arkadic-com.md), Amendments 2, 3, and 5 |
| Which websites can read the files in a browser | `public/_headers` | [ADR 0072](./docs/adr/0072-every-crawler-can-read-arkadic-com.md), Amendment 1 |
| Which host belongs in search | `public/_headers` | [ADR 0073](./docs/adr/0073-only-arkadic-com-belongs-in-search.md) |

### Gold Files

The site serves the gold files of `arkad` at `/data/companies.json`,
`/data/screener.json`, `/data/companies/<cik>.json`, and
`/data/layouts.json`. Before `vite build`,
`npm run build` runs `scripts/gold-files/fetch.mjs`, which writes the files to
`public/data/`. Git ignores that folder. The step picks the source by
`CF_PAGES_BRANCH`, the branch that Cloudflare Pages builds:

| Branch | Source | On a failed download or check |
| ------ | ------ | ----------------------------- |
| `main` and `dev` | The latest release in the bucket of development | The build fails, and Pages keeps the last good deployment |
| A preview branch | The latest release in the bucket of development | The step copies the fixtures |
| None, a local or CI build | The fixtures | Not applicable |

The step reads the pointer `latest.json`, downloads the archive it names, and
checks the SHA-256 of the archive and the schema version of the pointer and of
each file. Company files and `screener.json` can have schema version 2, 3, or 4.
`companies.json` must have version 2. `layouts.json` must have
version 1. It lists the rows of the statements for each industry template. The
Financials tab needs it. The fixtures in `scripts/gold-files/fixtures/` are a copy of
`gold/fixtures/` of `arkad`.

Then `fetch.mjs` moves the section `provenance` of each company file into
`/data/facts/<n>.json`. So a page downloads the filed facts only when a reader
opens them or saves a chart that names its filings. `<n>` is the CIK
modulo 2,000. A facts file holds the sections of its
companies by CIK, and the company file names it in `provenance_path`. If a section
names no value, the step drops it. If the parser of the page rejects a section, the
section stays in its company file. If the sitemap lists that company, the sitemap step
logs it
([ADR 0081](./docs/adr/0081-the-filed-facts-load-on-a-click.md)).

Last, `fetch.mjs` writes `/data/listed-companies.json` for the page `/companies`. The file holds the
active companies with a ticker, each with its CIK, its name, and the ticker of its address, in the
schema of `companies.json`.

After `vite build`, `scripts/gold-files/sitemap.mjs` writes `dist/sitemap-companies.xml`. The file
lists each active company with a ticker, at the address with its first valid ticker. It also lists
each tab of the company whose HTML shows figures of its own. Filings shows the same text as Overview
in the HTML, so the sitemap leaves it out. The balance sheet and the cash flow have pages of their own.
The sitemap lists them only for the 100 companies of a test
(`scripts/gold-files/statementTest.mjs`, [ADR 0088](docs/adr/0088-each-statement-has-an-address.md)). `lastmod` holds the filing date of the newest report of
the company. The site shows a report only after the next build, so the date can be earlier than the
change of the page. A `screener.json` of schema
version 2, such as the fixture, has no filing date, so its addresses carry no `lastmod`.
`sitemap.mjs` fails the build in these cases:

- The file holds no address, or more than 50,000. A company takes five addresses at
  most, and seven in the test.
- The app can read no company file. If it cannot read some of them, the sitemap lists these companies
  at Overview alone, and the log names each one.
- `screener.json` has a schema version later than 2, and no column `active` or no column
  `latest_filed`.

Then `scripts/gold-files/listings.mjs` splits `companies.json` into the small files
`dist/data/listings/<n>.json`, so the function of the company pages finds a company without the
whole list. Last, `scripts/gold-files/count.mjs`
counts the files of `dist/` and fails the build above 20,000 files, the limit of
Cloudflare Pages. It also fails the build if `dist/app.html`, `dist/app-company.html`, `dist/404.html`, or the file of a page of the sitemap is missing. To build with the latest release of development, run
`CF_PAGES_BRANCH=dev npm run build`.

The daily run of `arkad` starts a build of `dev` only. A build of `main` takes
the latest gold release at that time. The workflow
`.github/workflows/production-data.yaml` compares the date of the data on both
sites three times a day. If arkadic.dev is newer, it starts a build of `main`
and waits for the new data on arkadic.com. It needs the deploy hook of `main` in
the GitHub secret `PRODUCTION_DEPLOY_HOOK_URL`. Without the secret, the workflow does nothing, and
arkadic.com gets new data only when a build of `main` runs, such as at a release
([ADR 0075](./docs/adr/0075-a-scheduled-job-updates-the-data-of-arkadic-com.md)).
After a rollback in Cloudflare Pages, turn this workflow off until `main` holds
the fix. Otherwise the next build puts the bad commit back.

If the gold files have a schema version or a kind of file that the commit does
not know, a build of `main` or `dev` fails. A preview copies the fixtures
instead. Before gold writes a new version or a new kind, release the support for
it to `main`. ADR 0109 of `arkad`,
Amendment 2, records why `main` reads the bucket of development.

`fileScreenerSource` in `src/lib/screener/` reads `/data/screener.json` behind
the `ScreenerSource` port and turns its columns into one `ScreenerRow` per
company. It reads schema versions 2, 3, and 4, and rejects any other version.
The screener page reads the port.

`fileCompanySource` in `src/lib/company/` reads `/data/companies.json` and
`/data/companies/<cik>.json` behind the `CompanySource` port. It resolves a
ticker or a CIK to a CIK through `companies.json` and parses the company file
into sections. It reads schema versions 2, 3, and 4 of the company file. The company page reads the
port, the screener preview asks it whether a company has a page, and the home
search lists the companies of `companies.json` through it. `fileCompanySource` also reads
`/data/layouts.json` behind the `StatementLayoutSource` port, in schema version 1.
The Financials tab of the company page reads that port. `fileCompanySource` also
implements the `ValueOriginSource` port. It returns the filed facts of a company
from its company file, or from the facts file that `provenance_path` names. The tabs
Overview, Financials, Segments, Shareholder returns, and Capital structure read that port
when a reader opens the facts or saves a chart that names its filings.

### Code of a Page

The first file of the app holds the home page, the two pages for an error, and the parts that every
page shares. Every other page of `src/App.tsx` loads its own code through `pageOnDemand` when a
visitor opens it. After the first move, touch, click, or key press, `loadPagesAhead` loads the code of the
other pages in the background, so the next page opens without a wait. If the code of a page does not
load, the error page shows, and "Try again" loads the document again.
Each tab of the company page other than Overview also loads its own code through `pageOnDemand`, in
`src/pages/company/tabs/index.ts`. Import such a tab nowhere else, because a direct import puts its code
back into the first view. Until the code of a tab is there, the name of the company and the tab strip
show, with the mark below them.
The theme menu, the account menu, the period menu of a card on a company tab, and the note of the
Alpha tag load their code through `popupOnDemand`. Their buttons are there from the start. The feedback
panel and the toasts also load their code later.
The name of an icon button shows through `useNameTooltip`, and the facts of a figure through
`useFactsSheet`. Both load their code later.
Code that every page holds shows a toast through `loadToast`, in `src/components/ui/sonner/loadToast.ts`.
`src/lib/pages/firstView.test.ts` fails if the first view imports a module of `laterModules.json`
directly. The size test of `npm run check:page-speed` checks the same list on the build. Add each new
popup to this list.
The same test file also fails if a tab of the company page imports a closed
popup directly.
[ADR 0089](./docs/adr/0089-a-page-loads-its-own-code.md) says why.

### Project Structure

```bash
src/
├── components/        # Reusable UI components
│   ├── Layout.tsx    # Main layout wrapper
│   └── Header.tsx    # Navigation header
├── pages/            # Route-based page components
│   ├── HomePage.tsx       # Landing page
│   ├── StockScreener.tsx  # Stock filtering tool
│   ├── AboutPage.tsx      # Company information
│   └── ContactPage.tsx    # Contact form
├── App.tsx           # Main app component with routing
├── index.css         # Global styles and design system
└── main.tsx         # Application entry point
```

## Detailed Feature Overview

### Stock Screener

- Reads the latest fundamentals of each company from `screener.json` of the
  gold files
- The search opens a company page. Its last entry limits the table to the names
  and tickers that hold the text
- Filter by a range per figure, and sort by any number column
- A table on wider screens, and a list with four figures per company on a phone

### Company Search

- The search on the home page and on the screener finds a company by name, ticker, or CIK
- Field chips and the `ticker:`, `cik:`, and `name:` prefixes limit it to one field
- A match opens the company page

### Design System

The full design language is documented in [DESIGN.md](./DESIGN.md). Highlights:

- Four typographic roles: `font-classic` (Playfair display), `font-serif`
  (base headings), `font-sans-serif` (Inter UI text), `font-monospace` (data)
- Semantic color tokens (`bg-background`, `text-foreground`, `bg-primary`, …)
  with class-based dark mode — never hard-code colors in components
- Tactile button feedback (`.btn-tactile`) and content-aware height animations
  (`grid-template-rows`)
- Reusable primitives in `src/components/ui`, catalogued in Storybook
  (`npm run storybook`)

## License

Private - Arkadic Investment Partnership
