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

**The classical pole — timeless.** The brand mark is a temple reduced to its
apex: a roof over three pillars on two steps, in flat ink. It is deliberate. It stands for the root of Western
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

**The house example is Berkshire Hathaway.** Wherever the product shows an
example company, such as in a hint, a legend, a placeholder, or an empty state,
it names Berkshire Hathaway: the ticker `brk-b`, as SEC writes it, the CIK
`1067983`, or the name `berkshire`. Each example is written as a person types
it into the search. One place names another company: the worked example of the
About page takes a real figure of Apple back to its report.
[ADR 0032](./docs/adr/0032-berkshire-hathaway-house-example.md)
and its Amendment 1 record why.

### The brand mark

`Logo` (`src/components/ui/logo`) draws the mark and the name. Where a layout
places the two itself, as the home hero does, it uses `ApexMark` and
`Wordmark` from the same folder. `BrandLoader` (`src/components/ui/brand-loader`)
draws the loading motion. Use these wherever the brand appears, and never a
copy of the shape.

The apex mark is a roof over three pillars, standing on two steps. The middle
pillar is pointed. The tops of the outer pillars and the ends of the steps are
cut parallel to the roof. [ADR 0028](./docs/adr/0028-apex-brand-mark.md)
records why this shape won, its Amendment 1 why the mark and the name are
flat ink, and its Amendment 2 why a third color, stone, serves unknown backgrounds.

**Three colors.** The mark and the name are flat, and each place picks one of
three colors, the way a club has a home, an away and a third kit:

- **Ink on light,** warm black, and **paper on dark,** off-white. On a page of
  the site both come from the text color (`currentColor`), so the theme picks
  one. A caller tints them with a text color class, as the chart watermark does.
- **Stone,** a warm grey (`#857F79`, `oklch(0.60 0.012 70)`), where the
  background is not ours to know, such as an email signature. It holds about
  4:1 on white and on dark grey. A page of the site never uses it.

- **No disc, no tile** behind the mark on a page or in the browser tab. The
  favicon (`public/icon.svg`) is the flat mark in `foreground` of the browser
  theme. Only the app icon (`public/apple-touch-icon.png`) puts the white mark
  on a black tile.

**Arrangements.**

- **The mark alone,** with its steps.
- **The mark over the name,** without its steps: the name takes the place of
  the base.
- **The mark beside the name,** with its steps. The chart watermark uses it.
  The header shows the mark without the name at every width. The home hero,
  the sign-in panel, and the emails name the brand.

The name is Arkadic in `font-classic` (Playfair Display), weight 500, as typed:
a capital A, lower case after it, and no added letter spacing. It takes the ink
of the mark. There is no tagline.

**Size and space.** Clear space around the mark is three times the height of
the top step. The mark is at least 16 px wide, and the mark beside the name at
least 120 px wide.

**Status pages and charts.**

- **404:** the mark misses its middle pillar, because the page is not there.
  **Error:** the roof has slipped off the pillars, because something broke.
  Both use `StatusPage` (`src/components/status`). A page that throws while it
  renders shows the error page in place of the page, and the header and footer
  stay.
- **Chart watermark:** `ChartWatermark` puts a strip under a chart with the
  logo, the source and the link, and the mark beside the name large over the
  chart, in the text color at 9 % opacity on light and 13 % on dark. A crop
  through the middle of the chart keeps a piece of the mark. The image that
  "Save as image" saves (§3 "Charts") carries the same large mark.

- **Slides:** the layouts in `src/components/slides` are 16:9 frames that
  size their text in `cqw`, so a slide reads the same at any width. Slides are
  dark in every theme. A slide with long text is light, through the `.light`
  class, which restores the light tokens inside a dark ancestor and ends
  the `dark:` variant and the dark chart colors there. Like every page, a
  printed deck uses the light tokens on paper, so dark slides print light. The title
  slide uses the mark over the name, and content slides carry the small mark
  beside the name in the top corner.

- **Search result:** `public/search-icon.png` shows the mark alone, with its
  steps, in stone on a clear background, 96 by 96 px. Google does not list SVG
  as an icon format, and recommends more than 48 by 48 px
  ([Define a favicon](https://developers.google.com/search/docs/appearance/favicon-in-search),
  accessed 2026-12-25). `npm run brand:search-icon` draws it from the shape of
  the mark.

- **Link preview:** `public/link-preview.png` shows the mark beside the name,
  with its steps, paper on dark, 1200 by 630 px. It shows no figure.
  `npm run brand:link-preview` draws it from the shape of the mark.

**Motion.** The mark moves in four ways, and stays still when the visitor asks
for reduced motion:

- **Build-in,** once per visit, on the home page only. The steps draw out, the
  pillars rise, then the roof closes. `motion="build"` plays it on each mount,
  so the page limits it to once per visit.
- **Loading,** for page and section loaders. The pillars rise and fall one
  after another while the roof and steps pulse. Small inline waits use the
  `Spinner`.
- **Hover,** where the mark is a link. The roof lifts, the pillars grow, and
  the steps settle. On a touch screen the mark moves only while the finger is
  down, because a touch screen keeps the hover state after a tap.
- **Travel,** between the home page and every other page. The mark moves from the header to its
  place on the home page and grows, or the way back. §7 "The Travel To and From the Home Page" holds
  the rules.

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

Text fields (`input`, `textarea`) disable Inter's contextual alternates
(`font-variant-ligatures: no-contextual`). With them on, a glyph moves to suit the next one, so typed text
shifts while the visitor types. A trailing "@" sits higher, then drops when the
next letter follows. In a field, a colon between digits (`12:30`) and an arrow
(`->`) keep their default form.

### Usage rules

- **Playfair Display (`font-classic`) is the brand voice — use it when we speak
  about who we are and what we believe.** This is the classical pole doing its
  job: statements of principle and values. It is used most deliberately on the
  About page and belongs on hero statements and section headings across About,
  Privacy, Sitemap, Contact, and Login. An example is the statement at the top of
  `AboutPage.tsx`: a `Heading` with the variant `hero` (`font-classic text-5xl
  font-medium`), at `text-60` from 768 px. The sentence under it, and a
  statement that opens a section of the About page, are in `font-classic` too.
  A plain fact that opens a section, as in "What is still missing", is not.
  The facts and the running text of the page are in `font-sans-serif`, with a
  straight left edge and an open right one, because its short paragraphs leave
  wide gaps when justified.
  Reserve it for voice — don't sprinkle it on working UI, where it dilutes the
  contrast that makes the classical moments feel significant.
  The title of a working page, such as Account, and the title of an error state
  on the company page are in `font-classic` too. The section headings of a
  working page stay in `font-serif`.
- **The base layer** already sets `h1`→`font-serif text-36`, `h2`→`text-24`,
  `h3`→`text-18`, so plain headings render as classical serif without extra
  classes. Add `font-classic` when you want the Playfair display voice instead.
- **Body paragraphs** (`<p>`) are justified, capped at `65ch` measure with
  `line-height: 1.6` — a deliberate print-like reading column. Do not remove the
  measure cap on running prose.
- **Numbers and tickers** in the screener/tables should use `font-monospace`
  for column alignment.
- **A large number that stands alone** is in `font-sans-serif`, such as the
  company count above the screener table, the API calls on Account, the latest
  share count of card 4.1 on a company page, and the amount at the top of
  `ValueFactsSheet`. It needs no column alignment, and in
  the mono face its comma is as wide as a digit and splits the number.
  `tabular-nums` keeps the digits at one width while the count changes.

### Type scales

Two scales coexist as tokens:

- A **semantic scale** (`text-xs` … `text-5xl`) tuned _small_ for dense data
  UI. The root font size is 18 px, so `text-base` (0.75 rem) renders at 13.5 px and `text-xl` (1 rem) at
  18 px.
  **A text field is the exception on a phone and on each touch screen.** Below 768 px, or with a
  coarse pointer, it has `text-xl`. iOS Safari zooms in when a reader taps a field below 16 px.
  Otherwise a field has `text-sm`, and the name of a feedback mark has `text-base`. The
  `SearchBar` keeps `text-xl` at each width.
  [ADR 0058](./docs/adr/0058-text-fields-have-18-px-on-touch-screens.md) records why.
- A **classic point-based scale** (`text-8` … `text-72`) for editorial layouts where explicit
  sizes read better than semantic steps. Each name counts from a root of 16 px, so `text-18`
  renders at 20.25 px.
  `text-18` is the effective body size; `text-36`/`text-24` are the heading
  sizes wired into the base layer.

---

## 3. Color

The palette is **Broadsheet**: warm black ink on a near-neutral warm paper,
like a fine financial paper. **The accent is the ink itself.** A primary action
is a solid block of ink, the way the brand mark is (§1, "The brand mark"). The paper and the ink
make the product feel timeless and trustworthy. Motion and the data colors make
it feel alive. The dark theme is neutral near-black with no tint, and its
accent is the off-white ink. [ADR 0002](./docs/adr/0002-broadsheet-palette.md) records why this palette
won, and its Amendment 4 why the accent is ink.

Colors are CSS custom properties in `oklch()`, exposed to Tailwind as
`--color-*` theme tokens. **Always style with the semantic tokens**
(`bg-background`, `text-foreground`, `text-muted-foreground`, `border-border`,
`bg-primary`, and so on). Never hard-code hex or raw `oklch()` in components,
so that light and dark theming keeps working.

| Semantic token | Light | Dark | Role |
| -------------- | ----- | ---- | ---- |
| `background` | near-neutral warm paper | near-black | Page surface. |
| `foreground` | warm black | off-white | Primary ink, and the ink of rules (§4). |
| `card` | same as `background` | same as `background` | Sections sit on the page, so a card has no fill of its own. |
| `popover` | a step toward white | a step toward grey | Floating surfaces: popovers, sheets, dialogs. |
| `primary` | the ink of `foreground` | the ink of `foreground` | The accent. Primary actions, the active tab, focus rings, the selected row mark. [ADR 0002, Amendment 4](./docs/adr/0002-broadsheet-palette.md) records why. |
| `secondary` / `muted` | a step darker than the paper | dark grey | Quiet fills: inactive tracks, skeletons. |
| `stripe` | a step darker than `muted` | same as `muted` | Every second body row of a table. |
| `muted-foreground` | warm grey | mid grey | Secondary text. Reaches 4.5:1 on `background`, `muted`, `stripe`, and `accent`. |
| `accent` | a step darker than `stripe` | a step lighter than `muted` | Hover fills and the selected table row. |
| `destructive` | red | red | Errors and dangerous actions. |
| `warning` | dark yellow | yellow | The fill of a meter from 80% of its limit, and the sign of the notice on old figures. At the limit, the fill is `destructive`. Reaches 3:1 on `card` and `muted`, so never for text: a text in `foreground` names the warning. |
| `positive` / `negative` | green / red | green / red | Gains and losses in data. Not for UI state. Same lightness and chroma, so neither outweighs the other. |
| `feedback-data` / `feedback-bug` / `feedback-idea` | navy / red / dark yellow | navy / red / yellow | The icon of each kind of feedback, and the tint and border of the picked kind. Each reaches 3:1 on `popover`. Never for other UI. |
| `border` / `input` | warm hairline | dark hairline | Hairlines and field borders. |
| `ring` | the ink of `foreground` | the ink of `foreground` | Focus rings. |
| `chart-1` … `chart-5` | navy, teal, ochre, plum, olive | the same hues, stepped lighter | Data series, in this fixed order (see below). |
| `sidebar-*` | | | Sidebar variants of the tokens above. |
| `search-ring` / `search-flow-1` … `search-flow-3` | warm mid grey, with a flow of warm greys | neutral mid grey, with a flow of neutral greys | The `SearchBar` ring at rest and its flow on focus (§5). Every stop reaches 3:1 on the page. Never for other UI. |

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
  both themes. A pair that skips a step is checked only where a rule below
  names it. Side by Side (§9) holds its colors in slots and can skip a step
  ([ADR 0007](./docs/adr/0007-side-by-side-color-slots.md)), and so do the
  balance sheet sides (below).
- **Color follows the entity.** When the reader adds or removes a series,
  such as a company in a comparison, the others keep their colors. A filter
  never repaints the series that stay.
- **Five colors at most.** A chart with more than five series keeps the first
  four and folds the fifth and later into one group drawn in `chart-5`, or it
  splits into small multiples
  ([ADR 0016](./docs/adr/0016-fold-segments-past-four-into-other.md)).
- **Balance sheet sides keep one color.** The assets take `chart-1`, the
  liabilities `chart-4`, and the equity `chart-2` in cards 1.4, 2.3, 5.2
  and 5.3 ([ADR 0033](./docs/adr/0033-balance-sheet-side-colors.md)). The
  CI check measures the pairs these cards draw side by side. In card 2.3,
  the parts of an open side take shades of its color. In the bars of card
  5.2 and the ring of card 5.3, a part takes one color in both cards. The
  first part of a side takes the color of the side, and no part takes the
  color of another side. The CI check measures each pair of parts that
  touch.
- **Emphasis is not a series.** To stress one bar of a single series, such as
  the latest year, draw it in `primary` and the rest in `chart-1`.
- **Text keeps the text inks.** Labels, values, and legends use `foreground`
  and `muted-foreground`, never a series color. A swatch beside the text
  carries the identity.
- **Check before you change.** `src/index.css.test.ts` checks both themes on
  every CI run. Neighbors stay ΔE 8 apart for protan and deutan readers and
  ΔE 15 apart for normal vision. Each chart color reaches 3:1 on `background`
  and `popover`. Each text ink reaches 4.5:1 on `background` and `muted`, and
  the inks of a table row also on `stripe`, the fill of a striped row, and on
  `accent`, the fill of the selected row. The `stripe` reaches 1.1:1 on
  `background`. To
  try a color before you edit the tokens, run the `dataviz` skill's palette
  validator.

### Charts

These rules hold for every chart of the product: the company page (§8), the
screener (§7), and Side by Side (§9). A page section adds rules for its own
charts and never breaks these. The charts use shadcn Chart on Recharts
(`src/components/ui/chart`). Every bar chart of one company uses
`PeriodBarChart`, every line chart of one company uses `PeriodLineChart`, and
every period chart uses `PeriodTooltip`. Overview cards 1.1 to 1.8 draw with
them. `StatementChart`, `MiniBarChart` and card 5.6 of Capital structure do
not follow these rules yet. A chart whose form
Recharts cannot draw gets a ticket that compares other libraries first.

**Draw order.** `ChartContainer` starts a chart on the screen with the page. The other charts draw
right after that, one at a time, and a print draws all of them at once. No waiting chart draws while
the mark travels ("The Travel To and From the Home Page"). Give the container a fixed height, so that
nothing moves when a chart draws. A chart without `ChartContainer`, such as `FlowChart`, has no turn and
draws at once.

**Code of the charts.** The code of Recharts is not part of the first view. It loads with the first
chart, or in the background after the first use of a page. So the text and the numbers show first, and
each chart follows in its place. A print before that shows empty charts. If the code does not load,
each chart says so in its place. Import the parts of Recharts from
`src/components/ui/chart/recharts.ts`, never from `recharts`. The lint check fails on such an import in
a component. [ADR 0089](docs/adr/0089-a-page-loads-its-own-code.md) holds the reasons: "Amendment 2" for
the order, and "Amendment 4" for the code.

**Form.**

- **An amount per period is a bar** on a chart of one company. Revenue, free
  cash flow, and other flows draw one bar per period. A balance, such as cash
  or debt, also draws one bar per period end. Side by Side (§9) draws amounts
  as lines, even with one company held.
- **A change against an earlier period is a bar,** such as revenue growth or
  the change in shares outstanding.
- **A payout is a bar.** A share that can pass 100%, such as returns over
  free cash flow, reads as an amount per period.
- **A level over time is a line.** Margins, the R&D share, other shares that
  never pass 100%, returns on capital, and shares outstanding draw straight segments between the
  periods. A line is never smoothed, and a single line has no area fill.
- **Free cash flow against another amount is two lines** on Financials card
  2.3, such as free cash flow and net income on one dollar axis.
  [ADR 0019](./docs/adr/0019-free-cash-flow-against-an-amount-as-lines.md)
  records why.
- **One value axis.** A chart never has two value scales. Two measures of a
  different unit go in two charts.
- **Bars start at zero.** The value axis of a bar chart holds zero. A negative
  value draws below the zero line. A line chart holds zero too, unless zero
  squeezes every value into the top quarter of the plot, such as shares
  outstanding.
- **A line chart can bound its axis.** A margin far below the others, such as
  a segment whose losses exceed its revenue, flattens every other line. Such a
  chart draws to scale only between two bounds, such as −100% and 100%. A
  value past a bound draws on the bound with a triangle in the series color
  that points past it, and the legend names the bound, such as "Below −100%".
  The tooltip, the end label, and the "Data" table keep the value
  ([ADR 0017](./docs/adr/0017-bound-the-axis-of-segment-margins.md)).
- **Parts of a whole stack only when no part can be negative.** Such parts,
  such as revenue by segment, stack in one bar per period, in the order of
  their legend. A measure that can be negative in a part, such as the
  operating income of a segment, draws the parts side by side, each against
  zero. A negative part in a stack still draws below the zero line.
  [ADR 0010](./docs/adr/0010-stack-only-parts-that-cannot-be-negative.md)
  records why.
- **The parts of one whole at one date can also be a ring,** beside the bars of
  the same parts over time, such as Capital structure card 5.3. The whole
  stands in the hole, and a legend lists each part, its value and its share of
  that whole. A ring with no whole given takes the shares of the ring, and a
  whole that is missing for the date gives no shares. A part with no value or a
  value of zero draws nothing, and the legend leaves it out. A part below zero
  draws no slice either, but it changes the whole, so the legend lists it with
  a hollow swatch. If the listed parts do not add up to the whole, a line under
  the legend names the parts with no value. The pointer on a slice or a legend
  row reads that part: its slice moves 6 px out of the ring, the others fade to
  40%, and the hole names the part, its value and its share. On a touch screen
  the first tap reads a part. A second tap opens it, if the part opens. A click
  or a tap on a part that does not open pins it, and a second click unpins it.
  Several parts can be pinned at once, as the chips of Side by Side focus
  several companies. The pinned parts stay lit and the others stay faded. The
  hole names one pinned part, or the count, the sum and the share of several.
  When several pins hold every part that does not open, no part is pinned.
  [ADR 0022](./docs/adr/0022-parts-of-one-date-as-a-ring.md) records why.

**Marks.**

- **Bars** are at most 24 px wide and leave the rest of their slot empty. The
  data end takes a 2 px radius. The end on the zero line is square.
- **A gap in the page color** separates the marks: 2 px between bars side by
  side, and 1 px between the parts of a stack, so a stack still reads as one
  bar. A mark never takes a stroke around it.
- **Lines** are 2 px wide with round joins, and 3 px while lifted ("Focus"). Markers are 8 px dots with a 2 px
  ring in the page color. A line shows a marker at its latest value, at the
  period under the pointer, at each derived value, and at each value with no
  value next to it, which draws no segment. A derived value always
  takes a hollow marker. A hollow marker is an 8 px ring, 2 px wide, in the
  series color, filled with the page color.
- **Grid lines** are horizontal `border` hairlines. A chart has no vertical
  grid lines and no axis line, except the zero line, a 1 px rule in
  `foreground`.
- **Axis text** is `muted-foreground` in mono at 12 px. Value ticks are
  round numbers in a short form, such as `100B` or `25%`, with no currency
  symbol. The caption of the chart names the unit and the ISO code of the
  currency, such as `USD`. The tooltip and the "Data" table write an amount
  with the symbol of that currency, such as `$416.2B` or `€750.0M`. The value
  axis is 48 px wide, and wider only if a longer tick, such as `1000000%`,
  needs the room.
- **Period labels** on the axis of a chart of one company name the fiscal
  year with two digits, such as `FY25`. A quarterly axis prints one label per
  fiscal year, at the latest quarter of that year in the chart. When the
  labels do not fit, the axis prints every nth label, so the gaps stay even.
  It keeps at least 16 px between two labels and always prints the latest
  period. The tooltip and the "Data" table keep the full label, such as
  `FY2025` or `Q3 FY2025`. Two periods can share a label, such as two share
  counts of one quarter, and each keeps its own place. Side by Side (§9) names calendar years on a date
  axis, even with one company held.
- **No draw-in motion.** A chart does not animate on load. A change of period
  or company redraws at once.

**Gaps in the data.**

- **A missing value draws nothing.** A bar chart keeps the empty slot of the
  period. A line breaks at the period and never joins its neighbors across the
  gap. A missing value never draws as zero.
- **A chart with no value draws no plot.** It shows one line that says the
  company file holds no values for it, and draws no axis, line, or zero.
- **A reported zero draws a 1 px mark** on the zero line, just above its rule,
  so it never reads as a missing value.
- **A derived value draws hatched.** A derived quarter (see `gold/DESIGN.md` in
  `arkad`) is a bar with a 45° hatch in its series color on the page color, or
  the hollow marker of "Marks" on a line. When the chart shows one, its
  legend adds an entry named "Derived quarter": a hatched swatch on a bar
  chart, or a hollow marker on a line chart.

**Values of very different sizes.**

A chart can hold values that differ by a factor of a thousand or more, such
as the 481,584 class A shares and the 1.4 billion class B shares of
Berkshire Hathaway. Drawn to scale, the small value is a fraction of a pixel.
[ADR 0039](./docs/adr/0039-small-values-draw-at-a-floor.md) records why the
chart raises such a value to a floor rather than changing its form. The
distribution of a screener column (§7, "Columns") and the bars of the ratio
strip (§8, "Capital Structure") each have their own floor, no note, and no
figure for each bar. The bar of a meter, such as the API calls of today, draws at
least 8 px for a value other than zero. It has no note, because the exact value
stands above it.

- **No value that is not zero vanishes.** A bar or a part of a stack that
  holds a value other than zero always draws a mark the reader sees.
- **A bar draws at least 2% of the plot height**, within the room on its side
  of the zero line. `MIN_MARK_SHARE` in `periodChart.ts` holds the floor for
  `PeriodBarChart`, `StatementChart` and `MiniBarChart`: about 5 px on the
  256 px chart of `PeriodBarChart`, about 4.5 px on the 224 px plot of
  `StatementChart`, and about 1.3 px on the 64 px plot of `MiniBarChart`.
- **A part of a stack draws at least 2% of the plot height.** The larger
  parts of the same bar give the room, each in proportion to its excess over
  the floor, so the bar keeps the height of its total and the value axis
  stays true for the total. A part below the zero line takes its floor from
  the room below the line in the same way. The balance sheet of Financials
  card 2.3 raises its parts by the same method, with floors set by its labels.
- **Parts without the room rise together.** When the larger parts of a side
  lack the room for the floors, the parts of that side draw as one bar of 2%
  of the plot for each part, within the room on that side, and share its
  height equally. A lone part on a side is such a bar. The note still shows.
- **A raised mark says so.** When a mark draws taller than its value, a line
  under the chart says "Small parts draw taller than their value". A raised
  mark takes no hatch, since the hatch means a derived value. On the
  page, the balance sheet of card 2.3 needs no note, since its table states every
  amount. Its picture has no table, so the note also gives each amount that has
  no room in the columns. A horizontal bar can have its amount beside it, as in a
  bridge. Such a bar draws at least 0.5% of the width of its cell, on its side of
  the zero line. It needs no note.
- **The text keeps the true value.** The tooltip, the "Data" table, and a
  legend that lists the parts of the latest period write the true value and
  share of each part, such as "Class A 481,584 · 0.03%".
- **A line chart bounds its axis** for a value far from the others, as
  "Form" says. A chart never uses a log scale or a second value axis to fit a
  small value.

The stacks of `StatementChart` do not draw these floors yet.

**Flows.** [ADR 0048](./docs/adr/0048-segment-flow-ends-at-net-income.md) and
[ADR 0050](./docs/adr/0050-operating-income-flow-by-segment.md) record the
reasons.

- **Amounts that split and join in one period are a Sankey chart,**
  `FlowChart`. It reads left to right. A node is a bar as tall as its amount,
  and a link is a band as wide as its amount. Flow in equals flow out at each
  node between two links, and no link is negative.
- **A node carries its name and its amount,** so the chart has no legend. The
  labels of the first and the last column sit beside their nodes. Between them,
  a label sits above its node, or below the last node of a column. On a phone,
  the labels of the first column sit above their nodes. A label on a link takes
  a halo in the ink of the card.
- **A late source sits just before its target,** such as other income before the
  net income. `layoutFlow` sets the places, because Recharts puts each source in
  the first column.
- **A link takes the color of its part,** at 35% opacity. The
  revenue is `foreground`, costs are `muted-foreground`, each profit and other
  income are `positive`, and a loss is `negative`.
- **Two labels of a column never overlap.** The gap between two nodes fits the
  labels in it, and the plot grows with the gaps.
- **A node or a link under 3 px draws 3 px,** and a note says "Small flows
  draw thicker than their value." The label, the tooltip, and the table keep
  the value.
- **The pointer, a tap, or the keyboard reads one node or link.** The tooltip
  names it, its amount, its share of the whole, and the period. The items that
  it does not touch fade to 40%. The plot is one tab stop, the arrow keys step
  through the nodes and their links, and `Escape` hides the tooltip.
- **The "Data" table lists each node,** and under a node that several links
  leave, one indented row per link.

**Legend and labels.**

- **A legend sits above the plot** when a chart has two or more series. It is
  left-aligned, in `muted-foreground`, in the order of the series. A swatch
  mirrors its mark: a square for a bar, a short line for a line.
- **A legend names only what the chart draws.** A series with no value in the
  periods of the chart has no legend entry, no tooltip row, and no bar slot.
  The other series keep their colors. If one of several series remains, the
  legend names it, and the entry focuses nothing. A reported zero draws a mark,
  so its series stays. The "Data" table keeps every series, and a series with
  no value reads `—` there.
  [ADR 0082](./docs/adr/0082-a-legend-names-only-what-the-chart-draws.md)
  records why.
- **One series takes no legend.** The card title names it. If the title is
  general, such as "Margins", the caption names it. The "Derived quarter" entry
  still shows when a derived value shows.
- **Direct labels are few.** A line can carry its name and its value in the
  latest period at its end, for up to five lines whose ends lie at least
  16 px apart. A line with no value in the latest period carries no label,
  so a label never sits beside a period the line does not reach. The labels
  show only when they take at most a third of the chart width. A
  chart card in one column of a desktop, about 540 px wide, shows them, and
  a phone does not. The legend still names every drawn line of a chart
  of two or more. A chart never prints a number on every bar.

**Tooltip.**

- **The pointer on a bar shows that bar.** On a bar chart, the column of a
  bar is the target: the part of the slot nearest the bar, from the top to the
  bottom of the plot. In a stack, the pointer height picks the part. The other
  bars fade to 40%, and nothing else marks the bar. A tap does the same.
  [ADR 0011](./docs/adr/0011-bar-tooltip-names-one-bar.md) records why.
- **The pointer on a line chart shows the period.** A vertical `border`
  hairline follows the pointer and snaps to the nearest period. Each line
  marks the period, and the tooltip lists every line, as the keyboard does.
  [ADR 0013](./docs/adr/0013-line-tooltip-shows-the-whole-period.md) records
  why.
- **A row shows one series.** Each row shows the value in mono `foreground`,
  the series name in `muted-foreground`, and a short line in the series color.
  A missing value reads "no value". A derived value adds "derived". A quiet line
  under the rows, in `muted-foreground` at the size of a row, names the period
  and its months, such as `Q3 FY2025 · Apr – Jun 2025`, or the day and its weekday.
- **The tooltip is a floating surface.** It takes the `popover` fill and the
  shadow of §4. It never covers the period under the pointer.
- **A keyboard reaches every value.** The plot is one tab stop. Focus shows
  the tooltip of the first period, with one row per series, and the arrow keys
  move between periods. `Escape` hides it.

**The "Data" button.**

- **Every chart has a "Data" button** in its card header, at the right of the
  title. It swaps the chart for a table of the same values, and the button
  then reads "Chart".
- **The table follows §6.** One row per series, one column per period, newest
  period first. A missing value is a dimmed `—`. A derived value takes a dotted
  underline. A row label wraps at 208 px, and at 320 px from 1024 px up.
- **The button is a toggle.** It carries `aria-pressed`. The choice holds for
  that card until the page reloads.
- **Each control in a card header has a tap target at least 44 px tall** on a
  phone and on each touch screen. "Data", "Facts", and the select of a period
  are that tall. The "?" keeps its small circle inside a larger hit area.

**Save as image.** [ADR 0086](./docs/adr/0086-a-saved-chart-draws-again-off-the-screen.md)
records how the browser makes the image. Each chart of a company has the button. A table
has none, and neither have the ratios above the cards of the capital structure.

- **The button stands with the chart.** `SaveImageButton` is an outline button
  with the Lucide icon `Download`, at the right end of the card header. A tooltip
  and the accessible name read "Save as image". The button stays while the card
  shows its table. A chart without a value has no button.
- **The picture is `ChartImage`.** From top to bottom it holds the name of the
  company in `font-classic` with the ticker in mono, the title with the periods
  and the unit, the legend, the chart, a hairline, and the foot. The large mark of
  the chart watermark (§1) lies over the chart. The picture never holds a table
  of figures, a control, or a figure above the chart. If a chart writes the amount beside each bar, as
  a bridge does, the picture keeps the amounts. If a whole of the balance sheet does not stack, each part of both wholes draws
  its own bar, on one scale. If a ratio of the balance sheet is on, the picture fades or hatches the parts outside
  it. The note names the ratio with its formula. The note of the card stands
  under the chart. If the card shows one class of shares, the title names it.
- **The foot names the source.** The logo stands at the left. At the right, the
  first line names the filings behind the drawn values, such as "Source: 10
  annual reports (10-K) filed with the SEC, 2017 to 2026". If one value has no
  known filing, the line reads "Source: SEC filings". If Arkadic
  calculated values, a quiet line says so. The last line holds the address of the page. If the
  Annual / Quarterly switch of the tab sets the chart to quarters, the address opens that view.
- **The size is the same on every screen.** The picture is 800 px wide and saves
  at two pixels per CSS pixel. It follows the theme of the reader. It shows every
  series in its full color, also while the legend focuses one. A chart that draws fewer
  periods on a phone also saves fewer there, and the title names them. The flow of the segments saves its
  desktop layout on every screen.
- **A failure says so.** If the browser cannot make the image, a toast reads "The
  image did not save. Try again." If only the filed facts fail, the image saves
  with "Source: SEC filings".

**Focus.** [ADR 0009](./docs/adr/0009-legend-focus-fades-the-other-series.md)
records why the legend focuses a series by fading the others.
`PeriodBarChart` and `PeriodLineChart` draw the shared `SeriesLegend`, and
`ChartCard` holds the focus for its chart and its table
([ADR 0015](./docs/adr/0015-chart-card-holds-the-legend-focus.md)).
Cards under one `SeriesFocusProvider` share its focus and its preview, unless
a card gets its own `focus` or `onFocusChange`. A hover on an entry in one such
card then fades the other series in every card.

- **Each legend entry is a toggle button** with `aria-pressed`. A click,
  `Enter`, or `Space` changes the focus. If one of several series remains, its
  entry is plain text.
- **The first click focuses one series.** Each later click adds a series to the
  focus or takes it out. A focus that holds no series, or every series, clears
  itself.
- **The other series fade to an opacity of 0.25:** their marks and legend
  swatches. They keep their place, and the axes keep their range. A focused
  series draws above the faded ones.
- **The direct labels of a faded series turn `muted-foreground`** and keep full
  opacity, so they keep 4.5:1.
- **A focused entry takes a `muted` fill** and keeps its text in `foreground`.
  The entries of the faded series keep their text in `muted-foreground`.
- **A hover previews the focus.** On a device with a fine pointer, a hover on
  a legend entry or on a mark adds its series to the focus until the pointer
  leaves. With no focus, the hovered series alone keeps full color. On a line
  chart, the mark is the nearest line within 12 px of the pointer. On a bar
  chart, the pointer on a bar fades the other bars as "Tooltip" says, and
  previews no focus. Keyboard focus on a legend entry previews it too. A
  preview never changes the lasting focus, and a touch shows none.
- **A click on a line changes the focus**, as a click on its legend entry
  does. The click or the tap counts the nearest line within 12 px. The legend
  entries stay the keyboard path.
- **A line lifts while it is previewed or focused.** It widens from 2 px to
  3 px, and a 10 px halo in its own color, at an opacity of 0.2, shows under
  it. The width and the halo change in 150 ms, and at once with
  `prefers-reduced-motion`. A focused line stays lifted after the pointer
  leaves. The pointer turns to a hand over a line that a click focuses. A
  chart with one series lifts no line, because a click on it changes no focus.
- **A press flattens a lifted line,** as `.btn-tactile` presses a button
  down. While the main mouse button is down on a line, the line draws at 2 px
  with no halo. On release, the click toggles the focus of the line, and the
  line lifts again while the pointer rests on it. The line never moves,
  because its place on the plot is its value. A touch shows no press.
- **"Show all" clears the focus.** The button follows the last legend entry
  while a focus holds. `Escape` on a legend entry clears the focus too, so a
  keyboard user leaves a focus without a pointer.
- **The fade takes 150 ms** on `opacity` alone. With `prefers-reduced-motion`,
  it takes none.
- **The tooltip keeps every drawn series, and the "Data" table every series.**
  The rows of a faded series take `muted-foreground`.
- **The focus holds for that card** until the page reloads. Side by Side (§9)
  keeps it in the URL instead.

### Theming

- Dark mode is class-based: the `.dark` class on an ancestor swaps the token
  values, driven by the `@custom-variant dark (&:is(.dark *))` declaration.
- **Dark is the default theme.** A visitor with no stored choice sees dark,
  whatever the operating system prefers. The theme menu lists dark, light,
  then system. [ADR 0029](./docs/adr/0029-dark-default-theme.md) records why.
- The dark theme is chosen, not inverted. Its chart colors keep the light hues
  and order, stepped for the dark page.
- The palette is **low-chroma and restrained**. Ink marks emphasis, and the
  chart colors name data. Neither is decoration.

---

### Emails

System emails cannot use the tokens, because email apps ignore CSS custom properties and
`oklch()`. Their frame, `EmailFrame` in `src/emails/`, holds hex forms of the light theme and the
brand colors:

- A black band (`#0D0D0D`) with the white logo: the mark beside the name Arkadic.
- A white body with a Playfair title at 26px, Inter text at 14px, and a note at 12px.
- An optional 6-digit code in a monospace face at 30px, on a field of the page color.
- An optional ink button (`#181613`) with white text, at a contrast above 4.5:1.
- A footer at 11px, signed with the small ink mark.

Email apps do not show SVG or gradients, so the logo and the mark are PNG files in
`public/email/`. `public/email/OFL.txt` holds the license of the Playfair font that the emails load. Each new system email passes its texts to `EmailFrame`. `npm run emails:export`
writes the HTML for the Supabase dashboard. [ADR 0030](docs/adr/0030-react-email-for-auth-emails.md)
records why the emails use React Email.

The Gmail signature, `EmailSignature` in `src/emails/`, sets the stone mark (44px wide), a 1px
rule, and two lines: the name in ink at 14px semibold, and the role with the company name in
muted text at 12px. Gmail recolors text in a dark inbox but never a picture, so only the mark
needs a color that holds on both. `npm run emails:mark` draws `public/email/mark-stone.png`, and
`npm run emails:signature -- "<name>" "<role>"` writes the page to copy into Gmail.

## 4. Shape & elevation

The page is composed like a printed page: **rules and whitespace separate,
boxes do not.**
[ADR 0003](./docs/adr/0003-broadsheet-composition.md) records why.

- **Radius** comes from one `--radius` base of `0.625rem` (11.25 px), so
  controls read as soft and the open page keeps its print feel. The scale
  (`--radius-sm` … `--radius-4xl`) multiplies the base, from half of it
  (5.63 px) to three times it (33.75 px). Controls take `rounded-lg`, the base.
  Prefer the `rounded-*` utilities over pixel radii. Pills (`rounded-full`)
  stay for avatars and status dots only. A control 22.5 px tall, such as the
  switch, reaches a pill shape at the base. Two exceptions are pills: the
  centered toast, as wide as its text, and the `AlphaTag` beside the mark in
  the header.
  [ADR 0003, Amendments 1, 3, and 5](./docs/adr/0003-broadsheet-composition.md)
  record why.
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
- **Page margins.** A wide page, such as the screener (§7) or Side by Side (§9), fills
  up to 90 rem. Its margins are 36 px (`md:px-8`) from 768 px up, and 18 px (`px-4`)
  below. The header, the About page, and the company page share a column of 72 rem (`max-w-6xl`) with
  margins of 18 px, so their edges line up.

---

## 5. Motion & interaction

Motion is **the modern pole's clearest voice.** A static page can look
classical on its own; it's response and movement that make the product feel
contemporary, fast, and alive — the visible edge of the modern machinery
underneath. The signature example is the grey ring of the `SearchBar`:
a still hairline at rest, and a flow of greys, each at 3:1 on the page, with a soft
glow while the field has focus. It is a small, elegant spark of modernity against an otherwise calm,
classical surface. It does not take focus on load, so the ring rests until the
visitor reaches for it. That is the template for motion here — restrained,
purposeful, never decorative for its own sake. The named utilities live in
`src/index.css`:

| Utility                 | Purpose                                                              |
| ----------------------- | ------------------------------------------------------------------- |
| `.btn-tactile`          | Buttons lift on hover and depress on active — the house feedback.   |
| `.animate-shake-invalid`| Horizontal shake on invalid form input, or on a refused action such as a click on a full feedback report. It runs only when the visitor allows motion. |
| `.bg-search-flow`       | The flowing grey of the `SearchBar` ring, moving only on focus — the signature spark.|
| `.mobile-menu`          | `grid-template-rows` collapse for the mobile nav.                   |

Follow the collapse/expand and mobile-nav conventions in AGENTS.md — animate
height via `grid-template-rows` (`0fr` → `1fr`), never `display` toggles or the
`max-height` trick.

A link to another page opens it at its top, or at the part that its `#` names, without a scroll
motion. On Back and Forward, the browser restores the place. If the address has a `#`, the page
returns to that part. A change of the company tab keeps the place.

> **Exploratory, not canonical:** `.animate-glow-once` and the `.glow-nav*`
> utilities (the `GlowNavBar`) were brought in to explore an effect and do **not**
> represent the current design language — the heavy "glow" look pulls toward the
> generic-startup pole, away from the classical restraint we hold. Treat them as
> experiments pending a decision, not house style; the `SearchBar` ring is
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
  45 px (`gap-10`) apart.
- **Tables.** A 2 px ink rule above the header, a 1 px ink rule under it, and
  a 1 px ink rule closes the table. Rows alternate: every second body row
  takes the `stripe` fill, so the eye holds its row across a wide table.
  Rows have no hairlines between them. The header has no fill, and its labels
  are `muted-foreground` in semibold. Numbers are mono and right-aligned. A
  row under the pointer and a selected row take the `accent` fill, and a
  selected row also takes a 2 px `primary` mark at its start
  (`data-state="selected"`). Rows are opaque, so a sticky first column takes
  `bg-inherit` and keeps the row's fill.

- **Tabs.** Plain text on the page, with a `border` hairline under the strip.
  Tabs sit 31.5 px apart, in `muted-foreground`. The active tab is
  `foreground` ink in semibold with a 2 px `primary` underline on the
  hairline. No pill and no track fill. The `line` strip drops the hairline,
  for a strip that sits on a rule already.
- **Buttons.** The primary action of a view is a solid `primary` fill
  (`default`). Other buttons have no fill: `secondary` is outlined in
  `foreground` ink, `outline` in the `border` hairline, and `ghost` shows no
  frame until hover. Hover takes the `accent` fill. `destructive` is outlined
  in `destructive`, and hover darkens the outline. `inverted` fills with ink
  for the actions §7 names. A control filled with ink, such as `default`,
  `inverted`, a switch, a toggle, a filter chip, or the picked day of a date
  picker, draws its focus as a 2 px
  outline with a clear 2 px gap, so the ring reads apart from the fill on
  any surface. Buttons that act on the page carry
  `.btn-tactile`.
- **Filter chips.** Outlined in `muted-foreground` at the
  `rounded-lg` radius, with no fill. An active filter of the screener and a pressed `FilterChipToggle`
  are inverted (`bg-foreground text-background`). A removable
  chip carries its swatch when it names a series. When its × removes a chip,
  focus moves to the × of the chip that takes its place, else to the last
  chip of the row, else to the first control after the row
  ([ADR 0036](./docs/adr/0036-focus-after-a-chip-closes.md)).
- **Selection and the primary action are both ink.** A control that picks
  one of a set shows the picked item inverted (`bg-foreground text-background`):
  a pressed `FilterChipToggle`, toggles, and toggle groups. An `outline` toggle
  group frames each item in the `input` hairline, and in ink when on.
  The one exception is the kind of feedback, on a mark and in the panel. Its picked item takes the tint
  and the border of its `feedback-*` color (§3).
  `primary` marks the primary action, the active tab, focus, the selected row
  mark, and an on switch. The role and the shape tell the two apart: a
  selection sits in a row of its peers, and the primary action stands alone.
  [ADR 0003, Amendments 2 and 4](./docs/adr/0003-broadsheet-composition.md)
  record why.
- **Switches.** On is `primary`, the off track is `input`. A switch takes
  the `rounded-lg` radius, its thumb the half step, and it casts no shadow.
- **Badges.** At the `rounded-lg` radius. Only the `default` badge fills with
  `primary`. A `destructive` badge is outlined, with no fill.
- **Text fields.** `Input`, `InputGroup`, `Textarea`, the `Select` trigger,
  and the `Combobox` chips field are a 1 px `border` frame on the
  `card` surface. Focus draws a solid 1 px `ring` around the frame, with no
  glow. The `SearchBar` ring (§5) is the one glow.
- **Company names.** Every page shows the readable name of a company. The
  readers of `companies.json`, of a company file, and of `screener.json` write
  the filed name in capitals and drop its state tag, such as ` /DE/`, so the
  search, the masthead, the chips, and the screener show one name, such as
  `JPMORGAN CHASE & CO` ([ADR 0034](./docs/adr/0034-company-names-in-capitals.md)). The title of the
  document and the text for search engines keep the case of the filed name, such as `Apple Inc.`.
- **Company search.** The home search, the search of the screener, and the search of Side by Side
  share one listbox. The screener adds a last entry (§7 "Search"). The matches sit in two groups under small `muted-foreground`
  labels: "Identifiers" (a ticker or the CIK) and then "Names". A hairline
  parts the groups. Every row is `text-sm` on one baseline: a mono ticker
  column of fixed width, or a dash for a company without a ticker, then the
  name. A match on the CIK adds the CIK in mono `text-xs` on a second line.
  The row is `muted-foreground`, and only the part the query matched is
  `foreground` ink in medium weight (500), with no underline. The ticker column shows the
  ticker that matched, such as GOOG for "goog". A pick opens the page of the
  company in the home search and on the screener, and adds the company in Side by Side. A query of
  digits matches the start of a CIK, and a part of a name. A footer under a
  hairline holds the chips "All", "Tickers", "CIKs", and "Names", after a
  plain "Search in". A chip writes its prefix, `ticker:`, `cik:`, or `name:`,
  into the field with no space after the colon, and a typed prefix presses its chip, so a person learns the
  prefix by using the chip. A pressed chip takes `foreground` ink on `accent` in light, and on
  `foreground` at 12% in dark, where `accent` is close to the panel.
  A "?" at the end of the row opens a legend of the prefixes, one example
  each, through the `grid-template-rows` transition. The "?" is the shared
  `HelpToggle`. A bare prefix, such as
  `ticker:` with no text after it, puts a muted line above the chips that asks
  for the text, such as "Type a ticker, such as brk-b".
- **Destructive text.** `destructive` text sits on a bare surface or on a
  tint of at most 5%, such as the focused destructive item of a menu.
  `src/index.css.test.ts` blends each tint
  a component lays under it over the surface it sits on, and checks the
  ratio. [ADR 0008](./docs/adr/0008-destructive-text-on-bare-or-faint-fills.md)
  records why.
- **Charts.** Follow §3 "Charts".

---

## 7. The Screener

> **Target state.** This section records the screener that the lead approved on 2026-12-23
> ([STA-920](https://linear.app/state-machine/issue/STA-920), accessed 2026-12-23), drawn on the
> [design canvas](https://claude.ai/artifact/9HaiypwYJMc1v9BpJaGgum) (accessed 2026-12-23) with the
> live files, in both themes and on a phone. The shipped page has the masthead, the search of
> "Search", and the switch of "Companies the Screener Shows". It also has the table of
> "Columns" with its default columns, their distributions, and the row of medians. The preview has
> its title, "Against all active companies", and its footer. The filter row with its menus, the line under
> the count, and the state of no match are there too. The layout below 768 px is complete.
> The menu "Columns" is there from 768 px.
> The charts of the preview are still to build. The build tickets of the
> Screener milestone of the epic MVP Integration add them.
> Audit the live page against this section once they land.

The screener is the product's main working surface, so the modern pole leads. The masthead title
is the one classical moment on the page. The company preview repeats it once: the company's name
is its serif title, because the sheet speaks about one company as a whole. The line "No company
meets every filter." is serif too, because the page speaks to the reader there.

The screener is a page of its own at `/screener`, and the header opens it.
[ADR 0053](./docs/adr/0053-screener-keeps-its-own-page.md) records why it is no mode of the home
page.

### Data

The screener reads `screener.json` of the gold files, schema versions 2, 3, and 4.
[`gold/DESIGN.md`](https://github.com/ironcapitaleu/arkad/blob/main/gold/DESIGN.md)
in `arkad` (accessed 2026-12-22) defines the columns of version 3. Version 4 adds the
columns `template` and `pretax_margin_ttm`, and the page does not show them. The file holds one entry per company: the latest fundamentals and
the metrics over the trailing twelve months (TTM). It holds no prices. The
company preview also reads `companies/{cik}.json` of the company it shows: when it opens, at the
first step after a rest, and when the reader rests on a company.

- **A value of `null` is a missing value.** It reads as a dimmed `—`, never
  as 0.
- **The page shows only parts with data.** A column or a filter whose field does not exist is not
  on the page, not even disabled. [ADR 0054](./docs/adr/0054-screener-shows-only-parts-with-data.md)
  records why, and "Waits for Data" below lists the parts.
- **The rows carry no charts.** A chart in a row needs a history per company,
  and `screener.json` holds the latest values only. The charts live in the
  company preview.
- **The file loads on this page only.** A visitor who stays on the home page never loads it.

The `ScreenerSource` port serves the file (AGENTS.md "Dependency Injection &
Ports"). `ScreenerSourceProvider` injects the file adapter,
`fileScreenerSource`, and the hook `useScreenerSnapshot` reads through it. The
page has five states:

- **Loading.** The table keeps its headers over the `BrandLoader`, at the height of one step of
  results. On a phone, the `BrandLoader` stands below the heads of the list. The loader fades in after
  300 ms, so a fast load shows none. A reader who returns to the page sees the rows at once,
  because the site keeps the file until a reload.
- **Failed.** The file did not load, or it holds a `schema_version` other than
  2, 3, or 4. One line of `muted-foreground` text and a "Try again" button replace the
  results. The page shows no table.
- **Empty.** No row is left to show: the file lists no company, or the switch
  is off and no company is active. One line of `muted-foreground` text says
  so, and the page shows no table. The switch in the menu "More"
  stays in reach.
- **No match.** No company meets every filter. The page says so and offers one button for each
  filter that brings companies back when it goes, such as "Without Net debt ≤ 0", with their count.
  The last button clears every filter. The table keeps its heads with the distributions, so the
  reader can also move a range there. On a phone, the reader
  moves a range in the sheet of the "Filters" button.
- **Loaded.** The results show the rows that "Companies the Screener Shows"
  selects: the active rows, or every row with the switch on.

### Companies the Screener Shows

The gold files cover every company with a 10-K or 10-Q since 2009, including
those that stopped filing years ago. A company is **active** if its latest
10-K, 10-Q, 10-KT, or 10-QT, or an amendment of one, has a filing date on or after `as_of`
minus 15 months. The rule and the counts live in `arkad`
([ADR 0110](https://github.com/ironcapitaleu/arkad/blob/main/docs/adr/0110-gold-files-cover-every-10-k-and-10-q-filer.md),
"Amendment 1", accessed 2026-12-14). Gold applies the rule and writes
`active`. The page reads `active` and never applies the rule itself.

- **The screener shows the active companies by default.** The results, the
  count, the medians, and the distributions cover only the rows where `active` is `true`.
- **A switch adds the other companies.** Few readers need them, so the switch "Include companies
  that stopped filing" sits in the menu "More" at the end of the filter row, and is off by default.
  "More" has no outline. While the switch is on, the button is inverted and reads "incl. stopped
  filing", and "Clear all filters" turns the switch off. The menu shows only when some company of
  the file stopped filing, so it never sits there with nothing to add, as with a file of version 2.
  While the file loads, the button shows and is out of use.
- **A row that is not active says so.** It shows "stopped" and the year of `latest_filed` after
  the name, such as "stopped 2024".
- **The search keeps every company.** The rule applies to the table only.

`screener.json` of schema version 3 or 4 holds the columns `active` and
`latest_filed`
([STA-842](https://linear.app/state-machine/issue/STA-842), accessed
2026-12-14). A version-2 file has no `active`, and the page counts every row
of it as active.

### Layout

The page has these regions, from top to bottom:

1. **Masthead.** "The Screener" in `font-classic`, one line of muted copy, and the search. Nothing in
   it waits for the file, so it holds still while the file loads.
2. **Count.** The number of matches out of the companies the screener shows, large and in Inter (§2),
   with "Clear all filters" beside it. From 768 px, the "Columns" button sits at the right end.
   The line below gives the number of companies that lack a value for one or more filters and meet
   all the others. It also says what "Amounts in One Currency" leaves out or groups.
3. **Filter row.** One button per filter, each with a menu, and the menu "More" at the end.
4. **Results.** The table. The first row holds the medians of the matches ("Amounts in One
   Currency"). The table shows 25 results, and a "Show more" button adds the next 25 ([ADR
   0014](./docs/adr/0014-screener-shows-results-in-steps-of-100.md), Amendment 1). A new filter or a
   new sort shows the first 25 again. After a press, focus moves to the first new row.
5. **Notes.** One quiet line below the results: the currency of the amounts, the companies that the
   filters, distributions, and medians of amounts cover, the period of the flows, and the `as_of`
   date of the file.
6. **Company preview.** A side sheet that opens on a selected row.

**Below 768 px,** the table becomes a list. Each entry holds the name and four figures, under one
row of column heads that sort. A head "Company" above them sorts by name. The four figures are those
of the active filters first, then revenue, growth, operating margin, and FCF margin. If the results
sort by another figure, it takes the last place. "Amounts in One Currency" holds the order of money.
The first row holds the medians of the matches, and the heads of the figures stay in view. The
filter row scrolls sideways, and a menu opens as a sheet from the bottom. A "Filters" button beside
the count opens one sheet with the distributions of the default columns, and of each other figure
that has a filter. The button names the number of filters in force. In the sheet, each figure names
its range, and one line gives the number of companies that report the figure. A press on the range
opens the fields "From" and "To". The sheet also holds "Clear all", because the line of the count
has no room for it. If no company is left after it, the sheet goes, and the focus moves to "More".

### Search

The search is the search of the home page: the same field, the same matches, and the same keys. It
covers every company of `companies.json` and opens the page of one company. On the screener, the
last entry of the list is "Show every name with" and the text. It limits the table to the companies
whose name or ticker holds the text, and the filter row shows this as a button that removes it. The
entry stands alone if no company matches or the list did not load. A query with a
prefix, such as "name:", has no such entry, and neither has a page without a loaded table.

### Columns

The company column leads every row and stays in view when the table scrolls sideways. It holds the
ticker in mono, then the name, then the currency if the company does not report in US dollars. A
row is 38 px high.

| Column | Field of `screener.json` | Shown |
| ------ | ------------------------ | ----- |
| Ticker, name | `ticker`, `name` | Always |
| Revenue | `revenue_ttm` | Default |
| Growth | `revenue_growth_ttm` | Default |
| Gross margin | `gross_margin_ttm` | Default |
| Operating margin | `operating_margin_ttm` | Default |
| Net margin | `net_margin_ttm` | Default |
| Free cash flow | `free_cash_flow_ttm` | Default |
| FCF margin | `free_cash_flow_margin_ttm` | Default |
| Net debt | `net_debt` | Default |
| Common shares, 1Y change | `shares_change_1y` | Default |
| Net income | `net_income_ttm` | Picker |
| R&D share | `research_development_share_ttm` | Picker |
| Cash and investments | `cash_and_investments` | Picker |
| Long-term debt | `long_term_debt` | Picker |
| Equity | `equity` | Picker |
| Common shares outstanding | `shares_outstanding` | Picker |

"Default" columns show until the reader changes the set. "Picker" columns show once the reader turns
them on. The menu of the "Columns" button lists every number column in the order above, with a check
mark at each one that shows. It stays open after a press. The company column is not in the menu,
because it always shows.

- **The order of the columns is fixed.** A column that joins takes its place in the order above, and
  the table scrolls sideways until it is in view.
- **A hidden column does not sort.** If the reader hides the column that sorts the table, the names
  sort it from A to Z again. If the reader sorts the phone list by a hidden column, the column shows
  again in the table.
- **A hidden column keeps its filter.** The filter row still shows the filter.
- **The head stays in view if every column fits.** The default columns fit from 1280 px. Each further
  column needs 105 px more. The page holds at most 12 number columns. On a narrower screen, or with
  more columns, the table scrolls sideways, and its head scrolls away with the page.
- **The choice holds until the reader leaves the page.** The preview and the phone list do not follow it.
- **A saved screen sets the start.** If the reader opens one, the page starts with its filters, sort,
  and columns, and with its switch for companies that stopped filing. A figure that sorts always
  shows as a column. From there, the link "Screener" in the header starts the usual screener.

**The table opens in the order of the names, A to Z,** so the page favors no company by size or by
result ([ADR 0057](./docs/adr/0057-screener-opens-in-alphabetical-order.md)). A press on the name of
a number column sorts by it, largest first. A press on "Company" sorts the names from A to Z. The
next press on the same column reverses the order. A missing value sorts last in both orders.

**The head of a column holds its distribution.** The bars count the companies the screener shows,
and for money only those in US dollars. The part that matches every filter is drawn in ink over the
full distribution in `muted-foreground`. A bar that holds a company draws at least 3% of the height,
so no company vanishes. A head has no room for the note of §3 ([ADR
0039](./docs/adr/0039-small-values-draw-at-a-floor.md), Amendment 2). A pointer on a row marks the
value of that company in each head with a thin `chart-1` line.

### Filters

A filter is a range with two ends, and each end can stay open. The reader sets the same range in two
places, and both always agree:

- **In the filter row,** from a menu of ready-made ranges with the count of each, or in the fields
  "From" and "To". The row holds revenue, revenue growth, operating margin, FCF margin, net debt,
  and the 1-year change in common shares. A filter on another column joins the row while it is set.
- **On the distribution of a column,** by a drag across the bars. The button under the bars names
  the range, or "Any", and opens a larger distribution with "From" and "To". While the data
  loads, the distribution takes no drag and the button is out of use.
  A drag moves the nearer end of the range from bar to bar. An end opens at its own side of the
  scale, and stops one bar before the other end. Without a range, a drag sets the lower end, or the
  upper end for net debt and the 1-year change in common shares. A press on an end that the reader
  typed leaves it as it is. A finger sets a range once it moves more than 5 px
  sideways, and more sideways than down. So a scroll of the page that starts on the bars sets
  nothing.

A range is in the unit of its field: a ratio is a fraction, and money is in US dollars. Both ends
are inclusive. [ADR 0012](./docs/adr/0012-screener-filter-bounds.md) records why.

- **A filter leaves out a company whose value is missing, and the page says so.** The line under
  the count gives the number of companies left out this way ("Layout"). Each menu says how many
  companies report the figure.
- **Amounts and share counts use a log scale, with a linear band around zero.** Net debt, free cash
  flow, net income, and equity have values on both sides of zero, so their scale is signed. Ratios
  use a linear scale. The first and the last bar
  hold every value beyond the scale.
- **A menu says in one or two short sentences what its figure measures.** The text names what the
  figure leaves out, such as the debt due within a year.
- **"From" and "To" read text.** An amount takes a number with an optional K, M, B, or T, such as
  `1.5B` or `1,000,000`. A ratio takes a percentage, with or without `%`, so `20` means 20%. Both
  take a minus sign. An empty field opens the end. Text that names no number, such as `1,5`, gets
  an error line, and the range stays as it was. Both fields apply together, on Enter, on "Show", or
  when the reader leaves them. Escape drops the text. If the menu closes with text that names no
  number, that text is dropped too.
- **A ready-made range is named after its bounds,** such as "At least 20%". It is never named after
  a strategy or a judgment. The product shows facts from filings and gives no investment advice.

### Amounts in One Currency

The gold files hold no exchange rates, so the screener converts nothing. It never compares money in
one currency with money in another
([ADR 0012](./docs/adr/0012-screener-filter-bounds.md), Amendment 3). Money is every
amount except the common shares outstanding.

- **A sort by money** places the companies in US dollars first in both orders, including those without
  a value. The other companies follow in one group per currency, by the code of the currency. If the
  results hold more than one currency, the line under the count says "Companies are grouped by
  currency, US dollars first, because amounts in two currencies do not compare."
- **A filter on money** keeps companies in US dollars only. The line under the count says how many
  it leaves out, such as "3 report in another currency, so their amounts do not compare." It also
  counts a company that lacks a value, if the company meets every other filter. The number of
  companies that lack a value does not include it.
- **The distribution and the median of money** cover the companies in US dollars. A pointer on
  a row in another currency marks no place in these distributions. The notes under the table, the
  menu of the figure, and the "Filters" sheet say that they cover US dollars only.
- **The preview** compares money with the active companies in the same currency. If no other
  company in the currency has the figure, the line says so, such as "No other active EUR company
  reports it".
- **Ratios and share counts** compare across every company.

### Company preview

The preview is a side sheet with these parts, from top to bottom:

1. **Title.** The place of the company in the results, with buttons for the previous and the next
   one. The last company leads to the first one. Then the company name in `font-classic`, and the
   ticker, the CIK, and the end of the TTM period in mono.
   The close button of the sheet sits in the top right corner.
2. **Against all active companies.** One line per default column: the distribution with a marker
   at this company, the share of companies that sit lower, and the value. Money compares within one
   currency, and the text above the lines says so. A line with an active
   filter also names its range. This part compares with the active companies only, so the switch
   does not change it. If the company does not report in US dollars, a line names the currency and
   says that the amounts are not converted.
3. **Charts.** Four charts of the last ten fiscal years, from
   `companies/{cik}.json`, in this order:
   - **Revenue**: bars of `lines.Revenue`. The latest year takes `primary`.
   - **Margins**: lines of `metrics.gross_margin`, `metrics.operating_margin`,
     and `metrics.net_margin`.
   - **Free cash flow and shareholder returns**: bars of
     `metrics.free_cash_flow` and `metrics.shareholder_returns`, side by side.
   - **Common shares outstanding**: a line of `shares.shares_outstanding` at
     the balance sheet date within 45 days of each fiscal year end. A muted
     note under the chart names each split that
     `shares.split_factor` shows, as card 1.6 of §8 does.
4. **Footer.** "Open company page" as the inverted primary action.

The charts follow the shared chart rules of §3. They show fiscal years only:
the company page owns the quarterly view. While the company file loads, each
chart shows a skeleton of its plot. If the file fails to load, one line of
`muted-foreground` text replaces the charts, and the rest stays.

### The Travel To and From the Home Page

The home page shares the mark with the header of every other page. A change between the home page and
another page carries the mark from one place to the other. The screener also shares the search, so
the search travels with the mark. This holds for each way to change the page, such as the mark in the
header, a link, or the Back button.

- **To the home page,** the mark leaves the header, moves along a curve, and grows into the mark of
  the home page. The name and the search arrive with it as one group. The page fades down and out.
  While the large mark lands, a small mark starts to build itself in the header, from the steps to
  the roof.
- **To another page,** the same path runs back. The small mark fades out first, then the large one
  takes its place.
- **On a page without the search,** the search follows the mark and fades with the name. It fades in
  the same way on the way home. The page moves and fades as one piece.
- **Timing.** The travel takes 1150 ms, and 1000 ms on a phone, with
  `cubic-bezier(0.45, 0, 0.2, 1)`: a gentle start and a long landing. Each part of the small mark
  takes 900 ms, and the parts overlap. The first step starts 620 ms after the travel starts, the
  roof starts last at 1160 ms, and the small mark is complete at 2060 ms. The times of the small mark
  are the same on a phone. The roof comes down with `transform` and `opacity`, without the `clip-path` of the
  build-in.
- **It must not drop a frame.** Only `transform` and `opacity` move, with one exception: the width of
  the search, whose change moves nothing else on the page. The page draws its first state before the
  travel starts: its content, or the loading state if its data is not here yet. If the browser still
  loads the code of the new page, the old page stays as it is until then, and the travel starts after
  that. The page does
  not render again until the travel ends and the small mark is complete. Data that arrives before
  that shows then. The search is the exception: it works at once.
- **Both pages share one center line.** From 768 px, the site keeps the room of the
  scrollbar free on a page that does not scroll, so nothing moves sideways when the table replaces
  the home page.
- **The footer steps aside for a long page.** It fades out as the page arrives, and fades in on the
  way back. On a page that fits the window, it stays and moves to its place. A page that still loads
  counts by the height of its loading state, so its footer leaves the window when the data shows.
  Without a travel, the loading state of a company page is as tall as the window. So the footer waits
  below and does not jump when the data shows. Each loaded company page is at least that tall.
- **The page the visitor left keeps its address** until the travel ends, so it neither changes nor
  redirects on the way.
- **On a phone, the menu closes first.** A press on a link in the menu closes it at once, without
  its transition. Then the travel starts.
- **The travel replaces the build-in.** If a visit reaches the home page by the travel first, the
  build-in counts as played. A travel that starts during the build-in ends it first. The small mark in the header builds on each travel to
  the home page.
- **A press on the header link to the page the visitor left turns the travel around** from the place it is at.
  On the way home, a link to any other page does the same. This also holds while the small mark
  still builds. On a turn to a third page, the mark continues from its place, and the page changes in
  one frame. The name, the search, and the footer jump if their place on the new page differs.
- **It does not run** when the visitor asks for reduced motion, when the page is scrolled, when a
  sheet, a filter menu, or the theme menu is open, or between two pages that both show the small mark in
  the header, because the mark has nowhere to go.

[ADR 0028](./docs/adr/0028-apex-brand-mark.md), "Amendment 3" and "Amendment 4", records why the mark
travels, and between which pages.

### Rules for the screener

- **The accent is the ink.** The part of a distribution that matches, the thin mark on the
  selected row, and the latest bar of the preview's revenue chart use `primary`. An active filter
  is inverted, as §6 says.
- **Numbers are mono and right-aligned.** A missing value is a dimmed `—`.
- **Gains and losses use `positive` and `negative`.** Only revenue growth and
  free cash flow take them, by the sign of the value. The 1-year change in
  shares and net debt stay in `foreground` ink with their sign, because
  a color on them reads as a judgment. The medians stay in `muted-foreground`. A flat value (0.0%)
  is neutral.
  Never use raw Tailwind colors such as `emerald-500`. No CI gate
  checks this rule yet. STA-210 adds one.
- **Rules separate, shadows float.** The table follows
  the table rules of §6. Only the menus, the search list, and the preview sheet cast a shadow.
- **The preview never links to a missing page.** For a company without a
  company page, the footer shows the "Open company page" button disabled, with
  "Company page coming soon" below it in `muted-foreground`. §8 names the
  source of that answer.

### Waits for Data

These parts stay off the page until their data exists.

| Part | Waits for |
| ---- | --------- |
| The industry filter, first in the filter row | An industry column in `screener.json`, from the SIC code of the company file. The lead approved its design with the rest |
| Market cap, P/E, P/FCF, P/cash, dividend yield, and buyback yield | Prices ([STA-281](https://linear.app/state-machine/issue/STA-281), accessed 2026-12-04) |
| Price, 1M change, and 52-week range | Prices (STA-281) |
| Quick ratio and current ratio | New fields in `screener.json` |
| The country filter | A country column in `screener.json` |

---

## 8. The Company Page

> **Target state.** This section records the chart-first company page that the
> lead approved on 2026-12-04 (Linear STA-698), drawn on the
> [design canvas](https://claude.ai/artifact/TnD2L1fbpUsAqbsrG7UqJd),
> accessed 2026-12-04, on the gold fixtures of six companies, in both themes.
> [ADR 0005](./docs/adr/0005-company-page-on-the-company-file.md) records why
> the page shows what the company file holds. The page in
> `src/pages/company/` has the masthead, the six tabs, and the Annual /
> Quarterly switch of this section. Overview draws cards 1.1 to 1.8.
> Financials draws up to four cards, 2.1 to 2.4, for each statement. Segments
> draws cards 3.1 to 3.7. Capital structure draws cards 5.1 to 5.6. Filings draws card
> 6.1. Each other tab shows an empty panel until the build ticket of the tab
> in the "Company page" milestone of the MVP Integration epic draws its cards.

The company page is part of the product machinery, so the modern pole leads.
The company name in the masthead is in `font-classic`. The name speaks about
the company as a whole, so it takes the classical voice. The card titles are
serif and numbered, such as "1.2 Margins". The first number is the tab's row
in the table below. The second number counts the cards inside that tab, read
top to bottom and then left to right.

### Data

The page reads one gold file per company, `companies/{cik}.json`.
[`gold/DESIGN.md`](https://github.com/ironcapitaleu/arkad/blob/main/gold/DESIGN.md)
in `ironcapitaleu/arkad` (accessed 2026-12-25) defines every field.
The page reads schema versions 2, 3, and 4. Version 4 adds the industry template
of the company, which the masthead shows, and of each segment, which the page does
not show. A file with another `schema_version` renders the failed state with no
data. Each segment carries an `axis`:
`business` or `geographic`. A file of version 3 or 4 can also hold the axes `product`
and `subsegment`, and each of its segments holds a `parent_member`: the business
segment that holds the entry, or `null`
([STA-824](https://linear.app/state-machine/issue/STA-824), accessed 2026-12-09). Segments shows the business segments, and a
switch above the cards shows the geographic segments and the products. The
subsegment entries show in the view of the parts of their segment. A segment can
hold the key `full_name`. Its `name` has at most 24 characters, and `full_name`
is the name before the cut.
The object `shares` can hold `classes`: one entry per class of common shares,
sorted by `member`, with its `name` and one count per date of
`shares.period_ends`, or `null` where that date has no count of the class. A
file without `classes` holds no class.

A file of version 4 can hold the list `large_customers`. Each entry has the filed member and name of a
customer, its share of the total revenue of one fiscal year, and the accession number of the
annual report. `customer_cik` names the listed company behind the name, or is `null`. `is_group` is
true for several customers together, such as `Ten Largest Customers`. An entry without the key is one
customer. A file without the list holds no large customer.

The object `dependent_companies` of a file of version 4 holds the other direction: the companies
that name this company as a large customer in their latest annual report. `companies` holds the 10
with the largest shares, and `count` is the number of all that gold finds. A file without the key
has no such company.

A file of version 4 can also hold the list `not_reported`. Each entry names a concept that
the latest annual report does not show, and the accession number of that report.

A file of version 3 or 4 can hold the section `share_counts`. Its list `counts`
has one entry per concept, place, and member. An entry covers common,
preferred, redeemable, or treasury shares, or the shares bought back over a
period. The values are as filed, not adjusted for splits. Its list `splits`
names each stock split. Two counts can hold the same share, such as Class A
and "Class A and Class B", so a sum of counts can be wrong. A file without the section holds no
filed count and no split.

A file of version 4 can hold the section `provenance`: the filed facts and the
rules behind the values of lines of the statements, such as the revenue. It can
also name the filed facts of the segments and of the share counts. A file without
the section, or a value without an entry in it, has no known origin. In place of
the section, the file can hold `provenance_path`,
the path of a facts file. That file holds the section of several companies, each
under its CIK. The `ValueOriginSource` port serves the
origins from either place. The page asks it only after a reader opens the facts
or saves a chart that names its filings
([ADR 0081](./docs/adr/0081-the-filed-facts-load-on-a-click.md)).

The `CompanySource` port serves the company file (AGENTS.md "Dependency
Injection & Ports"). The company page reads it. The file adapter, `fileCompanySource`,
resolves the ticker of the URL to a CIK through `companies.json`, which it
fetches once per page load. It fetches the company file once and returns its
sections in app-owned types. `CompanySourceProvider` injects the adapter, and
the hook `useCompanyFile` reads through it. `parseCompanyFile` in
`src/lib/company/` maps the file to these sections:

| Section | Gold field | Read by |
| ------- | ---------- | ------- |
| Company | `company`, `as_of` | The masthead |
| Financials | `financials.annual`, `financials.quarterly` | Overview, Financials, Shareholder returns, Capital structure |
| Shares | `shares`, with `shares.classes` | Overview, Shareholder returns, Capital structure |
| Filed share counts | `share_counts` | Overview, Shareholder returns, Capital structure |
| Segments | `segments` | Segments |
| Large customers | `large_customers` | Segments |
| Dependent companies | `dependent_companies` | Segments |
| Not reported | `not_reported` | Overview, Financials |
| Filings | `filings` | Filings |
| Facts | `provenance` or `provenance_path` | Overview, Financials, Segments, Shareholder returns, Capital structure |

The `StatementLayoutSource` port serves the rows of the three statements for each
industry template, from `layouts.json` of schema version 1. `fileCompanySource`
implements it, and requests the file once per page load. `parseStatementLayouts`
checks every row, and rejects any other schema version. The Financials tab
reads the port.
[ADR 0056](docs/adr/0056-statement-rows-by-industry-template.md), Amendment 2, records
why gold holds the rows.
[`gold/DESIGN.md`](https://github.com/ironcapitaleu/arkad/blob/main/gold/DESIGN.md),
"Statement Layouts", in `ironcapitaleu/arkad` (accessed 2026-12-24) defines the file.

A ticker that `Ticker.parse` rejects, or that `companies.json` does not list,
renders the missing state. A company has a page when `companies.json`
lists it. The URL names the company by its first ticker, or by its CIK of ten
digits when it has no ticker
([ADR 0018](./docs/adr/0018-company-page-by-cik.md)). The home search opens
the page by the same rule. The screener preview asks the same list, so the preview
never links to a missing page. The fake sources of the tests serve the six
fixtures in `src/test/fixtures/company/`, copies of `gold/fixtures/` of
`arkad`.

### Tabs

Overview is the landing tab. Each tab has its own URL. The order of the table
is the order of the tab strip. A change to that order is a design change,
because it renumbers every card title.

| Tab | URL |
| --- | --- |
| Overview | `/companies/:symbol` |
| Financials | `/companies/:symbol/financials` |
| Segments | `/companies/:symbol/segments` |
| Shareholder returns | `/companies/:symbol/returns` |
| Capital structure | `/companies/:symbol/capital` |
| Filings | `/companies/:symbol/filings` |

Each statement of Financials also has an address. It opens the same tab at that
statement, and the tab strip marks Financials. The statement switch opens the
address of the chosen statement, so the back button returns to the previous statement.

| Statement | URL | Canonical link |
| --- | --- | --- |
| Income statement | `/companies/:symbol/financials` | itself |
| Income statement | `/companies/:symbol/income-statement` | `/companies/:symbol/financials` |
| Balance sheet | `/companies/:symbol/balance-sheet` | itself |
| Cash flow | `/companies/:symbol/cash-flow` | itself |

[ADR 0088](docs/adr/0088-each-statement-has-an-address.md) says why. The sitemap never lists
`/income-statement`.

Each breakdown of Segments has an address too. The switch above the cards opens it, and the tab strip
marks Segments. `/segments` opens the first breakdown that the company reports, which is the business
segments for most companies.

| Breakdown | URL | Canonical link |
| --- | --- | --- |
| The first one | `/companies/:symbol/segments` | itself |
| Business | `/companies/:symbol/segments/business` | `/companies/:symbol/segments` |
| Geographic | `/companies/:symbol/segments/geographic` | itself |
| Product | `/companies/:symbol/segments/products` | itself |

The address of a breakdown that the company does not report, or that is its first one, shows
`/segments` and names it as its canonical link.
[ADR 0090](docs/adr/0090-each-breakdown-has-an-address.md) says why.

The `:tab` segment matches without regard to case. A segment in another
spelling redirects, with `replace`, to the tab's own URL. The URLs of the tabs
that wait for data (see "Waits for Data" below) redirect to Overview the same
way. Any other unknown tab renders the no-such-tab state, which links to
Overview. Company pages are routes with a parameter, so `public/sitemap.xml`
does not list them. For each active company with a ticker, the build writes the
Overview address and the address of each tab with figures of its own to
`sitemap-companies.xml`. It lists the balance sheet and the cash flow only for the 100
companies in `scripts/gold-files/statementTest.mjs`.

The title of the document names the company, its first ticker, and the content
of the tab. The name keeps the case of the filing, such as `Apple Inc.`, while the
masthead of the app shows capitals. The title names only what the company reports, so "Region" stands in the
title of Segments only if the company reports its revenue by region. Without the
company file, or without a figure for the tab, it names the tab in general words.
`src/lib/head/tabTexts.ts` holds these rules. A company without a ticker shows its
CIK there. Every ticker of a company has the same canonical link.
`src/lib/head/pageHead.ts` holds the titles and descriptions of all pages, and one
component writes them
([ADR 0064](docs/adr/0064-one-component-writes-the-head.md)). For a company page,
a function of the host also writes them into the HTML, so a link preview shows the
company ([ADR 0069](docs/adr/0069-a-function-answers-the-company-pages.md)). An
unknown company or tab answers with the status 404.

**Without JavaScript**, the page shows a summary from the HTML (`CompanySummary`). Overview and
Filings show the masthead, the key figures of the last fiscal year (revenue, net income, net
margin, and free cash flow), and the five newest filings. Each other tab shows the masthead and
its main figures over five fiscal years at most, a sample of the data
([ADR 0080](docs/adr/0080-the-html-shows-a-sample-of-the-data.md)). Segments shows seven tables at most:
the revenue by segment, by region, and by product, the operating income by segment and by region,
the large customers of the newest fiscal year that has one, and the 5 largest shares of card 3.7.
Financials, Shareholder returns, and Capital structure show one table each. The address of the balance
sheet or of the cash flow shows the main lines of that statement. A tab without figures
shows the same as Overview. Each section opens with the 2 px rule of §4. A key figure or a line
without any value is left out. A single missing year reads a dimmed `—`. The summary serves
crawlers and AI agents. Under the masthead, links lead to the six tabs. A visitor with JavaScript
never sees the summary: the page opens with its loader.

### Rules for the Company Page

- **Fundamentals only.** The page shows past facts from filings. It never
  shows news, forecasts, analyst ratings, price targets, a fair value, or buy
  and sell calls. The page never presents one figure as the answer.
- **Figures follow §2 and §7.** They are mono, and a missing figure is a
  dimmed `—`. In a table column, figures are right-aligned.
- **Charts follow §3 "Charts".** This section adds the form and the series of
  each chart.
- **The Annual / Quarterly switch** sits above the cards of Overview and
  Financials and sets every chart and table of the tab. It stays at the top of
  the window while the reader scrolls the cards, on a bar in the page color.
  The bar is opaque, so no text shows through it. A control that takes the
  focus scrolls clear of the bar. Annual is the default.
  Quarterly adds `?period=quarterly` to the URL, so a link keeps the choice,
  and the choice holds when the reader moves between the two tabs. Segments,
  Shareholder returns, and Capital structure show no switch and are annual
  only. The file holds segments by fiscal year only. Most quarterly repurchases and dividends are
  derived quarters, such as 38 of Apple's 51.
- **A company without quarters is annual only.** An example is a foreign company
  that reports on form 20-F or 40-F. If a company file has fiscal years and no
  quarters, a muted line takes the place of the switch: "Annual figures only.
  This company files no quarterly reports in a form that we can read." If the
  file lists a 10-Q, the line reads "Annual figures only. We found no quarterly
  figures in the reports of this company." Every chart shows the annual view,
  and `?period=quarterly` has no effect.
  [ADR 0087](./docs/adr/0087-the-data-decides-that-a-company-is-annual-only.md)
  records why.
- **Old figures get a notice.** If the latest period of the view ended long
  before the date of the data, a framed line sits above the cards and the
  switch: "Old figures. The latest fiscal year that we have is FY2020, which
  ended on 2020-03-31." The limit is 18 months for a fiscal year and 9 months
  for a quarter, as in the MCP server
  ([ADR 0218 of `arkad`](https://github.com/ironcapitaleu/arkad/blob/main/docs/adr/0218-figures-are-old-after-18-and-9-months.md),
  accessed 2027-01-01). The line has a warning sign and gives no reason. Every
  tab shows it except Filings, which has no figures. The summary without
  JavaScript shows fiscal years on every tab. So each tab of it has the same
  text, as a plain line under the links.
- **The period window.** An annual chart shows every fiscal year of the file,
  from 2014. A quarterly chart shows the latest 20 quarters, five fiscal
  years. On a phone, the charts of Financials show the latest 5 fiscal years
  or 8 quarters. Card 2.2 of Financials shows the periods of the statement
  table instead, so its span chips set it too. The "Data" table and the
  statement table hold every period.
- **Period labels.** The page dates each period by its period end minus
  7 days, so a 52/53-week year that ends a few days into the next month
  keeps its month. A fiscal year takes the year of that date, such as
  `FY2026` for Apple's year that ends on 2026-09-26. A quarter takes the
  fiscal year that ends with it or after it, and its number in that year,
  such as `Q1 FY2027` for Apple's quarter that ends on 2026-12-26. A
  quarter takes the year end month of the first annual period that ends with
  it or after it, dated the same way, so a quarter and a year that end on the
  same day name the same fiscal year. A quarter after the latest annual
  period takes the month of the latest filing for a fiscal year
  (`fiscal_period` `FY`), such as a `10-KT`, when that filing ends more than
  7 days after the period. Otherwise it takes the month of the period.
  - **A company that moves its year end** labels the quarters of each old
    year by the old month. A transition period, the short period of a
    `10-KT`, has no annual period, so its quarters take the new month. For a
    move from a December to a June year end, the quarter that ends on
    2024-09-30 reads `Q3 FY2024`, and the quarter that ends on 2025-03-31
    reads `Q3 FY2025`. Before the first annual period of the new year exists,
    the `10-KT` gives the new month.
  - **A company with no annual period** takes the month of the period of
    report of its latest filing for a fiscal year (`fiscal_period` `FY`),
    dated the same way. Without such a filing it takes
    `fiscal_year_end_month`, or calendar quarters when that is `null`.

  The shares outstanding take the label of a quarter. For a company without
  quarters, a count at a fiscal year end takes the label of the year, such as
  `FY2025`.
- **A missing value and a derived quarter** follow §3 "Charts": a missing
  value draws nothing and reads as a dimmed `—`, and a derived quarter draws
  hatched and takes a dotted underline in a table. A line under the statement
  table explains the dotted underline.
  - **A metric is derived where its lines are.** The file flags derived
    values per line and not per metric. A quarterly metric is a derived
    quarter where a line it reads is a derived quarter, as
    `derivedQuarters` in `src/lib/company/` computes it. An annual value is
    never a derived quarter.
    [ADR 0015](./docs/adr/0015-metric-derived-from-its-lines.md) records why.
- **The page shows no source cards**
  ([ADR 0005](./docs/adr/0005-company-page-on-the-company-file.md)). The
  masthead names the date of the data and says that it comes from SEC
  filings, and the Filings tab lists every filing.
- **Short or empty history shows as it is.** A company with fewer periods
  shows the periods it has. A growth rate needs the period a year before and
  otherwise shows a dimmed `—`. A card with no figures, such as segments for a
  company that reports none, shows one line that says so.
- **Every chart has a "Data" button** (§3 "Charts"). A card that is a table
  has no "Data" button.

### Shared Layout

The layout changes at two widths. A desktop is 1024 px
and wider. A phone is narrower than 768 px. Between the two widths, the cards
stack in one column and the rest of the desktop layout holds. Below 1024 px,
every table that does not fit its card scrolls sideways, and its first column
stays fixed.

Every tab shares these regions, from top to bottom:

1. **Masthead.** A mono line with the tickers, the industry, the CIK, the SIC
   code, the currency, and the month in which the fiscal year ends. The industry
   is the label of `company.template`: `Bank`, `Insurer`, `Broker-dealer`, or
   `Real estate`. The template `industrial` has no label
   ([ADR 0055](./docs/adr/0055-no-label-for-the-industrial-template.md)). A
   company without a template has none either. Under the line, the
   company name in `font-classic`. At the right, a mono line names the date
   of the data, `as_of`, and says that it comes from SEC filings. On a phone
   the name takes its size from its longest word, so a word such as
   `PHARMACEUTICALS` stays on one line
   ([ADR 0035](./docs/adr/0035-masthead-name-size-on-phones.md)).
2. **Tab strip.** The six tabs in one row below the masthead, above a
   hairline.
3. **Controls.** The switches of the tab, such as the Annual / Quarterly
   switch. Controls are not a card and carry no number.
4. **Cards.** Each card opens with the 2 px rule of §4, its numbered serif
   title, and a muted caption that names the periods and the unit. The
   "Data" button sits at the right of the title. A card can close with a
   muted note under the chart or the table, such as the splits behind the
   values. A card whose figure needs a definition puts a "?" after its title.
   It opens the definition under the caption, in an `accent` box, through
   the `grid-template-rows` transition.
   **Every "?" of the app is the shared `HelpToggle`:** a 22.5 px circle with a
   `muted-foreground` ring at 60% and a 47.5 px hit area. In the search panel,
   the area is narrower, so it does not cover the chip beside it. While its
   definition is open, it takes `foreground` ink on `accent` in light, and on
   `foreground` at 12% in dark, the look of a pressed chip.
   On a desktop, the cards fill a grid of two equal columns, 45 px
   apart. A card takes one column or both.

On a phone:

- The site navigation folds into a menu button, and a "← Screener" link
  replaces the breadcrumb.
- The masthead shows the first ticker, the industry, and the currency only.
- The tab strip scrolls sideways. The switches stay above the cards.
- The cards stack in one column, in the order of their numbers. A chart keeps
  every period and fits the width of the card.

### The Filed Facts of a Value

`ValueFactsSheet` shows what a value rests on, so that a user can check it at the
SEC. It is a sheet at the right, and at the bottom on a phone.
It keeps two parts apart, each under the 2 px rule of §4:

- **Filed facts** lists each fact as the company filed it: the element in words
  and as filed, the amount, the period, and a link to the filing. A fact of a part of
  the company also names its axes and members, such as "Business segments: Cloud".
- **Our calculation** shows how the lines of the value give its result. For each line
  it shows the formula, the reason of the formula, the facts that count, and the
  facts that do not count with the reason. A ratio divides by its last line. A
  growth divides by the same line a year before and subtracts 100%. If the data has
  no value for that year, the view says so. A return divides by the average of a
  balance at the start and at the end of the year, and shows both balances. A
  derived quarter shows each period that it adds or subtracts. A line that the
  filing does not report shows "None reported" and the reason, and no facts that
  count.

Amounts print in full, such as `$1,221,942,000`, so that they match the filing. A
value or a line whose facts are not known says so. The view opens with the title
and the value, and two selects change the figure and the period in place. While
the facts load, placeholders stand in for both parts. If the load fails, the view
says so and offers "Try again".
[ADR 0078](./docs/adr/0078-filed-facts-in-a-side-view.md) records why.

### Overview

| Card | Form and series | Gold field |
| ---- | --------------- | ---------- |
| 1.1 Revenue and Net Income | Bars, two series, both columns | `lines.Revenue`, `lines.NetIncome` |
| 1.2 Margins | Lines: gross, operating, and net margin. For a bank: pretax and net margin | `metrics.gross_margin`, `metrics.operating_margin`, `metrics.net_margin`; `lines.PretaxIncome` over `lines.Revenue` |
| 1.3 Revenue Growth | Bars, one series, the latest period in `primary` | `metrics.revenue_growth` |
| 1.4 Free Cash Flow Against Shareholder Returns | Bars, two series | `metrics.free_cash_flow`, `metrics.shareholder_returns` |
| 1.5 Cash and Investments Against Long-Term Debt | Bars, two series, at each period end | `metrics.cash_and_investments`, `lines.LongTermDebt` or the total (see "The debt line") |
| 1.6 Common Shares Outstanding | Line, one series, at every balance sheet date | `shares.shares_outstanding`, `shares.split_factor` |
| 1.7 Research and Development | Line, one series, as a share of revenue | `metrics.research_development_share` |
| 1.8 Return on Equity and Assets | Lines, three series in percent, one value per fiscal year, both columns | `lines.NetIncome` over the average of `lines.Equity`, of `lines.Assets`, and of the tangible equity, at the start and the end of the year |

The `metrics.*` and `lines.*` fields come from `financials.annual` or
`financials.quarterly`, as the switch says. Card 1.6 ignores the switch,
because the file holds the shares at every balance sheet date. A muted note
under the chart names each split that `split_factor` shows, such as
"Values before the 4-for-1 split of 2020 are restated on the new basis." The
"Data" table of card 1.7 adds `lines.ResearchDevelopment` and
`lines.Revenue`.

**The filed facts.** Each card opens "The Filed Facts of a Value".
A click or a tap on a bar opens it for the value of the bar. A line chart opens it
only with the button, because a click on one of several lines sets that line apart. A
hint under a bar chart of two or more series names the click. Card 1.3 has no hint.
With the hint, its row grows in the quarterly view and the page moves. The "Facts"
button beside "Data" opens it for the latest value of the first series. If the first
series has no value, the button takes the next series that has one. An example is a
bank, which has no free cash flow. The selects of the view reach every other value.
The view of the
return on tangible equity shows the goodwill and the intangible assets that it
subtracts, and says that their filed facts are not known. The view of card 1.6 shows the
number of shares as filed, times the stock splits after the filing. If the result is not a
whole number, the view says that the card rounds it.

**The debt line.** Card 1.5, "Free Cash Flow vs Debt", and "Change in a Year" draw
`lines.LongTermDebt`, the long-term debt without the part due within a year.
If `lines.LongTermDebtIncludingCurrentMaturities` has a value for a later
period, the card draws that line for every period and names it "Total
long-term debt". So one card never mixes a total with a part
([ADR 0060](./docs/adr/0060-one-debt-line-per-chart.md)). Cards 2.3, 5.2, and
5.3 split a balance sheet into its parts, so they keep `lines.LongTermDebt`.

Card 1.8 ignores the switch too. It is annual only, and its caption says so.
A return needs a fiscal year that ends right before its own, because that year
holds the balance at the start. So the first fiscal year of the file has no
return, and neither has the first one after a move of the year end. A return
reads a dimmed `—` when an input is missing or the average balance is not above
zero.

Tangible equity is `lines.Equity` less `lines.Goodwill` and
`lines.IntangibleAssets`. Goodwill or intangible assets that the file does not
hold count as zero, so a company without them still has the line. A year whose
average tangible equity is not above zero has no value, such as when goodwill is
above the equity. The note under the chart names the years with a missing line,
and the years that have a return on equity but none on tangible equity
([ADR 0076](./docs/adr/0076-missing-goodwill-counts-as-zero.md)).

The chart of card 1.8 draws returns to scale between −200% and 200%, and a
return past a bound draws on the bound as §3 says. A very small equity gives
such a return. [ADR 0052](./docs/adr/0052-bound-the-axis-of-returns-on-capital.md)
records why. A loss draws below the zero line. The "Data" table adds the net
income, the equity, the assets, the goodwill, and the intangible assets.

Card 1.2 of a bank leaves out a margin that has no value in any period, unless
neither margin has one. The caption names a margin that stands alone, such as
`Net margin, share of revenue`, because a chart of one series has no legend.

Some companies report no operating income, such as an oil company that subtracts
all costs in one step. The file proves it with the latest annual report
(`not_reported`). The note of card 1.2 then says that the year of that report has
no operating margin. The chart can still show the margin of earlier years.
A line under the table of card 2.1 says "Operating income: not reported in the latest
annual report" and links the report. The line names every row of the shown statement
that has such a proof, with a `·` between two names. Examples are the cash of a company
whose cash is all restricted, and the earnings per share of a company without shares.
The table can still show the row for earlier years. Without a proof the page gives no
reason.

The statement of a bank or an insurer has no row of the operating income, so the line
never names it there. An insurer still gets the note of card 1.2. A bank does not,
because its card 1.2 has no operating margin.

### Financials

The statement switch (Income statement, Balance sheet, Cash flow) sits above
the cards. Each statement shows four cards. If no cost has a share of revenue,
the income statement shows three.

| Card | Form and series | Gold field |
| ---- | --------------- | ---------- |
| 2.1 The statement table | A roll-up table, one column | See "The statement table" |
| 2.2 The ticked rows | Bars, up to three series, both columns | See "The link of the cards" |
| 2.3 Revenue to Net Income (income statement) | One bar per row, one column | See "The income cards" |
| 2.4 Cost Structure (income statement) | Lines, one column | See "The income cards" |
| 2.3 Cash Bridge (cash flow) | One bar per row, one column | See "The cash bridge" |
| 2.4 Free Cash Flow vs … (cash flow) | Lines, one column | See "Free cash flow against another measure" |
| 2.3 What It Owns and Owes (balance sheet) | Two columns on one scale with a working capital band | See "The balance sheet cards" |
| 2.4 Change in a Year (balance sheet) | One bar per line from a center line, one column | See "The balance sheet cards" |

| Statement | Rows ticked at the start |
| --------- | ------------------------ |
| Income statement | `Revenue`, `OperatingIncome`, `NetIncome` |
| Income statement of a bank or an insurer | `Revenue`, `PretaxIncome`, `NetIncome` |
| Balance sheet | `Assets`, `Liabilities`, `Equity` |
| Cash flow | `OperatingCashFlow`, `InvestingCashFlow`, `FinancingCashFlow` |

**The statement table.** Card 2.1 shows the statement as rows. The industry
template of the company selects them: `company.template` names one of the five
layouts of `layouts.json`, and a company without a template gets the layout
`industrial`. The layout gives the order, the label, and the indent of each row
([ADR 0056](./docs/adr/0056-statement-rows-by-industry-template.md),
Amendments 2 and 3). So a bank starts with its interest income, and an insurer
with its premiums earned, above the revenue. If the layouts do not load, or have
an unknown schema version, the tab says that the statements did not load.

The app adds only these rows to the layout:

| Statement | Rows that the app adds |
| --------- | ---------------------- |
| Income statement | The gross, operating, and net margin, each under the line it divides. If the layout has no `OperatingIncome`, as for a bank and an insurer, the pretax margin under `PretaxIncome` stands in for the operating margin. At the end, basic and diluted EPS |
| Cash flow | At the end, free cash flow, `OperatingCashFlow` minus `CapitalExpenditures` |

A total closes over its parts, such as the operating expenses, and carries a
chevron with `aria-expanded`. "Expand all" opens every total, and then reads
"Collapse all". A row that is a step to the next total always shows, beside
that total and at its own indent. Such rows are the interest income of a bank,
the income tax, and the adjustments between the net income and the operating
cash flow. The balance sheet opens with total assets, total liabilities and
equity, and total liabilities open. The cash flow opens with the net change in
cash open. A row indents one step per level, 16 px, or 6 px on a phone. A key
total draws a rule above itself in the ink of the text, a subtotal reads in
medium weight, and free cash flow reads in semibold. A margin is a muted row
under the line it divides.

An "other" row holds the rest of its total. A missing part counts as the sum of
its own parts, or else as zero. If the total that the row starts from is
missing, such as the net income in the cash flow, the row has no value. It
stays off the table when it is zero in every column. A row with no value in any
column of the view stays off the table too, unless a row under it has a value.
A cost of the income statement reads above zero, as in an annual report. On the
other two statements a row that reduces its total, such as a capital
expenditure, a dividend, or the treasury stock, stands in parentheses
([ADR 0024](./docs/adr/0024-statement-tables-in-report-style.md)).

**Ratios over revenue.** For every company, a ratio over revenue is empty where
a line is missing or the revenue is not above zero. This rule covers each margin
and the R&D share. The revenue growth is empty where the revenue a year before
is missing, zero, or below zero
([ADR 0056](./docs/adr/0056-statement-rows-by-industry-template.md),
Amendment 1).

**The margins of a bank.** Card 1.2 shows no gross margin and no operating
margin for a company with the template `bank`. It shows the pretax margin,
`PretaxIncome` over `Revenue`, which the app computes
([ADR 0056](./docs/adr/0056-statement-rows-by-industry-template.md)).

The toolbar of the card holds the span chips (3Y, 5Y, 10Y, or All, and 1Y, 2Y,
or 3Y of quarters in the quarterly view), "Expand all", and "Download all
periods (CSV)". From 768 px it is one line: the span chips at the left and the
two actions at the right, as outline buttons. The chips carry no label
there, since they name themselves. On a phone each switch fills a row of
its own, beside a small label: "Span" and "Show" for the "Figures | Trends"
switch. The items of a row share its width, so three chips fill the same row as
four, and a change of view moves no control. The items keep the height they
have from 768 px and take the text size of the line names, so the switches stay
in scale with the title and the table. An invisible layer centred on each item
makes its tap target 44 px tall. The two actions sit on one line under the
table, as underlined links in the text size of the hint. Each chip reads its
label and its full name to a screen reader, such as "3Y, 12 quarters". A
desktop opens with 5Y or 2Y, and a phone with the shortest span. The columns
run from the oldest period on the left to the newest on the right, like the
charts, and the table opens scrolled to the newest period. In the annual view,
a TTM column comes last when the latest quarter ends after the latest fiscal
year ([ADR 0021](./docs/adr/0021-open-the-annual-table-with-ttm.md)). It sums
the latest four quarters. The cash at the end of the period is a balance, so it
takes the latest quarter. On the balance sheet the column reads "Latest" and
holds the latest quarter. A rule divides it from the fiscal years. Each column
header names its period and the month it ends.

A cell shows the amount in the unit of the caption, such as `346.4` under
"USD billions". The unit is billions when the largest amount of the columns
reaches a billion, then millions, then thousands. A margin reads as a percent,
and an amount per share takes two decimals. A negative value stands in parentheses, such as `(32.9)`, and a screen reader
hears "minus" instead. A value that rounds to zero reads without
parentheses, such as `0.0`. A cell not in parentheses, and a period header,
keep the room of a closing parenthesis, so the digits of a column line up. Rows
are zebra-striped in `stripe`. Each row ends in a trend: one `chart-1` bar per
period of the latest 13 fiscal years or 12 quarters, oldest first. While a period is lit, by a bar, a header, a cell, or card 2.2, the other bars of every trend fade, and the column of the period fills. The bar of a period that the table shows acts like its header: the pointer lights the period, a click pins it, and ⌘, Ctrl, or touch adds it. A bar outside the span takes no click, and the pointer on it lights no period, since the period has no column there. A pinned bar of the span turns `primary`. A screen reader and the keyboard skip the trend, since the cells hold the figures and the headers pin the same periods. A
cell that rests on a derived quarter takes a dotted underline, and a line
under the table says why. The first column stays in place while the periods
scroll sideways. On a phone in Figures it ends where the first period in
full view starts, and its long names wrap. On a narrow phone, where no period
fits beside it, it narrows so that the newest period fits. So no figure loses
its first digits under the names, and no sliver of an older period shows
beside them. From
768 px the trend column stays in place at the right
edge too. On a phone the periods and the trend do not both fit beside the line
names, so the "Figures | Trends" switch of the toolbar picks one of them. It
opens on Figures, holds across the three statements, and from 768 px it hides.
On a phone the trend is 96 px wide, so that it fits beside the line names.
In Trends a screen reader hears each shown period and its figure in the trend
cell, since the period columns hide and the trend is a picture.

**The filed facts of a cell.** A click or a tap on a value opens "The
Filed Facts of a Value" for its row and its period. The hint
under the table says so. The "Facts" button in the header of the card opens the
newest period, at the first row that has a value there. The selects of the view
reach every other row and period, also a row inside a closed total, so the
keyboard opens every value. The view prints an amount with the sign of the
company file. For example, a capital expenditure stands in parentheses in the
table and reads above zero in the view. An amount per share stays split-adjusted,
so it can differ from the filing. A value without known facts says so. The view
of a TTM value shows the four quarters that it adds, each with its own facts. A
TTM margin divides the sum of its line by the sum of the revenue. A line that
states a moment, such as each line of the "Latest" column of the balance sheet,
shows the latest quarter alone. The view of an "other" row shows its total, less
each line that the table takes out of it. It names the lines without a value,
because the row can still hold their amounts or a part of them. On a phone each
row is at least 44 px tall. A drag that selects a figure opens no view.

"Download all periods (CSV)" saves the statement in the chosen period view,
every period but TTM, newest first. It holds each row of the table, open or
not, with the same label, order, and sign. A row with a value only in
TTM stays off. Without another period, the button is `disabled`. A `Unit` column names the currency,
the currency per share, or `percent`. Each amount is the full value of the
file, a percent takes at most four decimals, and a missing value is an empty
cell.

**The link of the cards.** The table and the charts read as one view.

- **Ticks.** A row of amounts carries a tick box with `aria-pressed`. A margin
  and an amount per share take none. Up to three rows tick at once. With three ticked,
  the other boxes turn `aria-disabled` and fade until a row is unticked. Card 2.2 charts the ticked rows as bars over the fiscal years
  or quarters of the table, without TTM, and its title names them. The
  ticked rows take `chart-1`, `chart-2`, and `chart-3` in the order of the
  table, and the title, the legend, and the bars follow that order. So the
  same ticked rows always look the same. Each box fills with the color of its
  row
  ([ADR 0025](./docs/adr/0025-color-ticked-rows-in-table-order.md)). The table sets the colors each time it draws, from
  the rows it shows. A ticked row that the table does not show, such as a row
  with no value in the quarters, takes no color and does not count toward the
  three. Each statement keeps its ticks.
- **Pins.** A period header of the table is a button with `aria-pressed`. A
  click on it or on a bar of card 2.2 pins its period alone, and a second
  click drops it. ⌘ or Ctrl adds a period to the pin, and so does a tap. On a
  bar, Space or Enter pins the period that the arrow keys reach. Escape clears
  the pin. A pinned header reads in `primary` over a `primary` rule, its cells
  carry a `primary` rule at the left, and card 2.2 draws a `stripe` band
  behind its bars. With two or more pinned, a table under the chart states
  the change of each ticked row from the oldest pinned period to the newest,
  and their sum. A balance states a moment, so the balance sheet and the cash at
  the end of the cash flow show no sum. Each
  period view keeps its pin.
- **Light.** The pointer on a header, a cell, or a bar lights its period: its
  column fills with `accent`, and the bars of the other periods fade. The
  pointer on a row of a bridge fills its row in the table, when the table
  shows that row.
- A line under the table says how to tick and pin.

**The income cards.** Card 2.3 of the income statement, "Revenue to Net
Income", is a bridge in the form of the cash bridge below, with its colors,
its axis, and its select. It runs from `Revenue`, minus `CostOfRevenue`, to
`GrossProfit`, minus `ResearchDevelopment` and "SG&A and other", to
`OperatingIncome`, plus "Other income, net", minus `IncomeTaxExpense`, to
`NetIncome`. The rows sit in one section with no heading. "SG&A and other" is
the rest of gross profit after R&D and operating income, so it holds every
other operating expense, and it lights the SG&A row of card 2.1. "Other
income, net" is `PretaxIncome` minus operating income. It lights the row "Other
income" of card 2.1, which leaves out the interest expense where the company
reports one. Pretax income is net income plus tax when the file
lacks it. "Other items" holds the
rest of net income, such as discontinued operations, the operating expenses
when the file lacks operating income, or other income and the tax when the
file lacks both tax and pretax income. It takes a row only when the
rest is not zero. It lights the row "Other items after tax" of card 2.1. Gross profit and cost of revenue each fill in from the
other. A line that the file lacks takes no row.
Without revenue or net income, the card says that the file lacks a line of the
bridge.

A click or a tap on a row of this bridge opens "The Filed Facts of a Value", and
the "Facts" button opens the first row. The calculation adds and subtracts the
lines that give the row in that period. "SG&A and other" is operating income plus
R&D minus gross profit, so it has the sign of the bar. If the file lacks a line
that the row can still hold, a note names the line. "Other items" of zero takes no
row, but the view shows its zero. If the bridge computes the pretax income
from the net income, the lines of that zero can cancel out. The view then has no
value.

The bridge of a bank or an insurer opens its facts in the same way. "Other
income" of zero also takes no row there. If the label of a row differs between
periods, the select of the view has one name for it, such as "Other income and
expenses". The title of the view has the label of the row
in the chosen period.

For a bank and an insurer, card 2.3 follows the income statement of the layout
([ADR 0056](./docs/adr/0056-statement-rows-by-industry-template.md), Amendment
4). Each line takes its label from the layout. It runs from `Revenue`, minus
each cost between the revenue and the income before tax, to `PretaxIncome`,
minus `IncomeTaxExpense`, to `NetIncome`. It never shows a cost of revenue or a
gross profit. If a cost has no value, its parts stand in for it, such as the
benefits and claims of an insurer. If the revenue of a bank holds the interest
income, the interest expense is a cost, as on card 3.5, and the revenue reads
"Total revenue". One row before `PretaxIncome` holds what the costs leave open:
"Other income" above zero, "Other expenses" below zero, or "Costs and expenses"
when the file has no cost. If the file lacks the income before tax, the bridge
adds the income tax to the net income, and a line under the bridge says so. If
it lacks the income tax, the row after tax reads "Income tax and other items".
If it lacks both, that row reads "Costs, income tax and other items".

Card 2.4, "Cost Structure", draws cost of revenue, R&D, and SG&A and
other as a share of revenue, as lines over the periods of the window. A share
is missing where revenue is not above zero. A cost with no share in the window
takes no line. If one line remains, the caption names it. If none remains, the
page leaves out card 2.4, and card 2.3 takes the full width.

For a bank and an insurer, card 2.4 draws the costs of the layout that card 2.3
subtracts (ADR 0056, Amendment 5). The parts of a cost take its place, such as
the salaries and the occupancy of a bank, and one more line holds the rest of
the cost. A part takes a line if more than half of the periods with the cost or
a part hold it. A part of fewer periods stays in the rest. If the file holds no
total, there is no rest, so each part takes a line. If no part takes a line, the
cost itself does. The window of a desktop decides this, so a phone draws the
same lines. A drawn part without a value in the periods of a phone takes no line
there, and the rest holds what the other parts leave. If no drawn part has a
value there, the cost itself takes the line. The rest differs from the rest of
card 2.1 in two cases. In a period that lacks a part with a line, card 2.4 shows
no rest, and card 2.1 counts the part as zero. In a period with a part of too
few periods, card 2.1 shows that part in its own row, so its rest is smaller.

**The cash bridge.** Card 2.3 runs from net income to the net change in cash
for one period: the newest pinned period that its select lists, or else the
latest period of the select. On a phone the select lists the latest 5 fiscal
years or 8 quarters, so an older pin leaves the cards on the latest period.
The select in its header pins its period alone. Three sections name their roll-up and its total:

- **Operating**: `NetIncome`, plus `DepreciationAmortization` and
  `ShareBasedCompensation`, plus "Working capital and other", the rest of
  `OperatingCashFlow`. Then the total.
- **Investing**: minus `CapitalExpenditures`, then free cash flow, then the
  rest of `InvestingCashFlow` as "All other investing".
- **Financing**: minus `ShareRepurchases` and `DividendsPaid`, then the rest
  of `FinancingCashFlow` as "All other financing".

Then `ExchangeRateEffect` when it is not zero, and the net change in cash, the
sum of the roll-ups and the exchange rate effect. The color of a bar says what
it does to the cash. A step runs from the running total, in `chart-1` when it
adds cash and in `chart-3` when it takes cash away, whatever its section. A
total is a `muted-foreground` bar from zero, and free cash flow an ink
(`primary`) one. A step of zero moves no cash and takes the color of a total. The bridge
has no legend: each row names its line and its signed amount. A missing line
takes no row, and the "other" row of its section holds its amount. Without net
income or a roll-up, the card says that the file lacks a line of the bridge.
The bridge is derived when a line that it reads is a derived quarter. It then
draws hatched bars on the color of the row, and a line under the bridge says why.

The zero line sits where zero falls on the axis. When the running total falls
below zero, a faint `stripe` tint covers the part of each row below zero. Each
step draws a dashed `muted-foreground` mark where it starts, so a step that
crosses zero never reads as a bar from zero. The axis reaches at most twice the
largest bar from zero on each side of zero. A step past that bound draws to the
bound and ends in a break mark in the color of the row, and its amount keeps the full
value ([ADR 0020](./docs/adr/0020-bound-the-axis-of-the-cash-bridge.md)).

A click or a tap on a row opens "The Filed Facts of a Value" for that row in the
period of the bridge. The "Facts" button in the header opens the first row, and
the selects of the view reach every other row and period. The view keeps the
sign of the row, so a capital expenditure reads below zero. An "other" row shows
its total and each line that the bridge takes out of it. The net change in cash
names the exchange rate effect when the file lacks it, because the sum leaves it
out. On a phone each row is at least 44 px tall.

**Free cash flow against another measure.** Card 2.4 sets free cash flow
against one measure, which a switch picks: net income, capital expenditures,
long-term debt, the margin, or free cash flow minus share-based compensation.
It states the ratio of the period of the bridge in large mono figures, such
as `102.9%` of net income or `0.5 years` of free cash flow to repay the
long-term debt, then draws the lines. Against debt, the quarterly view sums the
free cash flow of the latest four quarters. A ratio whose divisor is not above
zero is a `—`. The caption names the currency, or `percent` for the margin. A
measure with no value in the window stays off the switch.

The "Facts" button of card 2.4 opens "The Filed Facts of a Value" for the first
line with a value in the period of the bridge. If no line has a value there, the
button opens the latest value. The selects of the view reach each other value of
the lines. A sum of four quarters lists the lines of each quarter. The margin
first writes the free cash flow with its formula, then divides it by the revenue.
The stated ratio has no view of its own.

Free cash flow against payouts is card 1.4 on Overview and card 4.4 on
Shareholder returns, so card 2.4 does not repeat it.

**The balance sheet cards.** Cards 2.3 and 2.4 of the balance sheet state the
newest pinned period of the view, or the latest period, and name it in their
header.

- **What It Owns and Owes.** Card 2.3 splits the balance sheet by term, as
  the balance sheet itself does. Total assets split into `CurrentAssets` and
  the non-current assets, the rest of `Assets`. `LiabilitiesAndEquity`, or
  liabilities plus equity, splits into `CurrentLiabilities`, the non-current
  liabilities (`Liabilities` minus `CurrentLiabilities`), `Equity`, and the
  other liabilities and equity, the rest of the total, such as
  noncontrolling interest. A file without a current line keeps its whole in
  one part. A part of zero takes no slot.
- **Two columns, one scale.** When both wholes stack, the card draws the
  assets and the liabilities and equity as two columns of the same scale,
  each part as tall as its amount. The assets take `chart-1`, the
  liabilities `chart-4`, equity `chart-2`, and the other liabilities and
  equity `chart-5` (see "Balance sheet sides keep one color" in §3). Each
  part takes a tint of its hue mixed into the card: 65% for the current
  parts and 45% for the others. Every label in the card takes the text
  color. Up to 65%, the text color holds 4.5:1 on each hue in both themes,
  and the token checks in CI keep it so
  ([ADR 0033](./docs/adr/0033-balance-sheet-side-colors.md), Amendment 2). A band between the columns, ruled above and below in
  `foreground`, spans the current assets and the current liabilities. Its
  label names the chip that is on and states its figure. By default that is
  the working capital (`CurrentAssets` minus `CurrentLiabilities`). A
  working capital below zero draws the same neutral band and states its
  amount with its sign. A band shorter than 2% of the column draws as one
  rule of 1 px. The label sits under the band. When the band ends in the
  last fifth of the column, it sits above the band, and when neither has
  room, it sits inside the band. A table under the columns states the
  amount and the share of each part. The current assets and the current
  liabilities keep their exact heights, so the band states the working
  capital. A current part under 5% of the column writes nothing. The other
  parts of a whole draw at least 8% of the column for each of their rows,
  so an open part has room for a name on each row. The larger parts give
  the room, each in proportion to its excess over its floor. The rows of an
  open part share the height of that part in the same way. When the column
  lacks room for 8% per row, or an open current part lacks it, each row of
  an open part draws at least 5% and writes its name in a type of 10 px. A
  closed part keeps 8% while the column has room for it. When an open part
  lacks room for 5% per row, its rows share its height equally, and a row
  under 5% writes nothing. A part of 15% of the column or more writes its
  amount as well, and the table keeps the exact amounts.
- **The pointer previews a part.** The pointer on a part or its table row
  fills the row of its line in card 2.1 and fades every other part. A faded
  part draws at 40% and gray, so its hue never reads as the tint of the
  lit part. The pointer between the columns, or off the columns and the
  table, clears it.
- **A click opens a part into its parts.** A click on a part puts its named
  lines in its place, and a click on one of them folds it back. The last row,
  such as "All other current liabilities", holds the rest of the part, so the
  rows add up to it. Card 2.3 names fewer lines than card 2.1, so this row can
  hold more than "Other current liabilities" of card 2.1. A part opens only when the file holds one of its
  named rows and no row is below zero. Its rows take the tint of the part,
  each 15 points less than the row above it, down to 20%. The pointer on one
  of the rows lights its row in card 2.1, or the nearest row above it that
  card 2.1 shows. A click ends the preview, since the part under the
  pointer leaves the column. Each open part
  shows a chip above the columns, such as "Current assets ×", and its ×
  folds the part back. In the table under the columns, the name of a part
  that opens is a button with a chevron and `aria-expanded`, which is the
  path for the keyboard, and the open rows sit indented under it. The
  working capital band keeps its place while a current part is open.
- **A chip under the columns picks a measure.** The first chip under the
  columns, "Working capital", states the working capital and is on while no
  ratio applies. Its formula reads "Current assets − Current liabilities".
  A press on it turns the ratio off, and a press while it is on keeps it
  on. The chips "Current ratio", "Quick ratio", "Cash ratio", and
  "Liabilities to equity" state their ratios and turn one on or off. While
  one is on, the parts above the line and below it keep their color, and
  the other parts fade to 40% and gray, as under the pointer. The current
  ratio counts the current assets over the current liabilities. The quick
  ratio counts the cash, the short-term investments, and the receivables,
  and the cash ratio the cash and the short-term investments, each over the
  current liabilities. Liabilities to equity counts the total liabilities
  over the equity. It needs the total liabilities line, or the current and
  the non-current lines, and an equity above zero. It differs from the
  "Debt to equity" tile of the capital structure, which counts debt alone.
  An open part passes its role to its rows. The quick and the cash ratio
  count rows of the current assets, so their chips draw dim and dashed
  while the current assets are folded, and a line under the chips says that
  a press opens them. A press on such a chip opens the current assets and
  turns the ratio on. A file that lacks a line a ratio counts states no
  such ratio, since the line hides in the other current assets. Current
  assets that open into no rows state neither ratio. The rows that the
  ratio leaves out, such as the inventory, draw hatched with lines of the
  card color. The band label names the chip that is on. A line under the
  chips states its formula. Each sum of lines in the formula stands in
  parentheses. A "?" opens one sentence on what it tells. The pointer on a
  part previews that part over the ratio. A ratio applies only while the
  period states it and its part is open. A period shows a chip only for a
  ratio it states, and a ratio that does not apply fades no part. The ratio
  applies again in a period that states it, or when its part opens again.
- **A negative part draws side by side.** Parts stack only when none is
  negative
  ([ADR 0010](./docs/adr/0010-stack-only-parts-that-cannot-be-negative.md),
  Amendment 1). A whole with a negative part, such as negative equity, or
  with named parts that add up to more than its total, draws a bar per part
  in its table from one zero line, and a sentence names the cause. When
  either whole does not stack, neither draws a column. A whole that stacks
  draws one horizontal bar of its parts above its table instead. A whole
  without a total above zero draws no bar.
- **Change in a Year.** Card 2.4 states the change of cash and investments,
  receivables, property, plant and equipment, goodwill and intangibles,
  accounts payable, long-term debt, and equity against the fiscal year before,
  or the quarter four quarters before. Each change is a bar from a center line
  in the ink of the text, `chart-1` when the line grew and `chart-3` when it
  shrank, on one scale for the card. A missing change reads `—`. Without a
  period a year before, the card says so.
- The pointer on a row of either card fills the row of its line in card 2.1.
  The total long-term debt has no row of its own, so it fills the row of the
  long-term debt. If the table has no such row, it fills none.

### Segments

Segments reads `segments`, `large_customers`, and `dependent_companies`, and is annual only.

| Card | Form and series | Gold field |
| ---- | --------------- | ---------- |
| 3.1 Revenue by Segment | Stacked bars, one part per segment | `segments[].revenue` |
| 3.2 Operating Income by Segment | Bars side by side, one per segment, losses below the zero line | `segments[].operating_income` |
| 3.3 Latest Fiscal Year by Segment | A table: revenue, operating income, operating margin | `segments[].revenue`, `segments[].operating_income` |
| 3.4 Operating Margin by Segment | Lines, one per segment | `segments[].operating_income` over `segments[].revenue` |
| 3.5 Revenue Flow by Segment | A Sankey chart of one fiscal year, from the segments to the net income. A switch shows "Operating Income Flow by Segment" in its place, and for a bank or an insurer "Revenue Flow by Source" | `segments[].revenue`, `segments[].operating_income`, `financials.annual` |
| 3.6 Large Customers | A table of one fiscal year: customer, share of revenue, annual report | `large_customers` |
| 3.7 Companies That Rely on [the company] | A table: company, share of its revenue, annual report | `dependent_companies` |

The numbers follow the cards that the tab shows, so a card that does not show leaves no gap. For
example, card 3.7 is 3.6 for a company without large customers in its file. For a company without
segments, the first card is 3.1. The text below names the cards by the numbers of the table.

A segment shows its `full_name`, or its `name` if the file holds no `full_name`.
A segment that a company renamed or stopped
leaves a gap, as §3 "Charts" says. The charts order the segments by their
latest revenue: a segment that reports in a later year comes first, and the
larger revenue of the same year comes first. A company with more than five
segments keeps four and folds the rest into one "Other" part, as §3 "Chart
colors" says ([ADR 0016](./docs/adr/0016-fold-segments-past-four-into-other.md)).
Cards 3.1 to 3.4 show the fiscal years from the first to the last year with a
value on the chosen axis, and card 3.3 shows the last of them. Each figure
header of card 3.3 sorts its column. The first press sorts descending, so the
largest figure leads. The second press sorts ascending, and the third returns
to the order of the charts. A missing
figure goes last. The "Other" row sums several segments, so it stays last in
every sort. The header and the cells of the sorted column take a 40%
`accent` tint, and the header carries `aria-sort`. A switch of the axis or of the parts view resets the sort. Card 3.1 sets
its parts side by side when a revenue is negative. The operating margin of a
segment is a dimmed `—` when a value is missing or the revenue is not above
zero. Card 3.4 draws margins to scale between −100% and 100%, as §3 "Form"
says. The Business axis is the default. A switch above the cards shows the
geographic segments and the products when the file holds them, in that order
([ADR 0027](./docs/adr/0027-products-on-the-switch-parts-in-their-own-view.md)).
On the Product axis, the titles name a product, such as "3.1 Revenue by
Product", and the first column of card 3.3 reads "Product". Companies report
revenue only per product, so cards 3.2 and 3.4 show no values. A muted note
under cards 3.2, 3.3, and 3.4 says "Companies report no operating income per
product." A company can file a product for the whole company, and again inside each
business segment. In a year in which a product of the whole company holds a revenue other than
zero, the cards show only those products. In another year, a product is the sum over the business
segments. If no segment holds a revenue in that year, a zero of the whole company stays.

**The filed facts.** Cards 3.1, 3.2, and 3.4 open "The Filed Facts of a Value". A click
or a tap on a bar of cards 3.1 and 3.2 opens it for the value of the bar. With two or more
segments, a hint under the chart says so. The "Facts" button opens it for the latest value of
the first segment that has one. A
margin shows the operating income and the revenue that divides it. "Other" shows each
segment that it adds. If only business segments
file a product, the view shows the amount of each segment.

**The saved image.** In the view of the parts of one segment, the title of the picture names the
segment, such as "Revenue by Business Line of Google Services". In the geographic view, it reads
"Revenue by Geographic Segment", because the picture has no switch that says so. The name of the
file follows the title.

Card 3.3 shows a figure column only if one of its rows holds a value. So a
company that reports no operating income per segment gets the column "Revenue"
alone. A row without a value in a shown column has a dimmed `—`. Each segment
shows its full name, and a long label of card 3.5 wraps.

On the Business axis, a segment with parts (the `subsegment` entries whose
`parent_member` names it) carries a link in its row of card 3.3. The page calls
a part a business line, and the link names their count, such as "4 business
lines ›". The count covers the parts with a value in the latest fiscal year of
the parts. A long name in card 3.3 wraps at the widths of a "Data" table (§3
"Charts"), and the link then moves under it. The link opens the parts of that
segment: a button "‹ Business segments" and the title "Business lines of
<segment>" replace the switch, and cards 3.1 to 3.5 show the parts, titled by
business line, such as "3.1 Revenue by Business Line". If no part holds an
operating income, a muted note under cards 3.2, 3.3, and 3.4 says "The company
reports no operating income for these business lines." No card adds a part to
its segment. The title of the parts takes the focus when the view opens, and the
link of the segment takes it back when the button returns to the business
segments. A segment shows the link only if card 3.3 lists it: a segment folded
into "Other", or one with no value in the latest fiscal year, offers no parts
([ADR 0027](./docs/adr/0027-products-on-the-switch-parts-in-their-own-view.md)).

Card 3.5 spans both columns. It follows the switch and the parts view, and its
parts and colors are those of card 3.1, with two exceptions. A segment with no
revenue in any year takes no part in the fold into "Other", and "Other" sums
the folded segments that hold a revenue in the year. A year that this fold
leaves with fewer than two parts folds on its own, and its parts take the
colors in their own order
([ADR 0016](./docs/adr/0016-fold-segments-past-four-into-other.md)). A picker
lists the fiscal years, newest first, and the chosen year stays on another axis
that holds it. The segments flow into the total revenue, which splits into the
cost of revenue and the gross profit. The gross profit splits into the
operating expenses and the operating income. The operating expenses split into
R&D and SG&A. The page has no separate flow of the income statement
([ADR 0051](./docs/adr/0051-split-operating-expenses-in-the-segment-flow.md)).
The operating income pays the income tax, other income joins it, and the flow
ends at the net income. "Other income, net" is the net income plus the tax less
the operating income, so it includes the interest expense. "Other income and items" and "Other expenses and items"
also hold what card 2.3 calls "Other items". On a phone, the revenue splits into
the costs, the expenses, and the operating income at once.

- **"Unassigned revenue"** is a source that holds the revenue that no segment
  names, for example when the file misses a product in one year.
- **"Other and eliminations"** takes flow from each segment in proportion when
  the segments add up to more than the revenue. A note names the difference in
  both cases.
- **A loss** is a red source. An operating loss pays for the expenses, and a
  net loss pays for the operating loss, the tax, and the other expenses. An
  operating income above the gross profit takes the rest from a green source
  "Other operating income". When such a source feeds the operating result, the
  cost of revenue draws on top, so its band does not cross the source.
- **The split of the operating expenses** follows the lines of the file. With no
  SG&A, "SG&A and other" holds the rest after R&D, as on card 2.3. With an SG&A,
  "Other operating expenses" holds a rest. The expenses stay one node when the
  file holds neither line, when a line is negative, or when the lines hold more
  than the expenses.
- **A missing line** shortens the flow. With no cost of revenue, one node
  "Costs and expenses" holds every cost. The same node holds every cost when
  the reported cost and gross profit do not add up to the revenue. With no
  income tax, one node "Tax and other expenses" holds the tax and the other
  expenses.
- **The parts of a segment** flow into the revenue of that segment, and on into
  its costs and its operating income when the file holds one. No file holds the
  net income of a segment.
- **A year with fewer than two parts** shows the reason in place of the chart
  and names the views that have a flow. It has no "Data" button.

A switch above the chart, "Revenue" and "Operating income", shows who earns the
profit. It shows only when two segments hold an operating income in one fiscal
year. The chosen flow stays when the reader comes back from a view without one.
The segments that earn flow into "Segment profit", which flows into the
operating income and on to the net income
([ADR 0050](./docs/adr/0050-operating-income-flow-by-segment.md)). A segment
keeps the color that it has in card 3.1. A segment that card 3.1 folds into
"Other" takes a color that no other segment of this flow holds. When no segment
holds a revenue, the card shows this flow with no switch.

- **A segment with a loss** is a red outflow of the segment profit, such as
  "Reality Labs loss".
- **"Costs outside the segments"** takes what the segments earn above the
  operating income of the company. When they earn less, a source "Income outside
  the segments" adds the rest. A note names the difference in both cases.
- **An operating loss** is a red source that pays for the losses and costs that
  the segment profit does not cover.
- **A share** is a share of the segment profit.
- **A year in which no segment earns** shows the reason in place of the chart.

For a bank or an insurer, card 3.5 follows the income statement of the industry
([ADR 0059](./docs/adr/0059-bank-and-insurer-flow-from-the-revenue-sources.md)).
A switch, "Segments" and "Sources", selects the left side of the chart.
The right side is the same for both. The card opens with the segments. If the
latest fiscal year of the company has fewer than two, it opens with the revenue
sources. A file
with no segments shows this card under the line that says so.

- **A bank:** the interest income pays the interest expense, and the rest is the
  net interest income. It joins the noninterest income into the net revenue. The
  net revenue pays the provision for credit losses and the noninterest expense,
  and the rest is the income before tax. On a phone, the flow starts at the net
  interest income.
- **An insurer:** the premiums earned, the net investment income, and "Other
  revenue" join into the total revenue. It pays the benefits, losses and
  expenses, and the rest is the income before tax.
- **The end:** the income before tax pays the income tax, and the rest is the net
  income. "Other items" holds what is left, such as discontinued operations.
- **An amount below zero changes its side.** A negative provision is a green
  source "Release of credit losses". A source below zero, such as "Net
  investment loss", takes flow from the other sources. A loss before tax and a
  net loss are red sources, as for the other companies.
- **A missing or incomplete line:** "Other expenses" holds the costs that no line
  names. "Other income" holds the amount by which the lines exceed the revenue
  less the income before tax. With no income before tax in the file, the chart
  adds the income tax to the net income, and a note says so. If the file also
  lacks the income tax or the net income, the flow ends at the revenue. A missing
  net interest income is the interest income less the interest expense, and a
  note in the view of the sources says so.
- **A revenue before the interest expense,** as some banks report it, starts at
  the interest income, and the interest expense is a cost. If the file lacks that
  expense, the node for the rest of the costs holds it, and the revenue still reads
  "Total revenue".

Card 3.6 lists the large customers that the annual report of one fiscal year names, with the largest
share first. The share is a share of the total revenue of that year. The card opens with the newest
fiscal year that has a customer. If there are more years, a picker lists them, newest first. The
card prints the name as filed, such as `Customer A`, and never says who is behind it. If the list of
companies holds the customer, the name links to its page by its first ticker, or by its CIK if it
has no ticker. Any other name stays text. Each row links to the annual report on SEC EDGAR with the
word "Report", so all three columns fit on a phone. A group of customers, such as `Ten Largest
Customers`, is no single customer. So the groups follow the single customers, under a row "Groups of
customers". A "?" after the title opens a text. It says what the card shows, and that a company does
not have to name its customers. A note says that `Customer A` can stand for another customer in
another year, and that shares can overlap. The card gives no sum. If the last fiscal year has no
large customer, the caption of the newest year says "none in our data after" that year. It does not
say that the company has none, because a report can state a share that the file does not hold. The
card spans both columns. It does not follow the switch, and the view of the parts of one segment
does not show it. A company with customers and no segments shows it under the line that says so. A
file without customers shows no card.

Card 3.7 lists the companies that name this company as a large customer, with the largest share
first. Its title names the company, such as "Companies That Rely on WALMART INC.". A "?" after the
title opens a text that says what the card shows. The share is a share of the revenue of the company
in the row. The text of the link to the annual report is its fiscal year, because the years of the
rows can differ. The file holds 10 companies at most. If there are more, the caption gives the
count, such as "the 10 largest of 21 shares". The note says that the real number can be higher. As
in card 3.6, a name links to its page only if the list of companies holds it. The name is in
capitals, as on every other page. The card spans both columns and does not follow the switch. The
view of the parts of one segment does not show it. A company without segments shows it under the
line that says so. A file without such companies shows no card.

### Shareholder Returns

Shareholder returns reads `financials.annual`, `shares`, and `share_counts`. It has no period
switch. Cards 4.1 and 4.2 span the full width, and cards 4.3 and 4.4 share a
row on a desktop.

| Card | Form and series | Gold field |
| ---- | --------------- | ---------- |
| 4.1 Common Shares Outstanding | Bars per quarter end from zero, the latest in `primary`. Under them, a short bar chart of the change against the quarter before | `shares.shares_outstanding`, or `share_counts` for a class |
| 4.2 Share Count Bridge | A bridge from the first count of a range to the last, one step per quarter or per fiscal year | `shares.shares_outstanding`, or `share_counts` for a class |
| 4.3 Repurchases vs Stock-Based Compensation | Two lines, repurchases in `positive` and stock-based compensation in `negative` | `lines.ShareRepurchases`, `lines.ShareBasedCompensation` |
| 4.4 Free Cash Flow vs Cash Returned | Two lines | `metrics.free_cash_flow`, `metrics.shareholder_returns` |

**Card 4.1.** A change bar is `positive` when the count falls and `negative`
when it rises, so a buyback reads as a gain to the holder and dilution as a
loss. Its tooltip adds the change in shares, such as `−351.7M shares`, and the
tooltip of a share bar gives the full count. A change needs a balance sheet
date at most 120 days before it, so the first quarter and a gap in the file
draw no change bar. The pointer on a change bar lights its quarter and the
quarter before it in the shares above, and fades the rest. The pointer on a
share bar lights nothing below.

A drag across the share bars picks a range of quarters, as a stock chart does.
A phone picks it by two taps, on the first quarter and then on the last, and
the keyboard by Shift and an arrow key. A band in the color of the change
covers the range, `positive` for a fall and `negative` for a rise, and a dashed
line marks each end. The bars outside the range fade, and so do the changes
outside it. A line above the bars states the change in large mono figures, in
the color of its sign: the percent, the shares, and the range, such as
`−11.5%  −1.9B shares  Q4 FY2021 → Q4 FY2026`. Without a range it states the
latest count in Inter (§2). A click on the plot, a click outside it, or `Escape` clears the
range. Only a chart of levels takes a range, and a chart that pins periods
takes none ([ADR 0026](./docs/adr/0026-pick-a-range-on-charts-of-levels.md)).

For a company without quarters, cards 4.1 and 4.2 count per fiscal year end. The
caption says "year ends", and a change is against the year before, 350 to 380
days earlier. Card 4.2 takes one step per year, and covers the latest year without
a range. The texts below then say "latest year" in place of "latest quarter".

When a company files its classes for a later quarter end than its total, card
4.1 shows one class at a time. A line says "The company files no total for the
latest quarter, so the card shows one class at a time", and a row of buttons
picks the class. A long class name wraps in its button. A company with one class
and no total gets a line that names the class, and no button. The card opens on
the class with the largest latest count, and an older total is the last button,
"All common shares". The counts are adjusted
for splits, and the card calculates no sum of the classes
([ADR 0049](./docs/adr/0049-one-row-per-filed-share-count.md), Amendment 1). Card 4.2 counts
the picked class too. Card 1.6 then reads "The company files no
total for the latest quarter, only its classes." under its chart.

The "Facts" button of card 4.1 opens "The Filed Facts of a Value" for the latest quarter, and
its select reaches the others. The view shows the total, or the class that the reader picked.
It calculates the count as the view of card 1.6 does. A bar opens nothing, because a drag on
the bars picks the range. Card 4.2 steps between the same counts, so it has no button of its own.

**Card 4.2.** The bridge covers the range of card 4.1, or the latest four
quarters without one. It starts at the first count, steps by each change, and
ends at the last count. A range of up to eight quarters takes a step per
quarter, and a longer range a step per fiscal year. A year that the range holds
in part names its quarters, such as `FY2021 (2 q)`. A count is a `chart-1` bar,
as in card 4.1, and a step is `positive` for a fall and `negative` for a rise.
Each step states its change in shares and in percent of the count before it.
The axis starts below the lowest count, so a step of 0.5% still shows, and
each count ends in a break mark.

**Card 4.3.** A faint tint fills the room between the lines, in the color of
the line on top. Under the legend focus, a piece of the tint fades with the
line on top of it. The legend states the latest value of each line in large
mono figures, and a year with no value reads `—`. The "Facts" button opens "The Filed
Facts of a Value" for the latest repurchases, and its selects reach the stock-based
compensation and every other year.

**Card 4.4.** The card states the share of free cash flow returned in the
latest year that has one, in large mono figures, such as `75.1%` of free cash
flow returned. A year whose free cash flow is missing or not above zero has no
share. The tooltip of cash returned adds the share of that year. The "Facts" button
opens "The Filed Facts of a Value" for the latest free cash flow, and its selects
reach the cash returned and every other year. The stated share has no view of its own.

### Capital Structure

Capital structure reads `financials.annual`, `share_counts` and `shares`, and
is annual only.
[ADR 0021](./docs/adr/0021-capital-structure-tab.md) records why the tab
holds the ladder and why it sits before Filings.

| Card | Form and series | Gold field |
| ---- | --------------- | ---------- |
| 5.1 Debt Maturity Ladder | Bars, one series, one bar per maturity bucket of the chosen fiscal year end, four figures above them and a dashed line at the cash | `lines.DebtDueInYearOne` to `lines.DebtDueInYearFive`, `lines.DebtDueAfterYearFive`, `lines.CashAndEquivalents`, `lines.ShortTermInvestments`, `metrics.cash_and_investments` |
| 5.2 Liabilities and Equity | Bars per fiscal year end. The total and the equity side by side, the liabilities stacked | `lines.Liabilities`, `lines.Equity` and their parts |
| 5.3 Liabilities and Equity in One Year | A ring of the parts at one fiscal year end | The same as 5.2 |
| 5.4 Cost of Debt | Bars, one series, a percent per fiscal year | `lines.InterestExpense` over the average of `lines.LongTermDebtIncludingCurrentMaturities` at the start and the end of the year |
| 5.5 Interest Coverage | Bars, two series side by side, a multiple per fiscal year | `lines.OperatingIncome` and `metrics.free_cash_flow`, each over `lines.InterestExpense` |
| 5.6 Shares by Kind and Class | One row per filed share count, with small bars per fiscal year end on its own scale. It spans both columns | `share_counts` |
| 5.6 Share Classes, for a file with no filed share counts | Bars per quarter end, or per fiscal year end for a company without quarters, the classes stacked. Only for a company with two or more classes | `shares.classes`, and `shares.shares_outstanding` in the "Data" table |

A fiscal year switch opens the tab, across both columns. It offers the
latest five fiscal years in `font-monospace`, oldest first, and opens on the
latest. A press on a year moves the strip, card 5.1, the ring of card 5.3 and
the figures of card 5.6 to that year. Cards 5.2, 5.4 and 5.5 keep every year and draw a `bg-stripe`
band behind the bars of the chosen year. The switch does not wrap, and all five years fit one row on a 390 px phone.

A strip of six ratios at the chosen fiscal year follows the switch, above the
cards and across both columns. It has no card number, because it is not a
card. A 2 px `foreground` rule tops it. Each tile gives the label, the value
in `font-monospace`, small bars of up to eight fiscal years that end at the
chosen year, with its bar full and the others at 40%, and a note. On a desktop the six tiles fill
one row. On a phone they fill two columns.

The bars of a ratio with no value below zero stand on the bottom of the plot.
If a year is below zero, its bar hangs under a zero line, a hairline in
`border` that reaches 3 px past the bars. Examples are a loss in interest
coverage and a year with net cash. The bars on both sides share one scale, set by the values of that ratio, and are filled.
A value other than zero draws at least 2.5 px, a zero draws a 1 px mark, and a
missing value draws nothing. The plot keeps its height in every case, so the
six tiles stay aligned. The strip carries no line on raised marks, because its
bars show the trend and no amount
([ADR 0039](./docs/adr/0039-small-values-draw-at-a-floor.md), Amendment 3).

| Ratio | Value | Gold field |
| ----- | ----- | ---------- |
| Debt to equity | Debt over equity, such as `0.70×` | `lines.LongTermDebtIncludingCurrentMaturities` over `lines.Equity` |
| Liabilities to assets | A percent, such as `72.3%` | `lines.Liabilities` over `lines.Assets` |
| Net debt | Debt less cash and short-term investments. Below zero it reads `Net cash $2.1B` | The debt, `lines.CashAndEquivalents`, `lines.ShortTermInvestments` |
| Interest coverage | Operating income over interest expense, such as `50.9×`. A loss gives a negative multiple | `lines.OperatingIncome` over `lines.InterestExpense` |
| Current ratio | Two decimals, such as `1.02` | `lines.CurrentAssets` over `lines.CurrentLiabilities` |
| Debt over free cash flow | Years, such as `0.57 yrs` | The debt over `metrics.free_cash_flow` |

The note gives the change on the fiscal year before, such as `▼ 0.53× on
FY2025`, in `chart-1` blue for a rise and for a fall alike, because a rise is
good for one ratio and bad for another. A percent changes in points. The
arrow follows the figure on screen, so a fall in net cash reads `▼`. A ratio
whose input is missing, whose bottom is zero or below, or whose top is below
zero where a negative value means nothing, reads a dimmed `—`. Its muted
note names the input that keeps it from a value, such as "No interest
expense for FY2026" or "Free cash flow is −$3.0B". Net debt with no cash
line reads `—` too, because a missing cash line does not mean no cash.

A "?" follows the label of each ratio. It opens one text under the strip, over
its full width, in an `accent` box, through the `grid-template-rows`
transition. The text starts with the name of the ratio, gives its formula, and
says what the ratio means. One text is open at a time: the "?" of another ratio
swaps the text, and a second press closes it. If the text lies outside the
screen, such as below a top tile on a phone, the page scrolls until it shows.

Card 5.1 shows the debt due in each of the five years after the chosen fiscal
year end, and the debt due later. Its values are instants at that fiscal year
end, so the caption names the fiscal year and its end date. The buckets run
nearest first in the chart and in the "Data" table, labeled by the fiscal year
in which they fall due, such as `FY2027`, and `Later`. The axis writes the
short form, such as `FY27`, so all six labels fit on a phone. The tooltip of
`Later` names the month after which it falls due, such as `After Sep 2031`. A fiscal year
label without a year keeps `Y1` to `Y5`. A bucket that the company
did not tag draws no bar and reads as a dimmed `—`. Above the chart, four
figures give the debt due within one, three and five years, each with its
share of all the debt in the ladder, and the cash and short-term investments
on the same date. A bucket that the company did not tag counts as none in a
sum. The chart draws the cash as a dashed `chart-2` line, labeled with the
amount and the date, on the scale of the bars. A "?" after the title opens
what the ladder counts and what the line is. A click or a tap on a bar opens
"The Filed Facts of a Value" for its bucket. "Facts" opens the nearest bucket with a value. The
select of the view reaches each other bucket and the cash. When the chosen fiscal
year has no bucket, card 5.1 shows one line that names that fiscal year and
draws no chart.
Cards 5.2 and 5.3 open on the total: the liabilities and the equity. On
card 5.2 a switch above the chart, or a click on a bar of a side, shows the
parts of that side. Card 5.3 has no switch: a click on the slice or the
legend entry of a side shows its parts. A side with parts but no
total, or a total of zero, has neither, so a button under the ring, such as
"Show the parts of liabilities", opens it. The parts of the liabilities are the
accounts payable, the debt due within a year, the other current liabilities,
the long-term debt, and the other non-current liabilities. The parts of the
equity are the paid-in capital and other, the retained earnings, and the
other comprehensive income. A part named "other" is the rest of its whole
after the parts that the file holds. In a year without a line for the
non-current liabilities, their whole is the total liabilities less the current
liabilities. If one of those two is missing too, the other non-current
liabilities stay empty. The debt due within a year is the long-term debt with
its current maturities less the long-term debt. The
liabilities stack, since no tagged part of them can be negative. A rest
below zero, from a tagging mismatch, draws below the zero line. The total
and the equity draw side by side, since equity and its parts can be
negative. Card 5.3 shows the fiscal year of the switch, and its caption names
that year and its end. The ring reaches only the five years of the switch. Card
5.2 and the "Data" table of card 5.3 hold the older years. On card 5.3 each
side opens on its own, so the parts of the liabilities can stand next to the
equity, and both sides can be open at once. Each open side shows a chip
above the ring, such as "Liabilities ×", and its × closes that side, as the
chips of card 2.3 fold a part back. The whole in the hole stays the
liabilities and the equity. The liabilities keep `chart-4` and the equity
`chart-2`, in card 5.2 at the total too. The parts of an open side step from the full color to a tint
of 45% color and 55% card, so each side still reads as one arc, and each
part stays opaque. Each share in the legend is of
the whole in the hole, a negative part included, so a part keeps its share
when the other side opens.
Card 5.4 divides the interest expense of a fiscal year by the average debt
at its start and its end. So the first fiscal year of the file has no rate,
and neither has the first one after a move of the year end.
A "?" after the title opens what the rate counts. The interest expense
holds the interest on the long-term debt, and also on short-term borrowings and
finance leases. It leaves out the interest added to the cost of assets, so the
rate can differ from the coupons. A rate reads a dimmed `—` when an input is missing, or when the
interest expense or the average debt is not above zero. Its
"Data" table adds the interest expense and the debt under the rate.
Card 5.5 draws the operating income and the free cash flow over the interest
expense side by side. A multiple reads a dimmed `—` when an input is
missing, or when the interest expense is not above zero. Its "Data" table
adds the three amounts under the multiples.
A click or a tap on a bar of card 5.4 or 5.5 opens "The Filed Facts of a Value".
The "Facts" button opens the chosen fiscal year, or the latest year with a value if
the chosen one has none.
Card 5.6 gives one row to each share count that the company files, at the
latest six fiscal year ends. It calculates no sum, because two counts can hold
the same share, such as Class A and "Class A and Class B"
([ADR 0049](./docs/adr/0049-one-row-per-filed-share-count.md)). A row holds
the name, small bars on its own scale, the value at the chosen fiscal year in
`font-monospace`, and a note. The bar of the chosen year is full and the others
stand at 55%. A count that is not zero draws at least 3 px on the 44 px plot,
and the line of §3 on raised marks then shows. A zero draws a 1 px mark, and a
year with no count draws nothing. The tooltip and the "Data" table give the
exact count.

- **Groups.** The rows sit under their kind, in this order: common shares in
  `chart-1`, preferred shares in `chart-2`, redeemable shares in `chart-5`,
  treasury shares as "Held by the company" in `chart-3`, and "Bought back in
  the year" in `chart-4`. The first three show the shares outstanding, or the
  shares issued when the company files none outstanding for the latest year. A
  group with no count above or below zero does not show.
- **Order.** The count of the whole company comes first, then the larger value
  at the chosen year. A group shows five rows at most. "Show N more" opens the
  rest, where a row with no count or a zero at the chosen year also sits. A
  single leftover row shows without the button.
- **Note.** It gives the change on the year before, such as `−3.0% on FY2025`,
  "no change", "none left", or "none" before the first issue. A row with no count at the chosen year reads a
  dimmed `—` and names its last year with one. Shares bought back give no
  change.
- **Splits.** The counts stay as filed. When a split lies between two years,
  the note says "split since FY2024" in place of a percent, and a line under
  the card names the first filing that shows the split.
- **Bought back.** A value shows only when its period covers the fiscal year,
  350 to 380 days.
- **The equity statement.** A count on a component of equity shows only when
  no count of its concept on the company or a class reaches the latest year.
  Its name ends in "from the equity statement". A component stays out when
  another component holds all its values.
- **The filed facts.** A click or a tap on a bar opens "The Filed Facts of a Value" for the
  value of the bar, and a hint under the rows says so. The "Facts" button opens the first row
  with a value at the chosen fiscal year. If no row has one, it opens the latest value of the
  first row. The selects reach every row and year, including a row behind "Show N more".

For a file with no filed share counts, card 5.6 stacks the shares outstanding
of each class at each balance sheet date of `shares`. The counts are adjusted
for splits, as in card 4.1. Each class
takes its name in the file, such as "Class A". The classes take `chart-1`,
`chart-2` and on, in the order of the file. Past five classes, the fifth and later fold into
"Other classes" in `chart-5`. "Other classes" adds the counts of the folded
classes on a date. On a date where any folded class has no count, it draws no
part, as a shown class does. A company with no class or with one class shows
no card 5.6, and neither does a file with no count of any class. The dates run
from the first to the last date with a count of any class. On a date where
some classes have a count and others have none, the classes with a count
stack and a class with none draws no part. So the bar of that date is lower
than all the shares, and the "Data" table reads a dimmed `—` for that class.
The chart draws no estimate in the gap, because the file holds none. A "?"
after the title says so. The "Data" table adds all the shares outstanding
under the classes, so a reader can compare the stack with the whole.

Figures above this stack give each class at the end of the chosen
fiscal year: its shares outstanding in short form, such as `2.19B`, and its
share of the sum of the classes, such as `86.4% at FY2025`. A share shows
only when every class has a count on that date. A share above zero that
rounds to `0.0%` reads `<0.1%`, and a share below one that rounds to
`100.0%` reads `>99.9%`, so no class reads as empty and no class reads as
all the shares. The figures fold the classes as the chart does. A class with
no count on that date reads a dimmed `—`. If `shares` holds no date at the
end of the chosen year, the card shows no figures. The chart keeps every
quarter end, so the bars sit close. A band marks the date that ends the chosen
fiscal year.

### Filings

| Card | Form | Gold field |
| ---- | ---- | ---------- |
| 6.1 Filings We Read | The annual and quarterly reports, also on forms 20-F and 40-F. Filter chips by form, each with its count, above a table, newest first | `filings` |

An "All" chip comes first and shows every filing. Pressing the selected form
chip again also shows every filing. Each row shows the form, the fiscal period
and year, such as `Q3 FY2026`, the period of report, the filing date, and the
accession number. A missing fiscal period or period of report is a dimmed `—`.
The accession number links to the filing index on SEC EDGAR, built from the
CIK and the accession number alone. A filing that the file lists twice shows
once. On a phone, the chips scroll sideways in one row, and the table scrolls
inside the card with the form column fixed.

### Waits for Data

These parts stay off the page until their data exists.
[ADR 0005](./docs/adr/0005-company-page-on-the-company-file.md) lists them.

| Part | Waits for |
| ---- | --------- |
| The Valuation tab, and the price and 52-week range in the masthead | Prices: the price vendor of [STA-281](https://linear.app/state-machine/issue/STA-281), accessed 2026-12-04 |
| The Relationships tab | Gold data from 13F filings, Form 4, and 10-K Exhibit 21. Out of scope of the MVP Integration epic |
| The Management tab | Gold data from the proxy statement (DEF 14A). Out of scope of the MVP Integration epic |
| The source card, the "Sources" chip, and the sources index | A schema version of the company file that names the filing of each value |
| Checks by Area, Key Figures, and Profile | A design of their own on the gold data. The checks and ratios that need a price also wait for prices |
| The print summary | The parts above that it prints |

---

## 9. Side by Side

> **Target state.** This section records the Side by Side page that the lead
> approved on 2026-12-04 (Linear STA-706), drawn on the
> [design canvas](https://claude.ai/artifact/6LZs8WQ9nFFAK5q3vj5vJi)
> (accessed 2026-12-04) on the gold fixtures of six companies, in both themes.
> [ADR 0007](./docs/adr/0007-side-by-side-color-slots.md) records why the
> page holds its companies in five color slots.
> [ADR 0009](./docs/adr/0009-legend-focus-fades-the-other-series.md) records
> why a focus fades the other companies. `SideBySidePage` in
> `src/pages/public/` draws regions 1 to 5, the states, and the focus. The build tickets
> of the MVP Integration epic build the rest.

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
| `focus` | Tickers of held companies, separated by commas. | None: every company at full color |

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
  the default. In `focus`, it writes the main tickers in slot order and drops
  an unknown ticker, a ticker of no held company, and a second entry of the
  same company. It leaves out `focus` when it names no company or every held
  company with a known ticker. It cleans `focus` from `companies.json` alone,
  as it cleans `companies`.
- **A change of the view also uses `replace`.** Adding or removing a company,
  picking a metric, period, or scale, or changing the focus leaves no history
  entry. Removing a focused company takes it out of `focus`. Back leaves
  the page.
- **`scale=log` with `operating-margin`** draws a linear axis, because a margin
  can be 0 or less. The URL keeps the parameter, so the next amount metric
  opens on the log scale again.
- **A value of 0 or less turns "Log" off.** The chart draws a linear axis,
  and a muted line under it says why: "The log scale is off, because the chart
  holds a value of 0 or less." The button names that line as its description.
  With `scale=log` the URL keeps the parameter, as it does for
  `operating-margin`.

### Data

The page reads two kinds of gold file
([`gold/DESIGN.md`](https://github.com/ironcapitaleu/arkad/blob/main/gold/DESIGN.md)
in `ironcapitaleu/arkad`, accessed 2026-12-04, defines their fields):

- `companies.json`, to resolve the tickers of the URL to CIKs and to name the
  chips before any company file arrives. The page reads it through the
  `CompanyListSource` port and the hook `useCompanyList`.
- `companies/{cik}.json`, one file per chosen company. A file with a
  `schema_version` that the reader does not know counts as a failed file.

The page reads through the `CompanySource` port (AGENTS.md "Dependency
Injection & Ports") and needs only the `annual` and `quarterly` blocks of
`financials`. The hook `useComparisonSeries` loads the company of each slot,
all in parallel and each once until `retry` asks for it again.
`toComparisonCompany` in `src/lib/sideBySide/series.ts` maps each file to the
series of the metrics:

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
   names, tickers, and CIKs of `companies.json`. The search leaves out the companies
   already chosen. The field opens on its own row under the chips, full width
   on a phone and at most `28rem` wide from 768 px up. Its panel of matches
   sits in the flow of the page, so it moves the metric strip and the charts
   down and covers no text. The search of the empty state does the same. A
   click outside the field closes it only once the click has landed, so the
   content that moves up does not take the click. When no slot is free, the
   button turns off. A chip is the
   legend of every chart of the page. A chip is two buttons side by side: its
   body, a toggle with `aria-pressed`, and its ×. A hover on the body previews
   the focus, and a click sets it, as on a legend entry (§3 "Focus"). The ×
   removes the company. A chip of an unknown ticker, a failed file, or
   another currency takes no focus, and its body is not a toggle. An
   unknown ticker leaves `focus` when the page cleans it. A failed file or
   another currency keeps its ticker in `focus`, so the focus returns when the
   company can take it. While the focus names no loaded company in the
   currency of the chart, or every one, nothing fades and "Show all" hides. The
   chips of the focus in that currency stay pressed. A hover then previews as
   with no focus. A company in that currency takes the focus even if it draws no
   line in the view, because its row in "Latest Fiscal Year" takes the focus too.
   The lines of the other companies then fade.
3. **Switches.** Two toggle groups (§6): Annual and Quarterly, then Linear and
   Log. The scale group hides for operating margin.
4. **Metric strip.** Six tabs (§6) in the order of the table under "Data".
5. **Main chart.** A section titled with the metric, with the unit and the
   range in its caption, and the "Data" button. One line per company. Under
   the plot, one muted line names the source: the periodic reports of each
   company, through the gold files of `as_of`. In the quarterly view, a second line names
   each company with fiscal years but no quarters in the range, such as a foreign company
   that files annual reports only.
   Once every file has loaded, this chart and the three small charts have "Save as image" (§3
   "Charts"). The picture names the companies in slot order. A legend of names replaces the
   readout strip. If a company has no value for the figure, a line under the chart names it. No
   company fades, so the address leaves out `focus`. The address opens the chart as the main
   chart. On the log scale, the title says so.
6. **Three small charts.** The first three of operating margin, net income,
   free cash flow, and revenue that are not the metric of the main chart, on a
   linear axis. They carry no legend and no direct labels, because the chips
   name the colors. The tooltip still names each company.
7. **Latest Fiscal Year.** After a double rule (§4), a table with one row per
   company in slot order. The columns are the end of the fiscal year, revenue,
   revenue growth, operating income, operating margin, net income, free cash
   flow, and capital expenditures. Each row shows the latest annual period of
   its own company. Each header but "Company" sorts its column, as in card
   3.3: the first press sorts descending, the second ascending, and the third
   returns to the slot order. The fiscal year end sorts by date. A missing
   value goes last. The header and the cells of the sorted column take a 40%
   `accent` tint, and the header carries `aria-sort`. The company name links
   to its company page (§8). A company in another currency takes no row. Below 768 px
   the table scrolls sideways and the company column stays in place. A long
   company name wraps at the widths of a "Data" table (§3 "Charts"). A row
   fades with the focus, as a line does.

### Rules for Side by Side

These rules hold for the charts of this page. Where they differ from the
chart rules of §3, §6, and §8, they win on this page: the log scale leaves
out values of 0 or less, the slots can skip a color, the small charts carry no
legend, the tooltip shows one period per company, the latest-value markers hide
while the tooltip shows, and the main chart carries a readout strip in place
of direct labels (see "A readout strip" below).

`ComparisonLineChart` in `src/components/sideBySide/` draws the main chart and
the three small charts by these rules, and `comparisonTable` in
`comparisonChart.ts` builds the "Data" table of each for `ChartCard`.

- **Every metric draws as a line,** amounts too. Five companies over eleven
  years make 55 bars, which no reader can follow as five series.
- **The time axis is a date axis.** Ticks sit on 1 January and name the
  calendar year. Each point sits on the day its period ends, so NVIDIA's
  fiscal year that ends in January sits eleven months left of Amazon's year
  that ends in December. The page never moves a period to another year.
- **The tooltip shows one period per company:** the period whose end lies
  nearest the pointer, within half a period. A tie takes the earlier period.
  Each row names the end date of its period, such as "2025-09-27". Half
  a period is 185.5 days for a year and 49 days for a quarter: half of a
  53-week year and of a 14-week quarter. A company with no period end that
  near takes no row. The tooltip is a grid of rows pinned to the top of the
  plot, on the half away from the pointer, under a title that names the month of the
  pointer, such as "Nearest fiscal year ends to July 2024". Its columns are
  the name, the end date in mono, and the value in mono. A dashed hairline in
  `muted-foreground` follows the pointer and does not snap, because the
  companies share no period. Below 768 px, and on the three small charts at
  every width, the tooltip sits under the plot at full width, so it never
  covers the points it names. Its slot keeps the height of a tooltip with a
  row per company, so the page under the chart never moves. While no date is
  picked, a muted hint in the slot reads "Tap the chart to read a year", or "a
  quarter". With a mouse, the hint under a small chart reads "Point at the
  chart to read a year", or "a quarter". The keyboard moves through the period
  ends of every company, oldest first.
  [ADR 0013](./docs/adr/0013-line-tooltip-shows-the-whole-period.md),
  Amendments 1 and 2, record why.
- **The "Data" table has one column per calendar year** in which a fiscal year
  ends, or per calendar quarter in which a quarter ends. A quarter of a
  52/53-week calendar can end up to 7 days after the month end it stands for,
  so the table moves the end of a quarter back 7 days before it picks the
  column. Apple's quarter that ends on 1 July 2023 sits in Q2 2023. A fiscal
  year never moves. A row header names the company and the month its fiscal
  year ends, such as "NVIDIA, ends January".
- **The log scale shows amounts above 0 only.** Its ticks are 1, 2, and 5
  times a power of ten. When that gives more than seven ticks, the axis keeps
  the powers of ten alone. The page offers it only while every value of the
  chart lies above 0. `ComparisonLineChart` itself still takes `scale="log"`
  with such a value: the value breaks the line as a missing value does, and
  one muted line under the plot names each company and period left out.
- **A zero, a loss, and a missing value read apart.** A value of 0 draws a
  point at 0. A loss draws below 0, and the value axis runs below 0 to hold
  it. A missing value breaks the line. One muted line under the main plot
  names each break by company and by its first and last period, such as "The
  company files hold no value for NVIDIA, Q3 2022 to Q1 2023." A missing value
  before the first value or after the last one breaks no line, so the line
  names none. The small charts carry no such line.
- **Colors follow the slot.** Slot 1 draws in `chart-1`, slot 5 in `chart-5`.
  A removed company frees its slot, and the other companies keep their colors.
  A new company takes the lowest free slot.
- **Five slots, five colors.** The page never shows a sixth company, so no
  series folds into a group.
- **The latest-value markers hide while the tooltip shows.** The companies
  end their periods in different months, so a marker at the right end of a
  line reads as a second pointer. The markers of the periods that the tooltip
  names take their place.
- **Color never names a company alone.** The readout strip names every line
  of the main chart, and the tooltip names the lines of every chart.
- **A readout strip is the legend of the main chart.** It sits above the plot,
  for one company too, under the muted line "Latest fiscal year" or "Latest
  quarter". Each company shows its swatch and name, its latest value in mono,
  and the end date of that period. A company with no value reads "no value".
  The strip does not change under the pointer, so it never repeats the
  tooltip. The main chart carries no direct labels.
- **One focus holds for the whole page.** The chips, the legend of the main
  chart, and `focus` in the URL show the same focus. The main chart, the three
  small charts, and the rows of the table fade the other companies. A preview
  from a chip, a legend entry, or a mark of any chart reaches every chart and
  the table. A company added while a focus holds joins the faded companies.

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
  whose file is still loading reads "Loading". The main chart shows its grid
  lines and the caption "Loading 2 of 3 companies", and each small chart shows
  its grid lines and the caption "Loading", all with `aria-busy`. The table
  rows show as `muted` bars. The charts draw once every file has loaded or
  failed, so the axis does not jump.
- **One company.** One line, with the readout strip above it.
- **A failed file.** The chip keeps its slot and its color, reads "Could not
  load" in `destructive`, and offers "Retry". The other companies draw.
- **A company with no file.** `companies.json` lists the company, but its
  file is missing. The chip reads "Could not load" as a failed file does, and
  offers no "Retry".
- **An unknown ticker.** A dashed chip reads "Unknown ticker" with the ticker
  in mono. The entry holds its slot and draws no line. A new company skips
  that slot. Removing the chip frees the slot and cleans the URL.
- **`companies.json` fails.** The page shows the failed state with "Retry" and
  no chips.
- **A missing value** breaks the line and never draws as 0. A company whose
  first value comes late starts its line late.

---

## 10. Companies from A to Z

The page `/companies` links to each active company that has a ticker. It gives a search engine a
path to every company page, and a reader a list to browse
([ADR 0084](./docs/adr/0084-one-page-links-every-company.md)). The sitemap page and the footer of every page link to it.

- **Only the ticker and the name.** The page shows no figure and no count.
- **The masthead** is the one of the Sitemap page: a classical title over a double rule.
- **The row of letters** wraps and does not scroll. Each letter is a bordered link of at least 44 px,
  and a press moves the view and the focus to its section. The address stays, so Back from a company
  returns to the place in the list. If the visitor opened an address with a `#`, such as
  `/companies#m`, Back returns to that letter. A letter without a company has no link. "0–9" comes last.
- **Each section** opens with the letter in Playfair over a 2 px ink rule. "All letters" at the right
  leads back to the row.
- **The rows** are links of at least 44 px over a hairline: the ticker in Roboto Mono, then the name
  in capitals. They read from left to right in three columns from 1024 px, two from 640 px, and one below.
- **While the list loads,** the brand loader stands in its place. After a failure, one line and
  "Retry" do.

---

## 11. Quick reference for contributors

- **Hold the dual mandate:** classical foundation, modern spark. Ask of any
  screen — does it feel _timeless AND modern, trustworthy AND elegant_? If it's
  drifted to a legacy institution or to a generic ML startup, rebalance.
- **Classical carries voice/values; modern carries product/machinery.** Serif
  and black-on-white when we speak about who we are. Crisp sans, fast motion,
  and the data colors when the user is doing work.
- Style with **semantic tokens**, never raw colors — keep dark mode working.
- **Playfair (`font-classic`)** for statements of principle, brand display, and
  page titles; serif base headings otherwise; **Inter** for UI and for a
  large number that stands alone; **Roboto Mono** for other numbers.
- Keep running prose in a **justified, `65ch`, 1.6-leading** column.
- Buttons get **`.btn-tactile`**; animate height with **`grid-template-rows`**.
- Reach for a **shadcn/ui primitive** first; add a **Storybook story** for new
  ones.
- Change a token in `src/index.css` → update this document in the same commit.
