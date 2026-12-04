# Arkadic — Design Language

This document describes the design language of the Arkadic frontend — its
intent first, and how that intent shows up in the code. It is a companion to
[AGENTS.md](./AGENTS.md): where AGENTS.md covers **how to build** layouts (Grid
vs. Flexbox, spacing, responsive methodology), this document covers **what the
product should feel like** and how typography, color, shape, and motion carry
that feeling.

The single source of truth for the tokens is
[`src/index.css`](./src/index.css). If you change a token there, update this
document in the same pass.

> **Status: draft.** The product is early and nothing here is set in stone.
> This is the north star for taste and consistency, not a frozen spec — when a
> decision serves the character below better than what's written, make it and
> update this doc.

---

## 1. Character — the dual mandate

Arkadic is **timeless classics, reinterpreted for a modern age.** The whole
design language lives in the tension between two poles held in balance — never
one at the expense of the other.

**The classical pole — timeless.** The brand mark is a Greek temple: a few clean
columns, black on white. It is deliberate. It stands for the root of Western
civilization and the enduring standard of _timeless beauty, timeless standards_.
It also stands for the enduring virtues of the craft we practice: traditional
value investing — fiduciary duty, sound judgment, patience, "handshake-quality"
trust, understanding a business deeply before acting. This pole gives us
authority, restraint, and calm. Serif display type, black-on-white, generous
reading measures, quiet surfaces.

**The modern pole — of its time.** We are not a museum. Under the hood the
product is genuinely modern: a fast frontend, a modern backend, and fast
workflows. The surface should feel that way too — quick, crisp, intuitive,
elegant, alive. This is where the small sparks of modernity live: the flowing
gradient around the search bar, tactile feedback, precise motion, an app that
responds instantly.

**The synthesis.** Don't pick a side. A purely traditional design would read as a
legacy institution; a purely modern one would read as just another
machine-learning startup with no principles underneath. Arkadic is the
**best of both**: the timeless values of great investing, expressed through a
modern, trustworthy, elegant product. Classical foundation, modern spark.

Guiding adjectives: **timeless, modern, trustworthy, elegant, precise,
intuitive — classical at the root, modern in the execution.** The feeling to
evoke in the viewer is **trust, class, and competence.**

Practical rule of thumb: **classical carries our _voice and values_; modern
carries our _product and machinery_.** When the app is speaking about who we are
and what we believe (the About page, the masthead, statements of principle),
lean classical. When the app is doing work for the user (screener, search,
data, controls), lean modern. The two meet on every page — a serif title above a
crisp, fast tool.

---

## 2. Typography

Type is where the dual mandate is most visible: the **serif faces carry the
classical voice**, the **sans carries the modern product**. Four font roles are
defined as theme tokens in `@theme inline` and consumed through Tailwind
utilities (`font-serif`, `font-sans-serif`, `font-monospace`, `font-classic`).

| Token               | Stack (first choice)         | Pole      | Role                                                       |
| ------------------- | ---------------------------- | --------- | ---------------------------------------------------------- |
| `--font-classic`    | Playfair Display, Cormorant  | Classical | **Signature display face — our voice.** Hero statements of principle, brand titles. |
| `--font-serif`      | Times New Roman, Georgia     | Classical | Default heading face (`h1`–`h3` in the base layer).        |
| `--font-sans-serif` | Inter Variable               | Modern    | Body copy, UI text, controls, tables — the working product. |
| `--font-monospace`  | Roboto Mono Variable         | Modern    | Numeric/tabular data and code — precision and machinery.   |

`--font-cursive` and `--font-fantasy` are defined but reserved for rare
decorative use; they map to system fonts and are **not** part of the everyday
palette.

The variable webfonts (Inter, Playfair Display, Cormorant, Roboto Mono) are
loaded via `@fontsource-variable/*` imports at the top of `src/index.css`.

### Usage rules

- **Playfair Display (`font-classic`) is the brand voice — use it when we speak
  about who we are and what we believe.** This is the classical pole doing its
  job: statements of principle and values. It is used most deliberately on the
  About page (our philosophy and method) and belongs on hero statements and
  section headings across About, Privacy, Sitemap, Contact, and Login. Example
  from `AboutPage.tsx`:
  `className="font-classic text-5xl md:text-7xl font-medium leading-tight"`.
  Reserve it for voice — don't sprinkle it on working UI, where it dilutes the
  contrast that makes the classical moments feel significant.
- **The base layer** already sets `h1`→`font-serif text-36`, `h2`→`text-24`,
  `h3`→`text-18`, so plain headings render as classical serif without extra
  classes. Add `font-classic` when you want the Playfair display voice instead.
- **Body paragraphs** (`<p>`) are justified, capped at `65ch` measure with
  `line-height: 1.6` — a deliberate print-like reading column. Do not remove the
  measure cap on running prose.
- **Numbers and tickers** in the screener/tables should use `font-monospace`
  for column alignment.

### Type scales

Two scales coexist as tokens:

- A **semantic scale** (`text-xs` … `text-5xl`) tuned _small_ for dense data
  UI — note `text-base` is `12px`, not the usual `16px`.
- A **classic point-based scale** (`text-8` … `text-72`, 1pt ≈ 1px) for
  editorial layouts where explicit sizes read better than semantic steps.
  `text-18` is the effective body size; `text-36`/`text-24` are the heading
  sizes wired into the base layer.

---

## 3. Color

The palette is **Broadsheet**: warm ink on ivory paper, like a fine financial
paper, with **one ink-navy accent** used as a spark. The paper and the ink make
the product feel timeless and trustworthy. The accent makes it feel alive.
Restraint keeps the accent meaningful: the less often it appears, the more it
says. The dark theme is neutral near-black with no tint, and a periwinkle
accent. The [design canvas](https://claude.ai/artifact/HLhsvG3771mcrC5cTHhNcU)
shows the palette on a company page tab, the screener, and the comparison page,
in both themes. [ADR 0002](./docs/adr/0002-broadsheet-palette.md) records why
this palette won.

Colors are CSS custom properties in `oklch()`, exposed to Tailwind as
`--color-*` theme tokens. **Always style with the semantic tokens**
(`bg-background`, `text-foreground`, `text-muted-foreground`, `border-border`,
`bg-primary`, and so on). Never hard-code hex or raw `oklch()` in components,
so that light and dark theming keeps working.

| Semantic token | Light | Dark | Role |
| -------------- | ----- | ---- | ---- |
| `background` | ivory paper | near-black | Page surface. |
| `foreground` | warm black | off-white | Primary ink, and the ink of rules (§4). |
| `card` | same as `background` | same as `background` | Sections sit on the page, so a card has no fill of its own. |
| `popover` | a step toward white | a step toward grey | Floating surfaces: popovers, sheets, dialogs. |
| `primary` | ink navy (hue ≈ 257) | periwinkle (hue ≈ 276) | The accent. Primary actions, the active tab, focus rings, the selected row mark. |
| `secondary` / `muted` | warm grey-ivory | dark grey | Quiet fills: table stripes, inactive tracks. |
| `muted-foreground` | warm grey | mid grey | Secondary text. Reaches 4.5:1 on `background` and `muted`. |
| `accent` | a step darker than `muted` | a step lighter than `muted` | Hover fills and the selected table row. |
| `destructive` | red | red | Errors and dangerous actions. |
| `positive` / `negative` | green / red | green / red | Gains and losses in data. Not for UI state. Same lightness and chroma, so neither outweighs the other. |
| `border` / `input` / `ring` | warm hairline | dark hairline | Hairlines, field borders, focus rings. `ring` is the accent. |
| `chart-1` … `chart-5` | navy, ochre, teal, plum, olive | the same hues, stepped lighter | Data series, in this fixed order (see below). |
| `sidebar-*` | | | Sidebar variants of the tokens above. |

`bg-input-opaque` paints the `input` fill as an opaque layer over the page
background. Use it where an `input` surface sits on top of another fill, such
as the rejected side of a slider that fills to its end. The dark `--input` is
translucent, so plain `bg-input` there shows the fill underneath. It assumes
the page background behind it, so on a popover surface it does not match.

### Chart colors

The chart tokens name series.

- **Assign in order, never skip.** A chart with three series takes `chart-1`,
  `chart-2`, and `chart-3`. Each pair of neighbors in this order stays apart
  for protan and deutan readers, and each color reaches 3:1 on the page in
  both themes. A pair that skips a step is not checked. Side by Side (§9)
  holds its colors in slots and can skip a step
  ([ADR 0007](./docs/adr/0007-side-by-side-color-slots.md)).
- **Color follows the entity.** When the reader adds or removes a series,
  such as a company in a comparison, the others keep their colors. A filter
  never repaints the series that stay.
- **Five colors at most.** A sixth series and later fold into one group drawn
  in `chart-5`, or the chart splits into small multiples.
- **Emphasis is not a series.** To stress one bar of a single series, such as
  the latest year, draw it in `primary` and the rest in `chart-1`.
- **Text keeps the text inks.** Labels, values, and legends use `foreground`
  and `muted-foreground`, never a series color. A swatch beside the text
  carries the identity.
- **Check before you change.** `src/index.css.test.ts` checks both themes on
  every CI run. Neighbors stay ΔE 8 apart for protan and deutan readers and
  ΔE 15 apart for normal vision. Each chart color reaches 3:1 on `background`
  and `popover`. Each text ink reaches 4.5:1 on `background` and `muted`, and
  the inks of a table row also on `accent`, the fill of the selected row. To
  try a color before you edit the tokens, run the `dataviz` skill's palette
  validator.

### Theming

- Dark mode is class-based: the `.dark` class on an ancestor swaps the token
  values, driven by the `@custom-variant dark (&:is(.dark *))` declaration.
- The dark theme is chosen, not inverted. Its chart colors keep the light hues
  and order, stepped for the dark page.
- The palette is **low-chroma and restrained**. The accent marks emphasis,
  never decoration.

---

## 4. Shape & elevation

The page is composed like a printed page: **rules and whitespace separate,
boxes do not.**
[ADR 0003](./docs/adr/0003-broadsheet-composition.md) records why.

- **Radius** comes from one `--radius` base of `0.125rem` (2 px), so corners
  read as square without looking sharp. The scale (`--radius-sm` …
  `--radius-4xl`) multiplies the base, from half of it to three times it, so
  every step stays near square. Prefer the `rounded-*` utilities over pixel
  radii. Pills (`rounded-full`) stay for avatars and status dots only.
- **Rules, not boxes.** A section (`Card`) opens with a 2 px rule in
  `foreground` ink, with its serif title under the rule. A section has no fill
  and no side borders. A hairline in `border` divides lighter things, such as
  the tab strip from the content. `Separator` draws all three weights:
  `hairline`, `rule`, and `double`.
- **A double rule divides page regions,** such as two blocks of cards that
  answer different questions, or a page header from its body (the `bottom`
  divider of a `Section` band).
- **Elevation is quiet.** Only floating surfaces (popovers, sheets, dialogs)
  take the `popover` fill and a shadow. Inline content never casts a shadow.
- **Spacing.** 40 px between sections side by side, 48 px between page
  regions, 40 px page margins on a desktop.

---

## 5. Motion & interaction

Motion is **the modern pole's clearest voice.** A static page can look
classical on its own; it's response and movement that make the product feel
contemporary, fast, and alive — the visible edge of the modern machinery
underneath. The signature example is the flowing gradient around the
`SearchBar`: a small, elegant spark of modernity against an otherwise calm,
classical surface. That is the template for motion here — restrained,
purposeful, never decorative for its own sake. The named utilities live in
`src/index.css`:

| Utility                 | Purpose                                                              |
| ----------------------- | ------------------------------------------------------------------- |
| `.btn-tactile`          | Buttons lift on hover and depress on active — the house feedback.   |
| `.animate-shake-invalid`| Horizontal shake on invalid form input.                             |
| `.animate-gradient-flow`| Flowing gradient (the `SearchBar` glow border) — the signature spark.|
| `.mobile-menu`          | `grid-template-rows` collapse for the mobile nav.                   |

Follow the collapse/expand and mobile-nav conventions in AGENTS.md — animate
height via `grid-template-rows` (`0fr` → `1fr`), never `display` toggles or the
`max-height` trick.

> **Exploratory, not canonical:** `.animate-glow-once` and the `.glow-nav*`
> utilities (the `GlowNavBar`) were brought in to explore an effect and do **not**
> represent the current design language — the heavy "glow" look pulls toward the
> generic-startup pole, away from the classical restraint we hold. Treat them as
> experiments pending a decision, not house style; the `SearchBar` gradient is
> the one canonical modern spark. Don't reach for glow effects in new UI without
> running it through the design skill's reconcile-or-evolve check.

---

## 6. Components

Reusable primitives live in [`src/components/ui`](./src/components/ui) and are
built on **shadcn** + **@base-ui**, styled with Tailwind and
`class-variance-authority` variant files (e.g. `button/variants.ts`). Every
primitive ships a `*.stories.tsx` file — **Storybook is the living catalog** of
the design system:

```bash
npm run storybook
```

When building UI, compose these primitives rather than restyling raw elements,
and add a story for anything new.

### Atomic and composite components

Design at the right level of the tree. A component is either:

- **Atomic (primitive)** — it can't be broken down further (a button, an input,
  a badge). It stands alone in `ui/` and takes flexible props so any parent can
  arrange it.
- **Composite** — it arranges other components into something more
  coarse-grained (a search bar, a header). A **page is simply the largest
  composite**: a whole tree of sub-components.

Two consequences shape everything we build:

1. **Keep components flexible.** A component earns its place by being reusable
   beyond the one spot it was first needed. Give it the props that let a parent
   compose it, or that let a more specialized component narrow it (a
   specialization is just a composite that wraps and constrains a more generic
   component). Rigid, single-use components don't compose.
2. **Build composites bottom-up.** Decompose a composite into the smallest
   reusable sub-components its design implies; reuse what the catalog already
   has; build what's missing as its own atomic-or-composite component (with its
   own stories and tests), guided by the top-level design; then assemble upward.

The `design` skill walks this decomposition; the `component-scaffold` skill
generates each new piece with its full file set.

### Composition

- **Sections.** `Card` is a section: the 2 px ink rule, the serif title
  under it, and the content aligned with the rule, with no inner padding at
  the sides. A footer sits under a hairline. Sections side by side keep
  40 px apart.
- **Tables.** A 2 px ink rule above the header, a 1 px ink rule under it, and
  a 1 px ink rule closes the table. Rows alternate: every second body row
  takes the `muted` stripe, so the eye holds its row across a wide table.
  Rows have no hairlines between them. The header has no fill, and its labels
  are `muted-foreground` in semibold. Numbers are mono and right-aligned. A
  row under the pointer and a selected row take the `accent` fill, and a
  selected row also takes a 2 px `primary` mark at its start
  (`data-state="selected"`). Rows are opaque, so a sticky first column takes
  `bg-inherit` and keeps the row's fill.

> **Target state.** The rules for tabs, buttons, chips, switches, and charts
> below are the target of STA-703. Audit the controls against them once it
> lands.

- **Tabs.** Plain text on the page, with a hairline under the strip. The
  active tab is `foreground` ink in semibold with a 2 px `primary` underline.
  No pill and no track fill.
- **Buttons.** The primary action of a view is a solid `primary` fill. Other
  buttons are outlined in ink or `border`, with no fill. All carry
  `.btn-tactile`.
- **Presets and filter chips.** Outlined in `muted-foreground` at the 2 px
  radius. The active preset is inverted (`bg-foreground text-background`),
  not accented. A removable chip carries its swatch when it names a series.
- **Switches and toggle groups.** The on state is `primary`, the off track
  is `input`.
- **Charts.** A legend above the plot for two or more series, and direct
  labels at the line ends for up to five. Grid lines are `border` hairlines,
  axis text is `muted-foreground` in mono.

---

## 7. The Screener

> **Target state.** This section records the approved screener redesign
> (Linear epic P-STA-8). The shipped page reaches it through the PR stack that
> starts at STA-199. Audit the live page against this section once that stack
> lands.

The screener is the product's main working surface, so the modern pole leads.
The masthead title is the one classical moment on the page. The company
preview repeats it once: the company's name is its serif title, because the
sheet speaks about one company as a whole. The reference
mockup is the
[screener design canvas](https://claude.ai/artifact/8YXQqfS71dsioyMn4jvXfr).

The page has these regions, from top to bottom:

1. **Masthead.** "The Screener" in `font-classic`, one line of muted copy, and
   the `SearchBar`.
2. **Strategy presets.** One row of preset buttons. The active preset is inverted
   (`bg-foreground text-background`), not accented.
3. **Filter rail and results.** On a desktop (1024 px and wider), a 256 px
   filter rail sits left of the results. Below 1024 px, the rail moves into a
   sheet behind a "Filters" button.
4. **Results.** A count and removable filter chips, a strip of medians for the
   result set, then the table. Below 768 px, the table becomes a list of cards.
5. **Company preview.** A side sheet that opens on a selected row.

Rules for the screener:

- **The accent appears in one place.** The selected part of each filter
  histogram uses `primary`. The selected row carries a thin `primary` mark.
  Nothing else on the page is accented.
- **Numbers are mono and right-aligned.** A missing value is a dimmed `—`.
- **Gains and losses use `positive` and `negative`.** A flat value (0.0%) is
  neutral. Never use raw Tailwind colors such as `emerald-500`. This rule is
  documentation only for now, because the `SearchBar` gradient still uses raw
  colors. STA-210 migrates it and adds a CI gate.
- **Flags are outlined, not colored.** A marker such as "Near Low" uses the
  outline badge in `foreground` ink. It stands out by its border, and the
  accent stays reserved for the histograms.
- **Rules separate, shadows float.** The table and the summary strip follow
  the table rules of §6. Only the preview sheet casts a shadow.
- **Column groups carry meaning.** The table groups its columns under
  Valuation, Balance sheet, Shareholder yield, and Price.
- **The preview never links to a missing page.** For a company without a
  company page, the footer shows the "Open company page" button disabled, with
  "Company page coming soon" below it in `muted-foreground`. §8 names the
  source of that answer.

---

## 8. The Company Page

> **Target state.** This section records the decided rules for the company
> page (Linear epic P-STA-10 "Company Page"). The routes, the page states,
> the masthead and the tab strip are built. The masthead's Export button
> shows on Overview, where it opens the print dialog. The source card is built as
> `SourceCard`, and each tab ticket makes its figures open it. The card of
> region 3 is built as `CompanyCard` in a `CompanyCardGrid`, and the sources
> index of region 4 as `SourcesIndex`. `TAB_PANELS` in
> `src/pages/company/tabs/index.ts` maps each tab to its panel, one file for
> each tab. Each panel shows an empty state until its tab ticket fills it. Audit the live page against this section
> once the epic's Page Shell milestone lands. The layout below records
> Version 5 of the
> [company page design canvas](https://claude.ai/artifact/CwP59tuPZtXasw8dg7vpco),
> which the user approved on 2026-09-24. The made-up figures for Meridian
> Semiconductor (MRDN) stay on the canvas. The epic covers US companies that
> file with the SEC. Pages for companies that report elsewhere are a later
> decision. The printed summary takes two pages on both A4 and Letter, as
> "Print Summary" below records with its measurements.

The company page is part of the product machinery, so the modern pole leads.
The company name in the masthead is in `font-classic`, like the name in the
screener's company preview. The name speaks about the company as a whole, so it
takes the classical voice. The card titles are serif and numbered, such as
"1.2 Ten Years at a Glance". The first number is the tab's row in the table
below. The second number counts the cards inside that tab, as the shared layout
below defines.

Overview is the landing tab. Each of the seven tabs has its own URL. The order
of the table is the order of the tab strip. A change to that order is a design
change, because it renumbers every card title.

| Tab                 | URL                                |
| ------------------- | ---------------------------------- |
| Overview            | `/companies/:symbol`               |
| Financials          | `/companies/:symbol/financials`    |
| Valuation           | `/companies/:symbol/valuation`     |
| Shareholder returns | `/companies/:symbol/returns`       |
| Relationships       | `/companies/:symbol/relationships` |
| Management          | `/companies/:symbol/management`    |
| Filings             | `/companies/:symbol/filings`       |

The "Open company page" link in the screener's company preview opens Overview.
`hasCompanyPage(symbol)` in `src/lib/company/sampleCompanies.ts` tells the
screener which companies have a page. The sample adapter asks the same module
before it serves a ticker, so the two cannot disagree, and the screener never
imports the gateway. Today only MRDN has a page. The screener sample derives
its MRDN row from the company sample, so the row and the page show the same
figures. Company pages are routes with a parameter, so the sitemap does not
list them: `src/pages/company/` sits outside the sitemap's page discovery.
On a phone, the tab strip scrolls sideways.

Rules for the company page:

- **Fundamentals only.** The page shows past facts from filings. It never shows
  news, forecasts, analyst ratings, price targets, a fair value, community
  content, insider-sale alerts, or buy and sell calls. The page never presents
  one figure as the answer, such as "25.5% undervalued".
- **Figures follow §2 and §7.** They are mono, and a missing figure is a dimmed
  `—`. In a table column, figures are right-aligned.
- **Every figure is a claim that shows its own sources.** Hovering a figure
  previews its source card. A click or a tap pins the card: a popover on a
  desktop, a bottom sheet on a phone. For a reported figure, the card names the
  filing type, filing date, line label, and XBRL tag, and links to the filing.
  A document that reports no XBRL fact, such as a 13F information table, a
  Form 4 or a 10-K exhibit, names the line alone.
  A derived figure, such as a margin or a growth rate, shows its formula and
  the source of each input. A reader can trace any figure back to reported
  filing lines. With a keyboard, focus on a figure previews its card, `Enter`
  or `Space` pins it, and `Escape` closes it.
- **Charts and checks show sources at two levels.** Hovering, focusing, or
  tapping a point of a chart shows the sources of that point. A "Sources" chip
  on the chart shows the grouped sources behind the whole chart. A check shows
  the sources of every figure in its sentence.
- **Short or empty history shows as it is.** A company with fewer than ten
  fiscal years shows the years it has. A growth rate or a 10-year range needs at
  least two years, and otherwise shows a dimmed `—`. A card with no figures,
  such as dividends for a company that pays none, shows one line that says so.
- **Every chart has a "Data" button.** The button shows the same figures as a
  table.
- **Charts draw yearly data as bars or steps, never as smoothed curves.** Chart
  series use the `chart-1` … `chart-5` tokens.
- **The page groups its checks in five areas.** The areas are Balance sheet,
  Profitability, Valuation, Shareholder returns, and Consistency. Each area has
  an icon and a small ring that counts its met checks. There is no overall
  score and no snowflake chart.
- **A check shows its evidence.** Each check states its rule with the
  threshold, the company's figure, and the source. The figure sits inside the
  sentence, such as "Current assets ($197.4B) are 4.6 times current
  liabilities ($43.0B), at least the threshold of 1.5". Each check has one
  of three results: met, not met, or not enough data.
- **A check name carries no verdict.** The name states the rule and never
  judges the company. The page never shows a name such as "Notable Dividend"
  next to a red cross.
- **Export is a print stylesheet and CSV.** The print stylesheet formats the
  Overview tab as a one-page summary on A4 and Letter paper, in the Value Line
  style. The user saves the summary through the browser's "Save as PDF" option.
  Each financial statement table downloads as CSV. There is no server-side PDF.

The page reads its data through the `CompanyGateway` port (AGENTS.md
"Dependency Injection & Ports"). The types behind the port, the claims and
the checks are in
[`design/uml_class_diagram/company_data_model.md`](design/uml_class_diagram/company_data_model.md).
Until the backend adapter exists in a later epic, the sample adapter
`sampleCompanyGateway` serves made-up data for Meridian Semiconductor (MRDN).
It is a real adapter in the sense of AGENTS.md: production wires it, and its
data source is the sample files in the repository, as for the screener. The
named fakes (`always{Behaviour}CompanyGateway`) stay test-only.
`CompanyGatewayProvider` injects the adapter into `useCompany`.

A `:symbol` that `Ticker.parse` rejects renders the missing state, the same
state an unknown ticker reaches. The `:tab` segment matches without regard to
case. A segment in another spelling redirects, with `replace`, to the tab's own
URL: `/companies/:symbol/Financials` goes to `/companies/:symbol/financials`,
and `/companies/:symbol/overview` goes to `/companies/:symbol`. For a valid
`Ticker`, any other unknown tab renders the no-such-tab state. Its copy does
not blame the ticker, and it links to the company's Overview. For a valid
`Ticker` and a known tab, `useCompany` returns a loading, loaded, missing, or
failed state.

```mermaid
flowchart TD
    route["Route param :symbol"] --> parse["Ticker.parse"]
    parse -->|Ticker| hook["useCompany"]
    parse -.->|InvalidTicker| states["Page states"]
    provider["CompanyGatewayProvider"] -->|injects the adapter| hook
    hook -->|asks| port["CompanyGateway port"]
    sample["sampleCompanyGateway (sample adapter)"] -->|implements| port
    backend["Backend adapter (later epic)"] -.->|implements| port
    hook -->|"loading, missing, failed"| states["Page states"]
    hook -->|loaded| sections["Company sections"]
    sections --> checks["Check evaluation"]
    sections --> tabs["Seven tabs"]
    checks -->|results by area| tabs
```

### Shared Layout

The layout changes at two widths, the same widths as the screener in §7. A
desktop is 1024 px and wider. A phone is narrower than 768 px. Between the
two widths, the cards stack in one column and the rest of the desktop layout
holds. The approved mockup draws a 1440 px and a 390 px board only, so this
middle width follows the screener, not a drawing.

Below 1024 px, every table that does not fit its card scrolls sideways, and its
first column stays fixed. This rule holds on every tab and covers every table.

Every tab shares these regions, from top to bottom:

1. **Masthead.** The company name in `font-classic`, then the listings, sector,
   country, reporting currency, and fiscal year end. On the right sit the price
   with its change over one month, the 52-week range as a bar between its low
   and high, and the Export button.
2. **Tab strip.** The seven tabs sit in one row directly below the masthead,
   above a hairline.
3. **Cards.** Each tab shows its content in cards. Each card title is in
   `font-serif` and carries a number, such as "4.3 Buybacks Net of Shares
   Issued to Staff". The first number is the tab's row in the URL table. The
   second number is the card's position in the tab, read top to bottom and then
   left to right, so two cards side by side take consecutive numbers. A tab can
   carry controls above its cards, such as the switches on Financials. Controls
   are not a card and carry no number. A muted caption under the title names
   the period, the unit, and the filing. On a desktop, the cards fill a grid of
   two equal columns. A card takes one column or both. Each tab's list below
   numbers the rows of its layout, not its cards. A row that holds two cards
   side by side uses two card numbers. `CompanyCard` in
   `src/components/company/CompanyCard.tsx` draws one card, and
   `CompanyCardGrid` draws the grid.
4. **Sources index.** The last region of every tab is a collapsed index, "Where
   these numbers come from". It lists the filings behind the tab, with the
   date, the figures each filing feeds, and a link to the filing. It is an
   index, not the main place to find sources, because every figure shows its
   own. The Filings tab has no separate index, because its one card is the
   full list. `SourcesIndex` in `src/components/company/SourcesIndex.tsx`
   draws it from the tab's figure groups.

A test in `src/lib/company/tabs.test.ts` fails when the tab strip leaves the
order of the URL table. The type check fails when `COMPANY_TABS` in
`src/lib/company/tabs.ts` misses a `TabKey` or names one that does not exist.
The card numbers are documentation only
for now. Each tab ticket adds a story test that checks its card titles against
this section.


Rules for the shared layout:

- **The "Data" button sits in the card header, next to the "Sources" chip.**
  Both sit at the right of the card title. The "Data" button swaps the chart
  for a table of the same figures.
- **The source card opens next to its figure.** On a desktop, the card is a
  popover 400 px wide. It opens below the figure, or above the figure near the
  bottom of the page. On a phone, a tap opens the card as a bottom sheet, with
  a close button.

On a phone:

- The site navigation folds into a menu button, and a "← Screener" link
  replaces the breadcrumb.
- The masthead shows the first listing with a count of the others, such as
  "+2 listings", and drops the fiscal year end. The Export button shows its
  icon only.
- The cards stack in one column. The "Data" button sits above the "Sources"
  chip.

### Overview

Overview has these cards, from top to bottom:

1. **The Business.** What the company does, then its revenue split by segment
   and by region as two bars of shares.
2. **Ten Years at a Glance.** Small bar charts, one bar per fiscal year, for
   revenue, operating margin, free cash flow and diluted shares. Each shows its
   latest figure.
3. **Key Figures** and **Financial Position**, side by side on a desktop. Key
   Figures shows market cap, P/E, P/FCF, P/B, operating margin, return on
   equity, dividend yield and buyback yield. Each figure except market cap
   shows the sector median in muted ink. Financial Position draws assets
   against liabilities as side-by-side bars, short term and long term. The
   bars share one scale that holds zero, so a negative figure draws below the
   zero line, and a small figure keeps a least height.
4. **Checks by Area.** The five areas, each with its icon, its ring of met
   checks, and its checks. A legend names the three results. The ring counts
   met checks out of every check in its area, so a check with not enough data
   counts as not met there, and its own line says why. The shape of each
   result icon tells the results apart, not the positive and negative inks,
   which are for gains and losses in data. Under each check, a quiet line
   names the first two documents behind it and counts the rest.
5. **Who Owns It** and **Profile**, side by side on a desktop. Who Owns It
   shows the ownership split as a bar of shares, with a link to Relationships.
   Profile lists the founding year, headquarters, employees, chief executive
   with the year they started, auditor and website. A missing fact is a
   dimmed `—`.

Overview has no side column. On a desktop, the paired cards in rows 3 and 5
each take one column.

The ownership bar of Who Owns It is the bar of Ownership Split on
Relationships, built from the same shares, so the two cards always agree. Two
cases need a rule:

- **No public share.** The public holds what institutions and insiders do not.
  When the two hold more than the shares outstanding, or a count is missing,
  the public share has no value. It prints a dimmed `—` and draws no segment,
  never 0% and never a negative share.
- **Institutions above 100%.** 13F filings can count one share twice, for
  example when a fund lends a share that another fund reports. The label
  prints the true share, such as 105.0%, so the reader sees the double count.
  The segments shrink in step so the bar never overflows its track.

On a phone, the cards stack in the order above. The segment and region splits
stack. The small charts of Ten Years at a Glance sit two to a row instead of
four.

### Financials

Financials has a row of controls above its cards. The statement switch (Income
statement, Balance sheet, Cash flow) and the annual and quarterly switch sit
on the left. The unit and the "Download CSV" button sit on the right.

Financials has these cards, from top to bottom:

1. **Chart.** One bar chart per statement, with one group of bars per fiscal
   year. For the income statement, it draws revenue, net income and free
   cash flow. For the balance sheet, it draws total assets,
   total liabilities and equity. For cash flow, it draws operating cash flow,
   capital expenditure and share repurchases. The chart draws the fiscal
   years whatever the annual and quarterly switch says.
   The lines use `chart-1`, `chart-2` and `chart-3`. A reported zero draws
   a thin mark on the zero line, so it never reads as a missing year. Each
   bar's tap target is at least 24 × 24 px. This is an exception to the
   44 × 44 px rule in AGENTS.md "Navigation — Mobile Patterns": three
   44 px bars for each of ten years would make every chart scroll sideways
   on a desktop, so a bar keeps the 24 × 24 px minimum of WCAG 2.5.8
   instead. Below 1024 px, a chart that does not fit its card scrolls
   sideways, and the year labels scroll with their groups.
2. **Statement table.** The 10-year table of the selected statement, one
   column per fiscal year, and a last column for growth per year (CAGR) in
   the annual view. The growth rate spans the earliest and the latest year
   with a figure, so two years with figures are enough. Both figures must be
   above zero, or the cell shows the dimmed dash. Operating margin and net
   margin sit as muted rows under the line they divide, and read as a
   percent. A margin shows the dimmed dash when its line or revenue is
   missing, or revenue is not above zero. A margin row has no growth rate.
   The data has no gross profit line, so the table has no gross margin.

On a phone, the two switches become two select menus. The table shows the
newest years first. The "Download CSV" button moves below the table, at full
width.

### Valuation

Valuation has these cards, from top to bottom:

1. **Ratios Against Their Own Ten Years and the Sector.** P/E, P/FCF, P/B and
   EV/EBIT. Each ratio has two range bars: the company's own 10-year range with
   its median, and the sector's quartiles with its median. The current figure
   sits on both bars.
2. **Earnings Yield and FCF Yield Next to the 10-Year Treasury.** Bars for the
   three yields at each fiscal year end, and now.
3. **How the Ratios Are Built.** A table of each ratio with its formula, its
   inputs, and its current figure.

On a phone, the range bars stack under the ratio name, and the legend uses
shorter labels.

### Shareholder returns

"Shareholder returns" on the company page covers dividends, buybacks and share
count history. That scope is wider than the screener's "Shareholder yield"
column group in §7, so the different name is on purpose.

Shareholder returns has these cards, from top to bottom:

1. **Dividend per Share** and **Dividends Paid Against Free Cash Flow**, side
   by side on a desktop. The first draws the dividend per share declared for
   each fiscal year. The second draws dividends paid as a share of free cash
   flow.
2. **Buybacks Net of Shares Issued to Staff.** Shares bought back above zero,
   shares issued to staff below zero, and the net buyback, by fiscal year.
3. **Share Count Over Ten Years** and **Total Shareholder Yield**, side by side
   on a desktop. The first draws diluted shares by fiscal year. The second
   stacks dividend yield and net buyback yield by fiscal year.

On a phone, the cards stack in the order above.

### Relationships

Relationships has these cards, from top to bottom:

1. **Owned By: Largest Funds.** The largest funds from 13F filings, with their
   shares, their percent of the company, and the change against the quarter
   before.
2. **Owned By: Insiders** and **Ownership Split**, side by side on a desktop.
   The first lists officers and directors from their latest Form 4. The second
   shows institutions, insiders, and the public as a bar of shares.
3. **Owns: Subsidiaries** and **Owns: Stakes in Listed Companies**, side by
   side on a desktop. The first lists subsidiaries from 10-K Exhibit 21. The
   second lists the company's stakes in other listed companies from its own
   13F filing.

A company name in the stakes table links to the page of that company when
that page exists. Otherwise the name is plain text. Subsidiaries are not
listed, so they have no link.

On a phone, the cards stack in the order above.

### Management

Management has these cards, from top to bottom:

1. **Executives and Board.** The CEO, the other executives and the directors,
   with role, tenure in years, and independence. Data comes from the proxy
   statement (DEF 14A).
2. **CEO Pay by Year.** Pay stacked by salary, bonus, stock and other, from the
   summary compensation table of each year's DEF 14A.
3. **Pay Mix** and **Insider Holdings**, side by side on a desktop. The first
   shows the latest year's pay as a bar of shares. The second lists the shares
   each officer and director holds, from their latest Form 4.
4. **Insider Buying and Selling by Year.** Net shares bought above zero or sold
   below zero by officers and directors, from Form 4.

On a phone, the cards stack in the order above.

### Filings

Filings has one card:

1. **Filings We Read.** A row of filter chips by filing type, each with its
   count, above the list of filings, newest first. On a phone, the chips
   scroll sideways in one row. Each row of the list shows the type, the
   period, the filing date, the figures the filing feeds, and a link to SEC
   EDGAR.



### Print Summary

The print stylesheet turns Overview into a two-page summary. The printed page
holds more than Overview shows on screen: the ten-year table and the
shareholder-returns block. So the Overview route also loads the income, cash
flow and shareholder-returns figures that the printed page needs. The printed
page has these regions, from top to bottom:

1. **Masthead.** The Arkadic wordmark, the company name, the listings,
   sector, country and currency. On the right sit the price, the 52-week range,
   and the date of the closing price.
2. **Key figures.** One strip of the eight key figures. Each figure except
   market cap shows its sector median.
3. **The business** and **Checks by area**, side by side. The business takes
   one third of the width. It holds the company summary, the revenue split by
   segment, and bar charts of revenue and free cash flow by fiscal year.
   Checks by area takes two thirds and sets the five areas in two columns,
   with their rings and checks. A check prints without its line of sources,
   because the sources footer names the filings.
4. **Ten years of results.** A table of the main income, cash flow and share
   lines, one column per fiscal year: revenue, operating income, operating
   margin, net income, diluted EPS, operating cash flow, capital expenditure,
   free cash flow, dividends paid, share repurchases and diluted shares.
5. **Balance sheet**, **Shareholder returns** and **Ownership**, as three short
   blocks side by side. Balance sheet shows the assets and liabilities of
   Financial Position, short term and long term. Shareholder returns shows the
   latest dividend per share and the latest dividend declared, each a dimmed
   `—` until its section loads. Ownership draws the bar of Who Owns It, with
   its rules.
6. **Sources footer.** The filings behind the printed figures, one entry for
   each form, such as "10-K for FY2017 to FY2026 (10 filings)". It leaves out
   the sector medians and the Profile, which the paper does not show. Then the
   sample-data notice and the date generated. The page number, such as "Page 1
   of 2", sits at the foot of each page, in a margin box of the `@page` rule.
   Chrome and Edge print margin boxes from version 131. Firefox and Safari
   skip them and show their own page footer when the reader turns it on.

The printed page does not show the site navigation, the breadcrumb, the tab
strip, the Export button, the "Data" buttons, the "Sources" chips, the source
cards, or the sources index.

`PrintSummary` in `src/pages/company/PrintSummary.tsx` draws the six regions.
It is `hidden` on the screen, and the print stylesheet in `src/index.css`
shows it in place of Overview. It prints with the light tokens in either
theme, because paper is white. The stories in `PrintSummary.stories.tsx`
render it at print media on the printable area of A4 (703 × 1,032 px) and of
Letter (725 × 965 px), inside a 12 mm margin.

**Type floor.** No printed text is smaller than 7 pt, the floor for tables,
figures and labels. No printed paragraph is smaller than 8 pt, the floor for
prose. The print root size is 15px, so `text-xs`, the smallest size in use,
prints at 7 pt, and the body of the summary, `text-sm`, at 7.7 pt. A
paragraph prints at 8 pt and sets ragged right. The story
`PrintsAtTheTypeFloor` checks both floors.

**Fit.** The summary prints on two pages on both papers. Regions 1 to 3 fill
the first page, and region 4 starts the second with `break-before: page`.
One page is not possible at a readable size. At the earlier 12px root, the
body printed at 6.2 pt, and regions 1 to 3 alone took 993 px of the
summary's own height on both papers, more than the 965 px of a Letter page.
(The 1,032 px recorded before was the height of the A4 viewport, not of the
summary.) At the type floor the six regions take 1,265 px on A4 and 1,237 px
on Letter, more than one page of either. Measured on the summary's
`scrollHeight`, the pages take:

| Paper  | Page height | First page | Second page |
| ------ | ----------- | ---------- | ----------- |
| A4     | 1,032 px    | 844 px     | 421 px      |
| Letter | 965 px      | 815 px     | 422 px      |

The stories `PrintedOnA4` and `PrintedOnLetter` check that each page fits.

---

## 9. Side by Side

> **Target state.** This section records the Side by Side page that the lead
> approved on 2026-12-04 (Linear STA-706), drawn on the
> [design canvas](https://claude.ai/artifact/6LZs8WQ9nFFAK5q3vj5vJi)
> (accessed 2026-12-04) on the gold fixtures of six companies, in both themes.
> [ADR 0007](./docs/adr/0007-side-by-side-color-slots.md) records why the
> page holds its companies in five color slots. The page is not built yet. The
> build tickets of the MVP Integration epic build it.

Side by Side puts up to five companies on one chart and follows one figure over
the years. The page is product machinery, so the modern pole leads. The
masthead title is the one classical moment.

### URL

The page is public, at `/side-by-side`, and the sitemap lists it. The query
string holds the whole view, so a shared link opens the same chart with the
same colors.

| Parameter | Values | Default |
| --------- | ------ | ------- |
| `companies` | Up to five tickers, separated by commas, in slot order. An empty entry is a free slot. | None: the empty state |
| `metric` | `revenue`, `operating-income`, `net-income`, `capital-expenditures`, `free-cash-flow`, `operating-margin` | `revenue` |
| `period` | `annual`, `quarterly` | `annual` |
| `scale` | `linear`, `log` | `linear` |

For example, `/side-by-side?companies=AAPL,,NVDA&metric=free-cash-flow`
shows Apple in `chart-1` and NVIDIA in `chart-3`, with slot 2 free.

- **A ticker matches without regard to case,** against every ticker of a
  company in `companies.json`. The page then writes the main ticker of that
  company in upper case: `goog` becomes `GOOGL`.
- **The page cleans the URL with `replace`,** in this order. It writes the
  main tickers. It empties a second entry of the same company, so that slot
  is free and the slots after it keep their colors. It drops entries after the
  fifth and empty entries at the end. It leaves out each parameter at its
  default. An unknown value of `metric`, `period`, or `scale` falls back to
  the default.
- **A change of the view also uses `replace`.** Adding or removing a company,
  or picking a metric, period, or scale, leaves no history entry. Back leaves
  the page.
- **`scale=log` with `operating-margin`** draws a linear axis, because a margin
  can be 0 or less. The URL keeps the parameter, so the next amount metric
  opens on the log scale again.

### Data

The page reads two kinds of gold file
([`gold/DESIGN.md`](https://github.com/ironcapitaleu/arkad/blob/main/gold/DESIGN.md)
in `ironcapitaleu/arkad`, accessed 2026-12-04, defines their fields):

- `companies.json`, to resolve the tickers of the URL to CIKs and to name the
  chips before any company file arrives.
- `companies/{cik}.json`, one file per chosen company. A file with a
  `schema_version` that the reader does not know counts as a failed file.

The page reads through a port (AGENTS.md "Dependency Injection & Ports") and
needs only the `annual` and `quarterly` blocks of `financials`:

| Metric | Gold field |
| ------ | ---------- |
| Revenue | `lines.Revenue` |
| Operating income | `lines.OperatingIncome` |
| Net income | `lines.NetIncome` |
| Capital expenditures | `lines.CapitalExpenditures` |
| Free cash flow | `metrics.free_cash_flow` |
| Operating margin | `metrics.operating_margin` |

The table of region 7 also reads `metrics.revenue_growth`. The annual view
shows the fiscal years that end on or after 1 January ten years before the
year of `as_of`. The quarterly view shows the quarters that end on or after
1 January five years before that year. With `as_of` 2026-12-04, the annual
view starts in 2016 and the quarterly view in 2021.

The page compares amounts in one currency. A company file whose `currency`
differs from the currency of the loaded company in the lowest slot takes no
line. Its chip
reads "Reports in EUR", with its own currency.

### Regions

The page has these regions, from top to bottom:

1. **Masthead.** "Side by Side" in `font-classic`, and one line of muted copy.
2. **Companies.** One removable chip per held slot, in slot order. A chip
   carries the swatch of its slot, the ticker in mono, and the name. "+ Add a
   company" shows the count of held slots, such as "3 of 5", and opens a search over the
   names and tickers of `companies.json`. The search leaves out the companies
   already chosen. When no slot is free, the button turns off.
3. **Switches.** Two toggle groups (§6): Annual and Quarterly, then Linear and
   Log. The scale group hides for operating margin.
4. **Metric strip.** Six tabs (§6) in the order of the table under "Data".
5. **Main chart.** A section titled with the metric, with the unit and the
   range in its caption, and the "Data" button. One line per company. Under
   the plot, one muted line names the source: the 10-K and 10-Q filings of
   each company, through the gold files of `as_of`.
6. **Three small charts.** The first three of operating margin, net income,
   free cash flow, and revenue that are not the metric of the main chart, on a
   linear axis. They carry no legend and no direct labels, because the chips
   name the colors. The tooltip still names each company.
7. **Latest Fiscal Year.** After a double rule (§4), a table with one row per
   company in slot order. The columns are the end of the fiscal year, revenue,
   revenue growth, operating income, operating margin, net income, free cash
   flow, and capital expenditures. Each row shows the latest annual period of
   its own company. The company name links to its company page (§8).

### Rules for Side by Side

These rules hold for the charts of this page. Where they differ from the
chart rules of §3, §6, and §8, they win on this page: amounts draw as lines, the
slots can skip a color, and the small charts carry no legend.

- **Every metric draws as a line,** amounts too. Five companies over eleven
  years make 55 bars, which no reader can follow as five series.
- **The time axis is a date axis.** Ticks sit on 1 January and name the
  calendar year. Each point sits on the day its period ends, so NVIDIA's
  fiscal year that ends in January sits eleven months left of Amazon's year
  that ends in December. The page never moves a period to another year.
- **The tooltip shows one period per company:** the period whose end lies
  nearest the pointer, within half a period. A tie takes the earlier period.
  Each row names the end date of its period, such as "ended 2025-09-27".
- **The "Data" table has one column per calendar year** in which a fiscal year
  ends, or per calendar quarter in which a quarter ends. A row header names the
  company and the month its fiscal year ends, such as "NVIDIA, ends January".
- **The log scale shows amounts above 0 only.** Its ticks are 1, 2, and 5
  times a power of ten. A value of 0 or less breaks the line as a missing
  value does. One muted line under the plot names each company and period that
  the scale leaves out.
- **Colors follow the slot.** Slot 1 draws in `chart-1`, slot 5 in `chart-5`.
  A removed company frees its slot, and the other companies keep their colors.
  A new company takes the lowest free slot.
- **Five slots, five colors.** The page never shows a sixth company, so no
  series folds into a group.
- **Color never names a company alone.** The legend and the direct labels
  name every line of the main chart, and the tooltip names the lines of every
  chart.
- **Direct labels name the company** at the end of its line, at least 14 px
  apart. On a phone, a label is the ticker.

### Phone Layout

Below 768 px:

- The header shows the menu button (AGENTS.md "Navigation, Mobile Patterns").
- The chips and the two toggle groups wrap.
- The metric strip scrolls sideways, like the tab strip of the company page.
- The main chart takes the full width and 240 px of height.
- The three small charts stack in one column.
- The table scrolls sideways, and its first column stays fixed.

From 768 px, the desktop layout holds. The small charts sit in a grid of
`repeat(auto-fit, minmax(280px, 1fr))`, so they take three columns on a
desktop and fewer on a narrow window.

### States

- **Empty.** With no entry in the URL, the page shows "Choose the companies
  to compare", one line of muted copy, the search field, and a link to
  `?companies=AAPL,MSFT,GOOGL`. When every entry is an unknown ticker, the
  page shows the dashed chips above the same empty state.
- **Loading.** The chips show at once from `companies.json`, and each chip
  whose file is still loading reads "Loading". The chart shows its grid lines
  and the caption "Loading 2 of 3 companies", with `aria-busy`. The table rows
  show as `muted` bars. The chart draws once every file has loaded or failed,
  so the axis does not jump.
- **One company.** One line, with a direct label and no legend.
- **A failed file.** The chip keeps its slot and its color, reads "Could not
  load" in `destructive`, and offers "Retry". The other companies draw.
- **An unknown ticker.** A dashed chip reads "Unknown ticker" with the ticker
  in mono. The entry holds its slot and draws no line. A new company skips
  that slot. Removing the chip frees the slot and cleans the URL.
- **`companies.json` fails.** The page shows the failed state with "Retry" and
  no chips.
- **A missing value** breaks the line and never draws as 0. A company whose
  first value comes late starts its line late.

---

## 10. Quick reference for contributors

- **Hold the dual mandate:** classical foundation, modern spark. Ask of any
  screen — does it feel _timeless AND modern, trustworthy AND elegant_? If it's
  drifted to a legacy institution or to a generic ML startup, rebalance.
- **Classical carries voice/values; modern carries product/machinery.** Serif
  and black-on-white when we speak about who we are; crisp sans, fast motion,
  and the accent spark when the user is doing work.
- Style with **semantic tokens**, never raw colors — keep dark mode working.
- **Playfair (`font-classic`)** for statements of principle and brand display;
  serif base headings otherwise; **Inter** for UI; **Roboto Mono** for numbers.
- Keep running prose in a **justified, `65ch`, 1.6-leading** column.
- Buttons get **`.btn-tactile`**; animate height with **`grid-template-rows`**.
- Reach for a **shadcn/ui primitive** first; add a **Storybook story** for new
  ones.
- Change a token in `src/index.css` → update this document in the same commit.
