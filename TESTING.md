# Arkadic — Frontend Testing Doctrine

This document is the single source of truth for **how we write frontend tests**.
It is a companion to [AGENTS.md](./AGENTS.md) (general engineering guidelines)
and [DESIGN.md](./DESIGN.md) (design language), and it closes the loop of the
UI development flow: **design → documentation → testing**. What DESIGN.md
declares and Storybook demonstrates, the tests defend.

The rules here are deliberately **strict and uniform**. Every test in this
repo — and, where the shape allows, every test in our backend repo
[`arkad`](https://github.com/ironcapitaleu/arkad) — reads the same way, so a
reviewer's eye knows exactly where to look and a broken convention stands out
**at a glance**. Uniformity is the point.

> **The shape is non-negotiable. The judgement is in what you assert.**
> The structure below (AADA, one `expect`, `should … when …`) never bends. The
> frontend-specific principles that follow tell you how to make that single
> assertion *meaningful* — they add rigour, they do not loosen the shape.

---

## 1. The uniform shape (identical to the backend)

These four rules are inherited verbatim from the `arkad` backend doctrine (see
[AGENTS.md § Library Code → Testing](./AGENTS.md)). They apply to **every** test
in this repository — unit tests and Storybook play tests alike.

### 1.1 Arrange–Define–Act–Assert (AADA)

Every test body is four clearly separated phases, in this order:

- **Arrange** — set up the world: render components, mount hooks, inject fakes,
  seed inputs.
- **Define** — declare the expected outcome in a single variable, `expectedResult`.
- **Act** — execute the behaviour under test and capture it in a single variable,
  `result`.
- **Assert** — one comparison of `result` against `expectedResult`.

Separate the phases with blank lines. Do not interleave them, and do not label
them with `// Arrange` / `// Act` comments — the structure speaks for itself.
The Define phase comes *before* Act so the reader knows the target before seeing
the mechanics — this is the one deviation from vanilla "Arrange, Act, Assert",
and it is deliberate.

For comparison, this is the exact pattern in `arkad` (Rust) — all four phases
present, including an Arrange that builds the input:

```rust
#[test]
fn should_create_valid_cik_when_input_is_a_ten_digit_string() {
    let cik_input = "1234567890";

    let expected_result = "1234567890";

    let result = Cik::new(cik_input)
        .expect("CIK creation should succeed for a valid ten-digit input");

    assert_eq!(result.value(), expected_result);
}
```

Our TypeScript translates it one-to-one — same phases, same variable names.

### 1.2 Exactly ONE `expect` per test

**Write exactly one `expect(...)` assertion per test.** No exceptions.

This is the rule a reviewer scans for first. If you feel the urge to add a
second `expect`, you have one of two situations:

- **A composite UI outcome that belongs together** — assert it as a single
  structured object:

  ```ts
  const expectedResult = { submitDisabled: true, spinnerShown: true };

  const result = {
    submitDisabled: screen.getByRole("button", { name: /submit/i }).hasAttribute("disabled"),
    spinnerShown: screen.queryByRole("status") !== null,
  };

  expect(result).toEqual(expectedResult);
  ```

- **Two genuinely independent behaviours** — split them into two tests, each
  with its own `should … when …` name and its own single assertion.

Never reach for a second `expect`. Never reach for `expect.assertions(n)` as a
way to smuggle several in.

**Play tests follow the same rule.** A `play` function may script several
interaction steps (that is its Act phase), but it ends in a single assertion of
the outcome — composite object if several facts describe it.

### 1.3 `should … when …` test names

The **description string** passed to `it()` (never the function) starts with
`should` and states the observable outcome, then `when` states the condition:

```ts
it("should return null when the user is not authenticated", () => { /* … */ });
```

Prefer explicit and verbose over clever and short. The name is documentation;
it should read as a sentence a non-author can verify against the assertion.

### 1.4 Colocation and pretty assertions

- Place each test file **next to the code it tests**: `useAuth.ts` →
  `useAuth.test.ts`; `Header.tsx` → `Header.test.tsx`. The `unit` Vitest project
  globs `src/**/*.test.{ts,tsx}` and the tests of the build scripts,
  `scripts/**/*.test.mjs` (see [`vite.config.ts`](./vite.config.ts)).
- Use **jest-dom matchers** (`toBeInTheDocument`, `toBeDisabled`,
  `toHaveTextContent`, …) as our "pretty assertions" — they are the readable-diff
  equivalent of `arkad`'s `pretty_assertions::assert_eq`. They are registered
  globally in [`src/test/setup.ts`](./src/test/setup.ts).

**`expectedResult` must appear in the assertion, and prefer a meaningful value
over a bare boolean.** The Assert phase (§1.1) is one comparison of `result`
against `expectedResult`, mirroring `arkad`'s `assert_eq!(result, expected_result)`.
So do not end on a matcher that drops `expectedResult` — an argument-less
`expect(el).toBeInTheDocument()`, where `expectedResult` lived only in the query,
is *not* the shape. And prefer asserting **what the content actually is** over a
`true`/`false` presence flag: `expect(result).toBe(true)` tells a failing reader
nothing, `expect(result).toBe("Arkadic")` tells them everything.

- **Rendered text (default)** — assert the text against the expected string.
  Reach for a jest-dom matcher that *takes* the expected value so it keeps the
  pretty-diff:

  ```ts
  const expectedResult = "Arkadic";

  const result = screen.getByRole("heading", { name: /Arkadic/i });

  expect(result).toHaveTextContent(expectedResult);
  ```

  `toHaveAccessibleName(expectedResult)`, `toHaveValue(expectedResult)`, and
  `toHaveAttribute(name, expectedResult)` follow the same shape — use the one
  that names the outcome. For an element with no text of its own (an icon link
  carrying an `aria-label`), assert its accessible name:
  `expect(result).toHaveAccessibleName("Arkadic home")`.

- **Pure existence / absence (fallback)** — only when there is genuinely no
  content to compare, reduce to a boolean: `const result = screen.queryByText("…")
  !== null; expect(result).toBe(expectedResult)`. Absence uses the same shape with
  `expectedResult = false` (or `queryBy(...)` against `null`).

---

## 2. Frontend-specific principles (added rigour, not looser shape)

These make the single assertion in §1.2 *worth* asserting. They constrain **what**
you test and **how** you reach the value — they never add a second `expect`.

### 2.1 Test behaviour, not implementation

Assert **what the user perceives** — rendered text, roles, enabled/disabled
state, what appears and disappears. Never assert internal component state, props,
hook internals, or that a particular function was called as a proxy for
behaviour. A test that survives a refactor which preserves behaviour is a good
test.

### 2.2 Query priority: role and label first

Reach for queries in this order, stopping at the first that fits:

1. `getByRole` (optionally with `{ name }`) — matches how users and assistive
   tech navigate.
2. `getByLabelText`, `getByPlaceholderText`, `getByText`.
3. `getByTestId` — **last resort only**, when no accessible query works.

If a component is hard to query by role, that is usually an accessibility gap
worth fixing in the component, not a reason to reach for `data-testid`.

### 2.3 `user-event` over `fireEvent`

Drive interactions with `@testing-library/user-event`, which models real user
input (focus, key sequences, pointer events). Set it up once per test with
`const user = userEvent.setup()` and `await` every interaction. Reserve
`fireEvent` for the rare low-level event `user-event` cannot express.

### 2.4 Async: `findBy*` / `waitFor`

For anything asynchronous (data loading, auth resolution, transitions), await a
`findBy*` query or `waitFor`. Do not sprinkle arbitrary timeouts. Wrap
state-updating renders in `act(...)` when React warns about it.

### 2.5 Lean integration over micro-units

"Write tests, not too many, mostly integration." Prefer a test that renders a
component with its real children and asserts a user-visible outcome over many
tests that each poke one prop. Cover the seams (a page with its router, a form
with its validation) rather than every trivial leaf in isolation.

---

## 3. The test layers

The frontend has failure modes a backend does not: a page can be logically
correct and still **look wrong** — a layout that collapses on mobile, an
animation that jumps, a serif heading that silently fell back to sans. One
environment cannot catch all of that, so tests live in two layers today (a
third, pixel-level layer was tried and not adopted — see below). Each layer
answers one question, and every UI change should be able to say which layers
cover it.

| Layer | Runs in | Question it answers | Where |
| --- | --- | --- | --- |
| **1. Unit / integration** | jsdom (`unit` Vitest project) | *Does the logic and DOM behaviour work?* | colocated `*.test.ts(x)` |
| **2. Interaction & visual behaviour** | Real browser via Storybook + Playwright (`storybook` Vitest project) | *Does it actually work — and hold up — as rendered, interacted with, across themes and viewports?* | `play` functions in `*.stories.tsx` |

### F.I.R.S.T.

Every test follows the F.I.R.S.T. rules of *Clean Code*, chapter 9:

- **Fast.** A unit test runs in milliseconds. "Speed tiers" below holds the
  limits.
- **Independent.** A test sets up its own state and leaves none behind. It
  passes alone, in any order, and in parallel with the others.
- **Repeatable.** A test gives the same result on every machine and every
  run. It calls no network and reads no clock or random value that a fake
  does not fix.
- **Self-validating.** A test passes or fails on its own, through one
  `expect` (§1.2). Nobody reads a log to tell.
- **Timely.** A test lands in the PR of the code it tests. A bug fix lands
  with the regression test that fails on the old code.

### Speed tiers

Every test on the PR lane runs offline and fast. A slow test is a test people
stop running. Each test sits in one of four tiers:

| Tier | What the test does | Where it runs |
| --- | --- | --- |
| **Unit** (the `unit` project, jsdom) | Tests logic, or renders UI with fakes, in memory. It touches no network, service or other process. It reads at most a small file checked into the repo. | PR lane, under the time limit below |
| **Component** (the `storybook` project) | Renders a story in a real browser, with fakes injected through ports (§5). | PR lane |
| **Page speed** (`npm run check:page-speed`) | Opens three pages of the built site in a real browser, with sample data from a local server. §7 holds the limits. | PR lane, in its own job |
| **End-to-end** | Reads a large data set from disk, decompresses files, or calls a real service. | On a schedule, never on the PR lane |

A critical rule has unit tests on the PR lane. An end-to-end test can add
coverage, but it never guards a rule alone. The repo holds no end-to-end test
today.

**Text-only PRs.** A PR that changes only `.md` files, `docs/`, or `.claude/` runs the static
checks alone. The job `changes` in `.github/workflows/ci.yaml` decides that. If a test reads such
a file, take its path out of the filter of that job. No script checks this rule, because a
test can build the path of a file at run time. A search of the code misses such a path.

**The story shards.** CI runs the story files in three shards side by side.
`scripts/test-shards` gives each shard about the same number of stories, and a
file never splits across shards. So one large story file holds its shard back.
When a shard job runs much longer than the other two, split its largest story
file by topic, such as `FinancialsPanel.table.stories.tsx`, and keep the
fixtures and helpers that the files share in `src/test/`. No script enforces a
story limit per file. Story count is a rough stand-in for run time, so the CI
job times decide, not a count.

**The unit-test time limit.** `npm run check:test-time` reads the report that
`npm run test:ci` writes. It lists every unit test that takes 100 ms or longer
and fails on one that takes 1000 ms or longer. The limits live in
`scripts/test-time/slowTests.mjs`. Like the coverage floors (§7), they move one
way: down, as the listed tests get faster. Why the limit is 1000 ms, and what
lowers it, is in
[ADR 0038](./docs/adr/0038-unit-test-time-limit.md).

To make a slow unit test fast:

- **Render a few rows.** Give the component a small page or a small fixture,
  such as the `pageSize` prop of `StockScreener`.
- **Render the part under test.** A test about one region renders that
  region's component, not the whole page, such as `ShareholderReturns` of
  `PrintSummary`.
- **Paste long text.** `user.type` fires every keystroke and renders after
  each one. Use `user.click` on the field, then `user.paste`, unless the test
  is about the keystrokes.
- **Move a rendered-appearance check to a story.** A test that needs real
  layout or many real events belongs in the component tier.

### Layer 1 — unit / integration (jsdom)

Hooks, contexts, `lib/` utilities, pure functions, presentational components,
and page-level logic. Fast, deterministic, no real rendering engine. **Know its
limits:** jsdom does not compute CSS, so it cannot see Tailwind breakpoints,
animations, or layout. Anything whose correctness depends on *rendered
appearance* belongs in layer 2 — do not fake it in jsdom by asserting class
strings.

### Layer 2 — interaction & visual behaviour (Storybook play tests)

Every interactive component's story earns a `play` test: real browser, real
CSS, real events. This is where we test the things that have historically
regressed silently:

- **Interactions** — open/close, select, toggle, hover reveals, keyboard paths.
- **Responsive behaviour** — the same story exercised at mobile and desktop
  viewports (see §4). A component is not done when it works at 1440px.
- **All themes** — stories render under the class-based theming (the
  `addon-themes` decorator in [.storybook/preview.ts](./.storybook/preview.ts));
  today that is dark and light, but a component must hold in every theme the app
  ships, not just the one it was built in.
- **No gold files** — a story injects fake sources. The setup of the Storybook
  project ([.storybook/vitest.setup.ts](./.storybook/vitest.setup.ts)) rejects
  every request under the gold-files path (`GOLD_FILES_URL`) and fails the
  story that made it. A story that leaves out a source prop, such as `list` on
  `CompanySourceProvider`, reaches the real file adapter and fails with
  `[UnexpectedGoldFileRequest]`.
- **Accessibility** — `addon-a11y` runs axe checks per story. The current gate
  is `test: "todo"` (violations surface in the test UI); the goal is `"error"`
  once existing violations are cleared. New components should pass from day one.

### Third layer — pixel-level visual regression (tried, not adopted)

Play tests catch *behavioural* breakage. Only pixel comparison catches "the
spacing jumped", "the gradient stopped flowing", "the serif fell back". A
snapshot-diffing layer over the rendered stories closes that gap, and **we
built one and decided against keeping it.** The spike (STA-143) and the
implementation (STA-180, pull request 234, closed unmerged) are both done, and
the findings document attached to STA-143 carries the full reasoning.

The short version: the value of the layer was the review experience, a before,
an after, and a red-pixel overlay sitting beside the code diff. GitHub renders
an image inside a pull request only from a committed file, and committed
baseline images were ruled out because they grow the repository without bound.
PNG files do not delta-compress, so every re-render is a new permanent blob.
Rendering both sides of the comparison on each run fixes the size at zero and
leaves nothing for GitHub to display, so the check asks a reviewer to download a
zip. A check nobody opens is noise.

Two things cover this gap today, and both are already in place:

- **The human visual gate.** Before sign-off on a change that alters
  appearance, a person reads the full matrix: every touched page or component,
  in both themes, at a mobile width and a desktop width. The `design` skill
  holds the procedure. It runs while the change is in development and again at
  the release gate, which the `release` skill calls.
- **The Cloudflare Pages preview deploy.** Cloudflare builds every pull request
  and posts a preview URL, including a pull request that changes no application
  source. A green deploy proves the change builds and renders, and the preview
  URL is what a reviewer opens to judge it. The build is configured in the
  Cloudflare dashboard rather than in this repository, so nothing here fails if
  someone switches it off.

On the enforcement ladder (AGENTS.md) this sits at level 2: the `design` skill
carries the procedure and the `release` skill calls it, with the preview deploy
as the mechanical half. It stops short of level 1 on purpose, because no script
decides whether a rendered page looks right. What it gives up is written down: a
pixel shift in a component nobody opens reaches `dev` unseen. That is accepted while the
repository is small enough that a person reads every pull request. The findings
document names the conditions that reopen the question.

What **is** doctrine today: stories are the visual record, and the visual gate
reads them story by story. That is why **story coverage is test coverage** — a
component without stories for its meaningful states is undocumented now and
missing from the matrix a person signs off on. Keep story coverage complete, so
the gate reads the whole component.

---

## 4. Responsive, motion, and visual regressions

The regressions that hurt most are the ones no unit test sees: a change on one
page shifts a shared component, and suddenly the mobile nav jumps or the sheet
animation stutters. The doctrine for defending against them:

### 4.1 Responsive

- Layout is built desktop-and-mobile from the start (AGENTS.md's responsive
  methodology); tests must exercise **both**. Stories for layout-bearing
  components define viewport variants — the same story at a mobile width and a
  desktop width — so play tests and the visual gate cover each breakpoint the
  component actually responds to.
- Test at the component's **own** breakpoints (where its layout genuinely
  changes), not a fixed device list.
- In jsdom, `window.matchMedia` is stubbed (see `src/test/setup.ts`). A unit
  test can configure that stub to test logic that branches on a media query.
  For the width of a phone, use `startOnAScreen` of `src/test/phoneScreen.ts`.
  A unit test cannot check layout that CSS breakpoints produce. That belongs
  in layer 2.

### 4.2 Motion

Motion is part of the design language (DESIGN.md §5), so it gets defended like
one:

- Test motion **by its observable endpoints**, not its pixels: the mobile menu
  is closed, the trigger is clicked, the menu's links are visible/hidden. No
  automated check covers the transition itself (§3). The Storybook catalog and
  review carry it.
- The house conventions — height animated via `grid-template-rows`
  (`0fr` → `1fr`), never `display` toggles or the `max-height` trick;
  `.btn-tactile` on buttons — are **review items** (see AGENTS.md § PR Review):
  a wrong mechanism is flagged in review even when the endpoints test green,
  because the wrong mechanism is exactly what produces the subtle jump later.

### 4.3 What "done" means for a UI change

A UI change is complete when:

1. Its logic is unit-tested (layer 1).
2. Its states have stories, and its interactions have a play test (layer 2).
3. Those stories hold at the component's breakpoints and in all themes.
4. It reads correctly against [DESIGN.md](./DESIGN.md) — semantic tokens, the
   right font role, the motion conventions. Design conformance is part of
   review, not an afterthought.
5. If it alters appearance, the visual gate ran on it (§3): a person read the
   full matrix, both themes at a mobile and a desktop width, and the Cloudflare
   Pages preview on the pull request is green.

---

## 5. Shared test infrastructure (`src/test/`)

`src/test/` holds code that tests share. The shared setup keeps the Arrange phase uniform and
short. The main parts of the folder:

- **A custom `render()`** that wraps the subject in the app's real providers —
  `AuthProvider` and a router (`MemoryRouter` for unit tests). Prefer it over
  bare `@testing-library/react` `render` for anything that consumes auth or
  routing, so tests exercise the real provider tree.
- **Fakes** for external systems, in `src/test/fixtures/` — see below.
- **Guard stories** for `.storybook/preview.ts`, in `previewAnnotations.stories.tsx`.
  They fail when the preview does not reach the Vitest story run.

`src/test/setup.ts` loads the code of each page and chart that a test file imports before its first test.
So a test reads the screen right after the render. A test of the wait itself needs
`vi.resetModules()`.

### Fakes behind interfaces, not mocks

A fake is defined by an **interface we own**, not by the third-party dependency
it stands in for. This is the ports-and-adapters (hexagonal) idea, and it is
exactly how the backend defines its fakes: the trait `InnerClient` is the
contract; `reqwest` is one adapter that implements it; `FakeInnerClient` is
another. `FakeInnerClient` conforms to `InnerClient` — it never has to imitate
`reqwest`'s API. We do the same on the frontend with three roles:

1. **The port** — a TypeScript `interface` the app owns, written in the app's
   own vocabulary, that *conceals* the vendor. Neither Supabase nor *its types*
   appear in it. Where the backend keeps the dependency abstract with associated
   types, we use **app-owned domain types** — define the small shape the app
   actually needs rather than threading the vendor's `User` / `Session` / `Error`
   through the interface:

   ```ts
   export interface AuthUser {
     id: string;
     email: string | null;
   }

   export interface AuthOutcome {
     error: AuthFailure | null; // AuthFailure is an app-owned error, not the vendor's
   }

   export interface AuthGateway {
     getCurrentUser(): Promise<AuthUser | null>;
     onUserChange(listener: (user: AuthUser | null) => void): () => void;
     sendSignInCode(email: Email): Promise<AuthOutcome>;
     verifySignInCode(email: Email, code: string): Promise<AuthOutcome>;
     verifySignInLink(tokenHash: string): Promise<AuthOutcome>;
     signInWithProvider(provider: OAuthProvider, returnTo: string): Promise<AuthOutcome>;
     signOut(): Promise<AuthOutcome>;
     signOutEverywhere(): Promise<AuthOutcome>;
     sendEmailChangeCode(newEmail: Email): Promise<AuthOutcome>;
     confirmEmailChange(newEmail: Email, code: string): Promise<AuthOutcome>;
     getProviderConnections(): Promise<ProviderConnection[]>;
     connectProvider(provider: OAuthProvider, returnTo: string): Promise<AuthOutcome>;
     disconnectProvider(id: string): Promise<AuthOutcome>;
   }
   ```

2. **The real adapter** — implements the port by wrapping the vendor and mapping
   its types down to the app's. This is the *only* place the vendor is named:

   ```ts
   export function supabaseAuthGateway(): AuthGateway {
     /* delegates to supabase.auth.*, mapping User → AuthUser and
        AuthError → an app-owned AuthFailure */
   }
   ```

3. **The fake** — implements the *same port* with fixed, named behaviour. It
   conforms to `AuthGateway`, returning app types directly — never Supabase's
   response shapes:

   ```ts
   // src/test/fixtures/auth/always-unauthenticated.ts
   export function alwaysUnauthenticatedAuth(): AuthGateway {
     return {
       getCurrentUser: async () => null,
       onUserChange: () => () => {},
       sendSignInCode: async () => ({ error: null }),
       verifySignInCode: async () => ({
         error: new InvalidSignInCode("Token has expired or is invalid"),
       }),
       verifySignInLink: async () => ({
         error: new InvalidSignInCode("Email link is invalid or has expired"),
       }),
       signInWithProvider: async () => ({ error: null }),
       signOut: async () => ({ error: null }),
       signOutEverywhere: async () => ({ error: null }),
       sendEmailChangeCode: async () => ({
         error: new FailedAuthRequest("Auth session missing!"),
       }),
       confirmEmailChange: async () => ({
         error: new InvalidSignInCode("Token has expired or is invalid"),
       }),
       getProviderConnections: async () => {
         throw new FailedAuthRequest("Auth session missing!");
       },
       connectProvider: async () => ({
         error: new FailedAuthRequest("Auth session missing!"),
       }),
       disconnectProvider: async () => ({
         error: new FailedAuthRequest("Auth session missing!"),
       }),
     };
   }
   ```

**Dependency injection is the whole point.** Components and hooks depend on the
port and receive it through a provider — never on the concrete vendor. A test
arranges the world by injecting the fake through that provider; there is no
vendor to mock and no per-test stubbing:

```ts
render(
  <AuthProvider gateway={alwaysUnauthenticatedAuth()}>
    <LoginPage />
  </AuthProvider>,
);
```

- **Naming:** `always{Behavior}{Port}` — `alwaysAuthenticatedAuth`,
  `alwaysUnauthenticatedAuth`, `alwaysFailingAuth`. Fakes live in
  `src/test/fixtures/{port}/`, one file per behaviour.
  A fake whose behaviour changes between calls names the sequence instead:
  `failingOnceCompanyListSource` fails the first call and serves the later ones.
- **When to create one:** the app talks to an external system (auth, network,
  storage) a test must not hit, or you need an error-path behaviour.
- **When NOT to:** pure functions and presentational components (test them
  directly); child components in an integration test (render the real tree);
  the router (use a real `MemoryRouter`).

> **On `vi.mock`.** Injecting the fake through the provider means you do *not*
> need `vi.mock`. The `AuthGateway` port (landed in STA-141) removed the last
> direct vendor coupling in `useAuth`, so there is nothing left to mock. `vi.mock`
> remains only an interim seam for any *new* code that still imports a vendor
> module directly — treat that as debt to move behind a port, not the pattern.

> Building this shared infra — the ports, the custom `render()`, and the fakes —
> is tracked in **STA-141**, which also replaces the ad-hoc inline stubs in
> `App.test.tsx` and `src/test/setup.ts`.

---

## 6. What to test where — by kind of code

| Kind of code | Layer | What its tests look like |
| --- | --- | --- |
| Pure function (`lib/`, extracted logic) | 1 | Direct AADA, `toEqual` on data in/out. |
| Hook (`useAuth`, …) | 1 | `renderHook` with providers/fakes; assert returned surface. |
| Context (`AuthContext`) | 1 | Render a probe consumer; assert what a consumer sees. |
| Presentational component (Header, Footer, …) | 1 (+ story) | Render, assert visible content/roles. |
| Page (HomePage, LoginPage, …) | 1 | Custom `render()` + `MemoryRouter`; assert user-visible outcome. |
| `ui/*` primitive | 2 (+ 1 where logic warrants) | Stories for every meaningful state; play test for interaction. |
| Layout-bearing / responsive component | 2 | Viewport-variant stories; play tests at each breakpoint. |
| Motion-bearing component | 1 or 2 for endpoints | Assert open/closed states; motion conventions checked in review. |

When behaviour is buried inside a component's render and awkward to reach
through the DOM, **extract it into a pure function** and test that directly.
The canonical case is `StockScreener`: its filtering and sorting belong in pure
helpers (`filterRows(rows, filters)`, `sortRows(rows, field, direction)`)
that test cleanly with a single `toEqual`, leaving the component a thin shell.

---

## 7. Coverage gate

Coverage is measured by the v8 provider and **gated** via
`coverage.thresholds` (both configured in [`vite.config.ts`](./vite.config.ts)).
`npm run test:ci` runs with `--coverage`, so a drop below any floor **fails the
build**. The floors keep a margin of about 2 points under the coverage the
unit tests reached on 2026-09-26:

| Metric | Baseline (2026-09-26) | Floor |
| --- | --- | --- |
| Statements | 84.52% | 82% |
| Branches | 78.89% | 77% |
| Functions | 81.28% | 79% |
| Lines | 84.67% | 82% |

Working with the gate:

- **Ratchet upward, never down.** As coverage grows, raise the floors to lock in
  the gain. Never lower a floor to make a red build pass — that defeats the gate.
  Prefer a floor that holds the line over an aspirational number that blocks
  every PR. Keep a margin of about 2 points under the baseline.
- **The margin is a budget, not a promise.** On 2026-09-26 it absorbs about
  95 uncovered statements, 56 uncovered branches, 40 uncovered functions or
  92 uncovered lines. A small component that ships with a story and no unit
  test stays inside it. A large untested file does not, and the answer then is
  unit tests, not a lower floor. Removing well-covered code, such as the sample
  data in `src/lib/company/sample/`, also spends the margin.
- **This table and `coverage.thresholds` must agree.** `npm run
  check:coverage-doc` fails in CI when the Floor column differs from the
  config. When you raise a floor, update both and re-measure the baseline.
- **The floors are raised by hand.** Vitest's `thresholds.autoUpdate` would
  rewrite `vite.config.ts` on every local run and set each floor to the exact
  baseline, with no margin. Raising them in a reviewed PR keeps the margin.
- **These floors measure layer 1 only.** `test:ci` runs the `unit` project, so
  `ui/*` primitives covered by Storybook play tests (layer 2) count as
  uncovered here and hold the global numbers down, unless a page test renders
  them. Do not read the global percentage as the whole story.
- **Story coverage is the layer-2 metric.** Every component's meaningful states
  having stories is the coverage measure for layer 2, and the matrix the visual
  gate reads (§3). Both are checked in review — not by this gate.

### Page-speed tests

`npm run check:page-speed` keeps the pages fast on a phone. CI runs it in its own job, "Page-speed
tests". It builds the site first, with the accounts on and a sample address for the sign-in, so `dist/`
then holds that build. If Playwright has no browser, name one in `CHROMIUM_PATH`. The command has two
parts:

- **The size test** (`scripts/page-speed/size.mjs`) adds the sizes of the scripts and styles that
  load before the home page or a company page shows, after gzip. It fails if a page is over its
  limit, or if a module of `src/lib/pages/laterModules.json`, such as the sign-in or the chart
  library, is back in the first load. The sizes are the same in each run, so the limits keep a
  margin of about 2%.
- **The load test** (`scripts/page-speed/loadTime.mjs`) opens the home page, a company page, and its
  Financials tab in Chromium on a simulated slow phone. It fails if the largest part of a page shows
  too late. On the Financials tab, the largest part is the name of the company, so the test also
  limits the time until the income statement is there. The test also sees code that is small but
  slow. It does not see a slow chart, because the charts draw after the text. It also does not see
  text that fades in late, because Chromium does not report that text as the largest part. The
  largest part of the home page is the name "Arkadic", which fades in after 0.7 s. With a delay of 5
  s, Chromium does not report it. The median of five runs counts. The limits are about 20% above the
  time on the machine of CI. The limit for the largest part is 2.5 s at most for each page.

The limits live in `firstLoad.mjs` and `loadLimits.mjs` in the same folder. When a test fails:

1. Load the new code later with `import()`, or draw less before the page shows.
2. Never raise a limit to make a red build pass. If a page needs the code before it shows, raise the
   limit in the same PR, and state the reason in the PR description.
3. If a page gets faster, lower its limit in the same PR.
4. If only the load test fails on your machine, run it on `dev` there too. If it also fails on `dev`,
   the machine is slow, and the result of CI decides.

The load test does not equal PageSpeed Insights. It runs on a local server and on the machine of CI.

---

## 8. Worked examples (this repo's real style)

### 8.1 A pure utility — `src/lib/utils.test.ts`

```ts
import { describe, it, expect } from "vitest";

import { cn } from "./utils";

describe("cn", () => {
  it("should keep the last conflicting class when tailwind utilities collide", () => {
    const expectedResult = "px-4";

    const result = cn("px-2", "px-4");

    expect(result).toBe(expectedResult);
  });
});
```

### 8.2 An interactive component — `src/components/ui/accordion/accordion.test.tsx`

The existing accordion test is the reference. Note the four phases, the single
assertion, and the `should … when …` name:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./accordion";

describe("Accordion", () => {
  it("should display content when the trigger is clicked", async () => {
    render(
      <Accordion>
        <AccordionItem value="item-1">
          <AccordionTrigger>Account</AccordionTrigger>
          <AccordionContent>Account content</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    const user = userEvent.setup();

    const expectedResult = "Account content";

    await user.click(screen.getByText("Account"));
    const result = (await screen.findByText("Account content")).textContent;

    expect(result).toBe(expectedResult);
  });
});
```

### 8.3 A composite UI outcome as one object — a login form

When several observable facts describe one behaviour, assert them together in a
single structured `expectedResult` — never as several `expect` calls:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";

import { LoginPage } from "./LoginPage";

describe("LoginPage", () => {
  it("should disable submit and show a spinner when a sign-in is in flight", async () => {
    // Arrange: render with a Supabase fake whose sign-in never resolves (in-flight)
    render(<LoginPage />);
    // …trigger submit via user-event…

    const expectedResult = { submitDisabled: true, spinnerShown: true };

    const result = {
      submitDisabled: screen.getByRole("button", { name: /sign in/i }).hasAttribute("disabled"),
      spinnerShown: screen.queryByRole("status") !== null,
    };

    expect(result).toEqual(expectedResult);
  });
});
```

### 8.4 A play test — the same shape in a story

The `play` function scripts the interaction (Act), then closes with one
assertion on the observable outcome — a plain string here, since the label after
three clicks says everything:

```tsx
import { expect, userEvent, within } from "storybook/test";

export const CountsClicks: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: /click me/i });

    const expectedResult = "Clicked 3 times";

    await userEvent.click(button);
    await userEvent.click(button);
    await userEvent.click(button);
    const result = button.textContent;

    await expect(result).toBe(expectedResult);
  },
};
```

When several facts genuinely describe one outcome, use a composite object of
**meaningful values** (§1.2) — `{ label: "Clicked 3 times", counter: "Clicks: 3" }`,
not a bag of booleans that hides what actually failed.

---

## 9. Checklist before you open a PR

- [ ] Every test is AADA with blank-line-separated phases (no phase-label comments).
- [ ] Every test — play tests included — has **exactly one** `expect`.
- [ ] Every test name is `should … when …`.
- [ ] Queries prefer `getByRole` / `getByLabelText`; `getByTestId` only as a last resort.
- [ ] Interactions use `user-event`; async uses `findBy*` / `waitFor`.
- [ ] Assertions are about user-visible behaviour, not implementation details.
- [ ] Test files are colocated with their subject.
- [ ] New/changed components have stories for their meaningful states; interactive ones have a play test.
- [ ] Layout-bearing changes hold at the component's breakpoints and in all themes.
- [ ] The change reads correctly against [DESIGN.md](./DESIGN.md) — tokens, font roles, motion conventions.
- [ ] An appearance change passed the visual gate (§3): the full matrix was read in both themes at a mobile and a desktop width, and the Cloudflare Pages preview is green.
- [ ] `npm run test:ci` and `npm run test:storybook` pass; coverage stays at or above the floor.
- [ ] If "When to run" (AGENTS.md) asks for it, the local run (`npm run check:full`) passed once, and the Test Plan names the command and the `Tests` summary line of `test:ci`. If not, the Test Plan says why.
