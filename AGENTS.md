# Development Guidelines for This JavaScript/TypeScript Project

---

## General Rules (For All Code)

### Code Quality

- The code is **properly formatted** (`npm run format:check`).
- Dependencies must be **free of known security vulnerabilities** (`npm run security:check`).
- Code **compiles without errors** and passes:
  - Linting (`npm run lint:check`)
  - Unit tests (`npm run test:ci`)
  - Integration tests
  - Type checking (`npm run typing:check`)
- Every bug fix ships with a regression test that fails on the old code (see the `testing` skill,
  "Regression Tests"). This rule stops at level 2 of the Enforcement Ladder. No script can tell
  that a test fails on the old code without reverting the fix, so the `testing` skill loads on
  every bug fix instead.

### Pre-Push Verification

Before pushing a completed section of work (and especially before creating a PR), **run the full CI check suite locally** to catch failures early. Do not push code and rely on CI to find issues — verify locally first.

Run the full suite with one command:

```bash
npm run check:full
```

If it fails, fix the issue before pushing. This avoids the cycle of: push → CI fails → iterate → force-push → re-run CI.

This command is the local run. For a change that "When to run" below says needs the suite, run it
once before you open the PR:

1. If a test fails, run only that test on `dev`. If it fails there too, name it in the Test Plan,
   and fix it in its own PR. If it passes there, fix it here and run the command again.
2. If a step other than a test fails, such as lint or typing, fix it here and run the command
   again.
3. Copy the `Tests` summary line of `test:ci` into the Test Plan, next to the command.

A review round needs no new local run unless it changes logic, dependencies, or configuration. CI
runs on every push. It skips the unit and story tests if the PR changes only text
([TESTING.md](./TESTING.md) §3, "Text-only PRs").

**When to run:** After completing a logical unit of work (a feature, a refactor, a bug fix) — not after every single file save. Use judgement: a one-line typo fix doesn't need the full suite, but any change touching logic, dependencies, or configuration does.

**While you work, run only the quick check:** the tests of the modules that you change.

- Unit tests: `npx vitest run --project unit src/lib/domain/email`
- Story tests: `npx vitest run --project storybook src/components/ui/button`

If you have a concrete reason to expect a break in another module, start the full suite before
"When to run" asks for it.

### Codebase-Wide Propagation

When making a change that applies to multiple places (renaming a pattern, replacing a dependency,
migrating an endpoint, fixing a convention), proactively **apply it everywhere in the same pass**. Do not fix
one file and leave identical occurrences in other files for a follow-up PR. Search the entire
codebase for all instances before considering the change complete.

### Architecture Decision Records

An ADR records one decision that later work must follow, with the facts and assumptions behind it
at its date. It tells a later agent or person why the project took a direction. ADRs live in
`docs/adr/` as `NNNN-<short-description>.md`, and a search of that folder answers "why is the code
like this".

**Check for an ADR when you make a decision, not when a person asks.** When a task makes you choose
between options, run this test before you write the code. If a person questions a choice, run the
test again:

| Write an ADR if one of these holds | Keep it in the design doc, the ticket, or the PR |
| ---------------------------------- | ------------------------------------------------ |
| Another ticket, page, or component must follow the choice | The choice stays inside one component or module |
| A reversal costs a migration, stored data, a public URL, or the props of a shared component | A reversal is one PR |
| The choice rests on a measurement that can go out of date | The choice follows from the code or from a rule of this file |
| The code does not show why one option won, and the options were close or a person questioned the choice (a review agent does not count) | The code shows why one option won, for example in a comment |

If a row of the left column holds, write the ADR, even if a row of the right column also holds.
The test covers decisions about the code and the systems it runs on. A guideline edit needs no
ADR if it sets how agents or people work, or how code is written, such as names or import order.
This file or the skill that holds the rule is its record.

- If the test says ADR, write the ADR in the PR that first acts on the decision. A decision from a
  ticket without a PR, such as a SPIKE, gets its ADR in the first PR that changes the code. If the
  choice is already merged, write the ADR in the PR where a person questions it.
- An ADR has no approval step. The agent or person who makes the decision writes the ADR, names
  who decided, and ships it in the PR. Never ask a person to accept an ADR.
- If the test is unclear, write the ADR.
- A design doc explains how the code works. An ADR explains why one option won. Link from the
  design doc to the ADR. Do not copy the decision into the design doc.
- Never rewrite an ADR on `dev`. Add an amendment to it, or write a new ADR that supersedes it.
  A wording fix that changes no claim is the one exception, as the `adr` skill says. Before the
  merge, fix the ADR in the PR that adds it.

The **[`adr` skill](.claude/skills/adr/SKILL.md)** holds the template and the procedure. Read it
before you write or amend an ADR.

### Documentation

- Public items in libraries **must include JSDoc comments** (`/** */`), following the
  conventions in [DOCUMENTATION.md](./DOCUMENTATION.md) (W-Fragen, summary-line discipline,
  examples live in stories).
- All implementation changes must be **reflected in documentation**, including:
  - JSDoc comments
  - Design documents (if applicable, e.g., mermaid diagrams)
- **Documentation must be version controlled**.
- **Describe the current state.** Every kind of documentation, such as JSDoc, comments, Storybook
  descriptions, design documents, READMEs, and skills, says what an item is and does now. It never
  says what the item or a cited standard replaced, or what changed from an earlier version. Commits
  and PRs hold that history. If a decision behind the change passes the test in "Architecture
  Decision Records", record it in an ADR, and link the ADR from the design doc. A source file names
  no ADR. To learn why the code is as it is, read the current docs and the ADRs.
- **All English text must follow the [`plain-english`](.claude/skills/plain-english/SKILL.md)
  skill.** This covers JSDoc, inline comments, Storybook descriptions, commit messages, PR titles
  and bodies, and error and toast strings. **Never** ship AI-slop wording. That means: an em dash
  used to splice two sentences (write a period and split the sentence), a semicolon in prose, a
  restricted modal (`should`, `may`, `might`, `could`, `would`), a phrasal verb (`spin up`,
  `reach out`, `dive into`, `set up`), or AI vocabulary (`delve`, `crucial`, `seamless`, `robust`,
  `comprehensive`, `leverage`, `showcase`).
- **Date each external link.** Each link to a page or an item outside the repository names the date
  you read it: `([Title](https://…), accessed YYYY-MM-DD)`. Such an item is a web page, a ticket, a
  ticket comment, or a pull request. A page outside the repository changes without notice, and the
  date lets a reader tell a later change of the page from an error in the text. If you read the
  page again and it still says the same, change the date. If it changed, correct the text, then
  change the date. In an ADR on `dev`, never change a link or its date. A bare ID
  with no link, a relative link to a file in this repository, a URL that code requests, and a link
  that no text relies on need no date.

---

## The UI Development Flow: Design → Documentation → Testing

We are building a timeless product, and that intent runs through every UI change as a
three-step flow. Each step has an authoritative document and a supporting skill:

1. **Design** — decide how it should look, feel, and move, in the terms of the design
   language: the dual mandate of classical foundation and modern spark. Authority:
   [DESIGN.md](./DESIGN.md). Skill: `design`.
2. **Documentation** — demonstrate it. **Storybook is the living catalog of the design
   system**: every reusable component ships stories for its meaningful states, and those
   stories double as its primary documentation. Written docs (JSDoc, root documents) stay
   in sync in the same pass. Authority: [DOCUMENTATION.md](./DOCUMENTATION.md).
   Skill: `documentation`.
3. **Testing** — defend it. Logic is unit-tested; interactions get play tests in a real
   browser; stories are exercised across themes and viewports, so a change on one page
   cannot silently break the look, layout, or motion of another.
   Authority: [TESTING.md](./TESTING.md). Skill: `testing`.

A UI change that skips a step is unfinished: undesigned UI drifts off-language,
undocumented UI is invisible to the catalog and to review, untested UI regresses silently.

**Be an advocate of the design language.** When building or reviewing any user-facing
change, measure it against [DESIGN.md](./DESIGN.md) — does it feel timeless AND modern,
trustworthy AND elegant? Use semantic tokens, the correct font roles, and the house motion
conventions; flag drift toward either a legacy-institution look or a generic-startup look.
Design conformance is part of code review, not a matter of taste left to chance (see
**Design Language Review** below).

## Component Testing & Documentation

Components and pages carry two kinds of coverage, and each kind has one home.
The split below keeps stories and unit tests from proving the same thing twice.
[TESTING.md](./TESTING.md) holds the full doctrine. This section states the
division of labor that governs every UI change.

### Stories are the contract for visual components

Every component in `src/components/ui` ships a story for each meaningful variant
and state. Stories run as render tests in the Vitest Storybook project, so a
story *is* a render test. A component folder without a `.stories.tsx` file fails
CI through the story-presence gate (`npm run check:stories`).

Interaction behavior (open a dropdown, select an item, toggle a switch) lives in
story `play` functions. The documented behavior is the tested behavior. Do not
write a `renders without crashing` unit test, because the story already proves
the component renders.

### Unit tests are for logic, not rendering

`.test.tsx` and `.test.ts` files cover logic: hooks, utilities, conditional
branches, edge cases, and error states. They follow the Arrange-Define-Act-Assert
shape with exactly one `expect` per test and `should … when …` names (see
[TESTING.md](./TESTING.md) §1). Write a component `.test.tsx` file only when the
component owns logic worth asserting apart from its render. A purely
presentational component gets a story, not a unit test.

Tests follow the F.I.R.S.T. rules of *Clean Code*, chapter 9: fast, independent,
repeatable, self-validating, and timely. [TESTING.md](./TESTING.md) §3, "F.I.R.S.T.",
says what each rule means here.

A unit test runs in milliseconds, offline. `npm run check:test-time` lists every
unit test of 100 ms or longer and fails CI on one of 1000 ms or longer. A test
that reads a large data set from disk, decompresses files, or calls a real service
is an end-to-end test and never runs on the PR lane. [TESTING.md](./TESTING.md) §3, "Speed tiers", holds the
tiers and how to make a slow test fast.

Unit-test coverage has a floor. `npm run test:ci` runs with `--coverage` against
the thresholds in `vite.config.ts`, so coverage that falls below any floor fails
CI. When the gate fails, add the missing unit tests. Never lower a floor to turn
a red build green: floors ratchet up as coverage grows, never down.
[TESTING.md](./TESTING.md) §7 holds the numbers and the reasoning.

The code that loads before a page shows has a limit. `npm run check:first-load` fails CI if the home
page or the company page is over its limit, or if the sign-in code is back in the first load. When the
gate fails, load the new code later with `import()`. [TESTING.md](./TESTING.md) §7, "First-load gate",
holds the rules.

### External services are isolated behind ports

Tests never reach a real external service (auth, network, storage, a vendor SDK).
The convention is dependency injection behind an app-owned port, not vendor
mocking. See **Dependency Injection & Ports** below and [TESTING.md](./TESTING.md)
§5 for the port, the real adapter, the named fakes, and the custom `render()`. A
test injects a fake through the provider. There is nothing to `vi.mock`.

---

## The Enforcement Ladder (Poka-Yoke)

When you establish a new convention, human or AI, decide which of these three
levels it sits at, and take it to the highest level you can:

1. **CI gate** — a check catches the mistake mechanically. This is the strongest
   level and true poka-yoke. Prefer it whenever a script can decide pass or fail
   (the story-presence gate is one example).
2. **Scaffold or skill** — the right structure is generated by default, so the
   common path is correct without anyone recalling the rule (the
   `component-scaffold` skill is one example).
3. **Documentation (this file)** — the rule is recorded here and has to be
   remembered. This is the weakest level. AI drift is statistical, and a rule
   that lives only in prose erodes without anyone noticing.

A convention left at level 3 that a script can enforce at level 1 is a latent
regression. When you add a rule here, take it to the highest level it reaches,
and state why if you stop short.

Worked example from this file: story presence sits at level 1 (the
`check:stories` gate), because "does this folder have a story" is a yes-or-no a
script decides. Its sibling rule, "new logic means a unit test", stays at level 3
on purpose. Whether a component owns logic worth a separate test is a judgment,
not a file-presence check, so no script decides it without either forcing
boilerplate tests or guessing. The coverage-threshold gate (STA-137) is the
mechanical backstop for that rule.

---

## Import Order Conventions

To ensure readability and consistency, all imports in this project must be grouped and ordered as follows:

1. **Standard Library Imports**  
   All imports from `Node.js` `built-in`s or standard libraries (e.g., `fs`, `path`, `crypto`) should appear first. (Less common in browser-focused projects like this one.)

2. **External Package Imports**  
   Imports from third-party packages (e.g., `react`, `vitest`, `@supabase/supabase-js`) should follow, grouped together.

3. **Internal Module Imports**  
   Imports from within this project (e.g., `./components/Header`, `../hooks/useAuth`) should come last.

Within each group, order imports alphabetically by module name. Separate each group with a single blank line for clarity. Prefer named imports over default where it improves clarity.

After the final line of imports, other top-level declarations (e.g., `constants`, `types`) can follow.

**Example:**

```javascript
import crypto from 'crypto';
import fs from 'fs';

import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';

import { Header } from './components/Header';
import { useAuth } from '../hooks/useAuth';
```

---

## Dependency Injection & Ports

Any module that wraps an **external dependency** (auth, network, storage, a
third-party SDK) is built behind a *port* so it can be swapped for a fake in
tests. This is the frontend adaptation of the backend's trait-based dependency
injection — its `domain-concept` skill, Path B (`InnerClient` / `SecClient`).
Three roles:

1. **The port** — a TypeScript `interface` the app owns, written in the app's own
   vocabulary. The vendor and *its types* never appear in it. Where the backend
   keeps the dependency abstract with associated types, we use **app-owned domain
   types**: define the small shape the app actually needs (e.g.
   `AuthUser = { id; email }`) instead of threading the vendor's `User` /
   `Session` / `Error` types through the interface.
2. **The real adapter** — implements the port by wrapping the vendor and mapping
   its types onto the app's. This is the **only** place the vendor is imported
   and named (e.g. `supabaseAuthGateway`).
3. **The fake(s)** — implement the *same* port with fixed, named behaviour
   (`always{Behaviour}{Port}`), returning app types directly.

**Inject, don't mock.** Consumers depend on the port and receive an
implementation through a provider (React context) — production wires the real
adapter, tests inject a fake. There is nothing to `vi.mock`; that is the payoff.

Worked example: `src/lib/auth/` (the `AuthGateway` port + `supabaseAuthGateway`
adapter), with fakes in `src/test/fixtures/auth/`. The testing mechanics — the
custom `render()`, fake naming, and when a fake is warranted — live in
**TESTING.md §5**.

---

## Value Objects (Newtypes)

Parse free-floating input into a validated domain type **once, at the boundary
where it enters**, then hold that type everywhere downstream — the frontend
adaptation of the backend's value types (`domain-concept` skill, Path A: `Cik`,
`UserAgent`). "Parse, don't validate."

A value object is a small **class** that:

- keeps its inner value **private** and is constructed only through a static
  **smart constructor** (`parse`) that validates and normalises, throwing a
  domain error on invalid input — there is no other way to obtain one;
- exposes **accessors** in the domain's vocabulary (`.value`, plus any derived
  parts — e.g. an email's `.localPart` / `.domain`);
- is **immutable** — any transformation returns a new instance;
- provides **value equality** (`.equals`) — never compare instances with `===`;
- serialises transparently to its primitive via `toString()` / `toJSON()`, so it
  crosses template-string, storage, and JSON boundaries as a plain value. (React
  JSX is the one exception: render `value.value`, since JSX rejects object
  children regardless of `toString`.)

Its failure is a domain error following the **Error Display Format** below — a
`{Type}` error carrying a reason union with one variant per invariant:
`[InvalidEmail] Not a valid email address, Reason: '<reason>', Input: '<input>'`.

Worked example: `src/lib/domain/email.ts` (the `Email` value object +
`InvalidEmail`).

---

## Error Naming Conventions

### Error Classes

Error class names should follow consistent naming patterns based on the kind of error they represent:

**Adjective-First Pattern** (for describing the *state* of something):

- Use when the error represents an invalid or unexpected *quality* of data or state
- Format: `[Adjective][Noun]`
- Common adjectives: `Invalid`, `Missing`, `Unexpected`, `Unauthorized`
- Examples: `InvalidInput`, `MissingData`, `UnexpectedResponse`

**Failed-First Pattern** (for describing *failed actions*):

- Use when the error represents a specific action or operation that failed
- Format: `Failed[Action/Noun]`
- Examples: `FailedClientCreation`, `FailedRequestExecution`, `FailedOutputComputation`
- Avoid: `[Action]Failed`

**General Guidelines:**

- Keep error names concise but descriptive
- The error class name should clearly indicate what went wrong
- Be consistent within the same error domain or module
- Prefer specific names over generic ones (e.g., `FailedClientCreation` over `CreationError`)
- Consider using error codes or properties for programmatic handling.

### Error Display Format

Typed errors format to a consistent, parseable string, adapted from the backend
convention:

- **Leaf errors** (the root cause): `[ErrorName] High-level description` — add a
  `, Reason: '<detail>'` tail when the error carries a free-form detail the name
  alone doesn't convey (e.g. a vendor message).
- **Chained errors** (wrapping a cause): `[ErrorName] High-level description, Caused by: <inner>`
  — do not quote the inner error; it formats itself (pass it as the error's
  `cause`).
- Every segment carries a `[BracketedName]` prefix; a comma separates the
  description from `Reason:` / `Caused by:`; no trailing periods.
- Prefer a small class hierarchy — a base that extends `Error` and renders the
  format, with one subclass per case — over ad-hoc `throw new Error("...")`.
- Never build a message from `JSON.stringify` of an object or a thrown value: it
  is unstable and unparseable. Give collections/objects an explicit,
  deterministic string form instead.

Example: `[FailedAuthRequest] The auth request could not be completed, Reason: 'Auth service unavailable'`.
See `src/lib/auth/errors.ts` for a worked example.

---

## Library Code

### Testing

> **Frontend tests:** the strict/uniform doctrine below applies to the frontend
> too, with React/Vitest/Testing Library specifics. See [TESTING.md](./TESTING.md)
> for the full frontend testing doctrine (query priority, `user-event`, shared
> `src/test/` infra, coverage gate) and worked examples in this repo's style.

- Write a **comprehensive unit test suite** for the implemented code.
- If applicable, write **integration tests**.
- Use **pretty assertions** (built-in with Vitest/Jest for readable diffs, or via libraries like `chai` with plugins) for improved readability.
- Unit tests should follow a modified version of the  **"Arrange, Act, Assert"** pattern, that we call the **"Arrange, Define, Act, Assert"** pattern:
  - **Arrange**: Set up the test environment (create any necessary objects, mimic dependencies, etc.)
  - **Define**: Define the expected result (usually in a variable called `expectedResult`)
  - **Act**: Execute the code under test and capture the result (usually in a variable called `result`)
  - **Assert**: Verify the results (i.e., that the `result` matches the `expectedResult`)
    - **Note**: `expect(...).toEqual()` for deep equality, `expect(...).toBe()` for strict equality, as well as `expect(...).toBeTruthy()` and `expect(...).toBeFalsy()` for boolean checks.
    - **IMPORTANT**: Key rule: write **EXACTLY ONE** `expect(...)` assertion per test function to ensure clarity on what is being tested.
- Unit tests should be placed in a file alongside the code they test, using the naming convention `[filename].test.ts` (e.g., `useAuth.test.ts` for `useAuth.ts`).
- Unit tests should follow the `should ... when ...`naming convention for **test descriptions** (not functions!!) (i.e., the string passed to `it()` or `test()`).
  - **Note**: Test names should be descriptive and start with `should`. Test names can be verbose, explicit but clear naming is favored over brevity.
  - **Example**: `it('should return null when user is not authenticated', ...)` — the string `'should return null when user is not authenticated'` is the **test name/description**.
- Integration tests should be placed in the `tests` directory, with each test in its own file.

---

### Logging

- Use **structured logging** in application code only (not in libraries).
- Logs must:
  - Be formatted as **JSON**
  - **Avoid sensitive data** (e.g., passwords, API keys, Personally Identifiable Information (PII))
  - Include **specific fields** (see format below)
  - Use the correct **log level**:
    - `info`: Regular application state (e.g., "Server started", "User logged in")
    - `debug`: Development-level details (e.g., variable values, request/response payloads)
    - `warn`: Unexpected but non-breaking situations (e.g., deprecated API usage, retries)
    - `error`: Critical issues (e.g., failure to connect to a database, unhandled exceptions)
- For browser-based React apps, use `console.log`, `console.warn`, `console.error`, etc., or a lightweight logging library like `loglevel`.
- For Node.js backends or SSR, consider libraries like `pino` or `winston` for structured JSON logging.

### Structured Logging Format

All structured logs must be formatted as **JSON documents** with exactly **five required fields**:

- **`level`**: Log severity level
  - Valid values: `info`, `debug`, `warn`, `error`
- **`timestamp`**: When the event occurred
  - Format: **ISO 8601 UTC** (e.g., `2024-10-12T14:30:00Z`)
- **`event`**: The specific event that triggered log creation
  - Brief, descriptive identifier for the event type
  - Use `snake_case` singular nouns (e.g., `user_login` instead of `user_logins`)
  - A set of predefined event names should be maintained and used consistently - likely maintained using a TypeScript `enum` or a union type for type safety
- **`message`**: High-level information about the `event`
  - Human-readable summary of what happened
  - free text string explaining the `event`
- **`context`**: Detailed contextual information
  - Nested field that can contain arbitrary key-value pairs
  - Additional state information needed to understand the event
  - Include relevant variables, IDs, or environmental details

**Example:**

```json
{
  "level": "info",
  "timestamp": "2024-10-12T14:30:00Z",
  "event": "user_authentication_success",
  "message": "User successfully authenticated",
  "context": {
    "user_id": "12345",
    "session_id": "abc-xyz-789",
    "ip_address": "192.168.1.100"
  }
}
```

---

### Sitemap

Every public page is a top-level module under `src/pages/public/`. The registry
in `src/pages/public/sitemap.ts` (`SITEMAP_MEMBERS`) is the single source of
truth for the sitemap: the sitemap page (`src/pages/public/SitemapPage.tsx`)
renders its links from it, and the sitemap XML (`public/sitemap.xml`) is checked
against it. Correct sitemap data matters for SEO and for readers who navigate the
site by it.

**To add a public page:** put its module at the top level of `src/pages/public/`,
add an entry to `SITEMAP_MEMBERS`, add its URL to `public/sitemap.xml`, and add its
title and description to `PUBLIC_PAGE_TEXTS` in `src/lib/head/pageHead.ts`. A page in
`src/pages/internal/` needs a title in `PRIVATE_PAGE_TITLES` of the same file. A page never
sets its own title ([ADR 0064](docs/adr/0064-one-component-writes-the-head.md)).

**Every route of `src/App.tsx` other than `/` needs its rules in `public/_redirects`**, or it
answers 404. A public page needs only the rule for the slash at the end, because the build writes its
HTML file ([ADR 0067](docs/adr/0067-one-redirect-rule-per-route.md)). `src/redirects.test.ts` checks it.

**For a page that must NOT appear in the sitemap** (an auth-only page, or the
catch-all 404): put it in `src/pages/internal/`. Discovery is scoped to
`src/pages/public/`, so a sibling folder like `internal/` sits outside it and
stays off the sitemap. A page served at many URLs through a route parameter,
such as the company page at `/companies/:symbol`, gets its own folder, for example
`src/pages/company/`. `public/sitemap.xml` lists fixed URLs only. The build writes the
company pages to a second file, `sitemap-companies.xml` (`scripts/gold-files/sitemap.mjs`).

The sitemap-consistency gate is a unit test (`src/pages/public/sitemap.test.ts`,
run by `npm run test:ci`), so it needs no separate CI step. `discoverPageModules()`
walks the top level of `src/pages/public/` and the test locks three things
together: the discovered page modules equal the registry, and the registry paths
equal the `<loc>` URLs in `public/sitemap.xml`. Adding a page to the folder
without registering it, or registering one that does not exist, or a sitemap XML
that drifts from the registry, all fail the test. This is why it enforces the
sitemap is correct, not merely that someone remembered to touch the files.

---

## Pull Request Creation

**Open the PR without asking.** This rule is the explicit standing permission of the owner. If a
task changes the repository, commit the work and push the branch. If the branch has no open PR,
open one against `dev`. If the branch has an open PR, push to it and open no new PR. Then run the
`pr-iterate` skill until a review finds nothing new. A CI job that an `@claude` comment starts runs
no `pr-iterate`: it pushes and reports in its own comment, and merges nothing.

**Merge the PR without asking.** This rule is also the standing permission of the owner. When
`pr-iterate` reaches its Step 8 and the required checks `ci (ubuntu-22.04)` and
`Enforce Merge Policy (ubuntu-22.04)` are green on the head, squash-merge the PR into `dev` and
report to the owner. If the brief says "report, do not merge", report the PR as ready and stop.
The ruleset of `dev` allows only squash merges and
requires no approving review. Never merge a PR in these cases:

- It has a red check, or an open 🔴 or 🟡 finding. `pr-iterate`, Step 8, says when a finding is
  closed.
- It carries the GitHub label `needs-human`. A routine can remove the label that it added itself, if
  its file says so.
- Its ticket carries `pr-only` or `needs-human` ("Agent Labels on Tickets").

A merge into `dev` deploys a preview to Cloudflare Pages. This deploy needs no question. A merge
into `main` deploys the production site, so it follows the `release` skill: a merge commit, and
the visual sign-off of the owner for a user-facing change.

Open a PR only when the task changes files in the repository. A ticket whose output lives outside
the repository gets no PR. For example, a SPIKE that ends in a Linear document reports its findings
there.

When creating a pull request, always use the repository's PR template located at
`.github/pull_request_template.md`. Fill in all sections:

1. **Description** — what changed and why
2. **Related** — link to tickets, issues, or prior PRs
3. **Type of change** — check the appropriate box
4. **Test Plan** — how was this tested, how can a reviewer verify
5. **Checklist** — confirm guidelines are followed

Never use a freeform PR body or a different structure.

### PR Size Budget

Review quality collapses on large diffs — defect detection per line drops sharply once the
reviewer can no longer hold the change in their head. **PR size is a correctness concern, not a
matter of taste.**

- **Target ~200 reviewable LoC; 400 is the hard ceiling.**
- **Reviewable LoC** = hand-written code a human must reason about. It **excludes** generated
  scaffolding, `package-lock.json`, test fixtures and snapshots, vendored code, and pure
  moves/renames with no behavioral change.
- **Documentation and design docs are budgeted separately from code.** Reviewing prose is a
  different activity than reviewing logic; do not let a large doc crowd out the code budget, or
  vice versa. A doc has **no hard line ceiling**, but past **~400 lines changed** the PR must
  include a short **reading guide**: which sections are new vs. moved, which carry decisions, and
  what specifically needs scrutiny.
- **One ticket → one branch → one PR.** Branch from the latest `dev`. A branch that cannot merge
  within ~2 working days (5 working days maximum) was scoped too large — split the remaining work into a
  follow-up and merge what is done. Pull `dev` into your branch regularly so divergence stays small.

Work is committed to this budget **at ticket creation, not at PR time** — see the `linear` skill's
"Ticket Sizing" section for the sizing test and how to split a ticket. Slicing once the code exists
is when it costs the most.

#### Exceeding the Ceiling

An oversized PR is permitted **only with a declared exception** in the PR description, stating:

1. **Why it cannot be split** — e.g. a rename that must land atomically to keep `dev` building.
2. **How to review it** — commit-by-commit ordering, which files carry the real logic, and what
   is mechanical.

A silently oversized PR is itself a defect in the PR. If the answer to (1) is weak, split it.

#### Before Opening a PR

A diff can sit well under 200 lines and still overwhelm a reviewer when it bundles separable
concerns or embeds many open decisions at once. Run this scope gate **before** opening:

- **One-sentence scope test.** State the PR's purpose in a single sentence. If it needs an "and",
  it is more than one PR.
- **Mechanism before convention.** Ship a component or feature with minimal docs; refine contested
  prose or a *new* convention in a follow-up. Convention debates are where review rounds multiply.
- **No unrelated fixes.** A fix noticed in passing — an import order, a typo in another module —
  rides its own PR, never the feature's. A nit is the exception. Fix a nit from a review, or one
  in a file the PR changes, in that PR. Fix a nit from a release review in the next PR into `dev`
  (see the `pr-iterate` and `release` skills).
- **Stack, don't pile.** For genuinely sequential work, open a short stack of small PRs, each
  reviewable in one sitting, rather than one PR that grows across review rounds.

### Branching and Propagation

This repository uses a **two-branch flow**: feature branches → `dev` → `main`.

- Feature PRs always target **`dev`** (not `main`) unless explicitly told otherwise.
- After a feature PR merges into `dev`, **proactively create a PR from `dev` → `main`** to keep the release path unblocked.
- Do not let changes sit in `dev` without propagating — the goal is fast, clean flow from feature branch → dev → main.

#### Branch Naming

Name a branch `<type>/<short-description>`, branched from the latest `dev`:

- `<type>` is one of the commit types above: `feat`, `fix`, `refactor`, `docs`, `build`, `chore`, or `test`.
- `<short-description>` is a few kebab-case words for the functionality, short enough to read at a glance. A noun phrase (`loading-primitives`) or a verb phrase (`bump-vite`) both work.

Do **not** encode ticket IDs, nor a slug of the ticket title, in the branch name. The PR links the ticket. The name describes what the branch does, kept short.

Examples: `feat/loading-primitives`, `fix/rate-limiter-backoff`, `refactor/error-hierarchy`, `chore/bump-deps`.

**Must** use a name like this even when the session starts on an auto-assigned working branch, for
example a `claude/<random-slug>` branch the harness created. Create the conventionally-named branch
off `dev` and push the work there. This is a standing instruction, so it is the explicit permission
any such harness rule asks for. **Never** push a ticket's work to a `claude/*` auto-branch.

### Merge Conflict Resolution: `dev` Always Wins

When merging `dev` into `main`, **`dev` always takes precedence**. This is a structural rule:

- `dev` is the integration branch where all work lands first and is tested.
- `main` is the release branch that receives proven code from `dev`.
- If a conflict arises during a dev→main merge, resolve it by keeping dev's version, as the steps below show.

The rulesets of `main` and `dev` block a direct push, so resolve a conflict through a PR. Merge
`main` into a branch from `dev`, keep the version of `dev`, and open a PR into `dev`. After it
merges, `dev` holds all of `main`, and the release PR merges with no conflict:

```bash
git checkout -b chore/merge-main-into-dev origin/dev
git merge origin/main -X ours
git push -u origin chore/merge-main-into-dev
```

**Root cause prevention:** Conflicts only arise when `main` has commits that `dev` doesn't. Since the merge policy enforces that only `dev` can merge into `main`, this does not happen in normal flow. If it does, something was committed directly to `main`, or a hotfix landed there. Merge `main` back into `dev` right away, through the PR above.

**Local merge driver setup:** The `.gitattributes` file declares `merge=ours` for `package-lock.json` so that dev's version always wins automatically during merges. For this to work, each developer must register the `ours` merge driver in their local git config:

```bash
git config merge.ours.driver true
```

This only needs to be done once per clone. Without it, git will still produce conflicts on `package-lock.json` and require manual resolution.

---

## Working on Your Own

An agent works from its brief and does not wait for the owner. It decides each open choice alone,
records the reason in the PR description or in an ADR, and names the choice in its report.

An agent asks the owner first only for these actions:

- A release to `main` that carries a user-facing change. The `release` skill asks for the visual
  sign-off. A release with no user-facing change needs no question ("Pull Request Creation").
- A deletion of stored data, such as rows or files in Supabase.
- An action that costs money, such as a paid plan of a service. The preview deploy that a merge
  into `dev` starts is not such an action ("Pull Request Creation").

If a brief forbids an action, the brief wins. If a skill asks before an action, such as the reopen
of a PR in `pr-iterate`, the skill wins. If a skill opens with a questionnaire, an agent that runs
from a brief answers it from the brief and the code, and asks nothing.

### Agent Labels on Tickets

The Linear label group `AGENT` says how far an agent can take a ticket alone. A ticket holds at
most one label of the group. The levels, from the lowest to the highest:

| Label | What an agent can do alone |
| ----- | -------------------------- |
| `needs-human` | Nothing. A person decides first. A comment on the ticket names the decision |
| `pr-only` | Build the ticket, open the PR, and finish the review loop. A person merges |
| `agent-ready` | Everything up to and including the merge into `dev` |

- **No label:** no scheduled routine starts the ticket. An agent that a person asks to work on it
  follows that request and "Pull Request Creation".
- **Only a person raises the level**, removes `needs-human`, or sets `pr-only` or `agent-ready` on a
  ticket without a label. An agent can lower the level, and says why in a comment. It never
  removes the last label of the group. A routine can set a label on a ticket it creates, if its file
  says so.
- **On `pr-only`**, add the GitHub label `needs-human` to the PR when you open it. On a PR,
  the label blocks only the merge, and the review loop goes on. Only a person removes it there.
  To let the agent merge, the person sets the ticket to `agent-ready` and removes this label.
  This rule stays at level 3 of the Enforcement Ladder. An agent merges with the account of the
  owner, which can bypass a check.
- **If you are blocked**, or the next step needs the owner, set the ticket to `needs-human` and
  comment what you need and the label it had before. To let the agent go on, the person sets that
  label again, or removes `needs-human` if there was none. Decide every other open choice alone.
- **Read the label before you start**, and name it in the PR description, such as "Agent label:
  `agent-ready`" or "Agent label: none". A later session never changes a recorded label. Read the label
  again right before you merge. If a person lowered or removed it since the start, or you cannot
  read it, do not merge.
- No label replaces a question that "Working on Your Own", "Pull Request Creation", or a skill
  requires, such as the visual sign-off of a release.

The `linear` skill holds the label IDs.

---

## PR Review Guidelines

### Review Budget & Rubber-Stamping

An approval asserts that you checked the change. It is not a courtesy, and "looks good to me"
without a per-item verdict is not a review.

- **Review in sittings of at most ~400 LoC.** Concentration and defect detection degrade
  measurably beyond that. Split a large review across sittings rather than skimming it in one.
- **Never approve what you did not read.** If you reviewed only part, say which part, and approve
  only that scope — or ask for a split.
- **Review against the Definition of Done, not against vibes.** The ticket's DoD lists verifiable
  assertions; the PR's Test Plan says how to check them. Confirm each item holds. This chain —
  **DoD → Test Plan → per-item verdict** — is what makes an approval mean something.
- **Requesting a split is always legitimate.** A PR over the ceiling with no declared exception
  must be sent back to be sliced, however good the code is. Reviewability is part of done.
- **Raise the finding you are unsure about.** Put it in the list with the uncertainty stated,
  rather than silently deferring to the author.

### Review Stance

Start from the assumption that the PR contains at least one defect, gap, or unjustified decision.
Interrogate the change rather than affirm it. "No material issues" is a valid result, but only
after all four passes below run and the review states the residual risk. Never invent a finding to
fill an empty list. Never approve by silence: a review that finds nothing still names what it
verified and what risk remains.

A review does not interrupt to ask. It never calls `AskUserQuestion` and never waits for an
answer: when a skill below opens with a questionnaire, read the skill for its rules and take the
diff as the scope. An uncertain finding still goes in the list, with the uncertainty stated.

On a pull request the review job restores `.claude/` from the base branch and parks the PR's copy
in `.claude-pr/.claude/`. Apply the rules from the copy each pass below links. When the PR changes a
file under `.claude/`, review its version in `.claude-pr/.claude/`.

### Review Passes

Run four passes in this order: code, tests, documentation, wording. On the first review of a PR,
run all four. On every later round, run the code pass in full, then run the test, documentation,
and wording passes on the files that changed since the commit the last review named. When no
earlier review names one, or the commit it names is not reachable from `HEAD`, use the full diff
against the PR's base branch (`origin/dev` for a feature PR, `origin/main` for a release) and say
that you did.

**Pass 1 — Code.** Apply the "Review Budget & Rubber-Stamping", "Code Quality Review",
"Performance", "Correctness & Safety", and "Security" sections, and "Design Language Review" for a
user-facing change. Report:

1. **Summary** — 2-3 bullets on what the change does.
2. **Verdict chain** (required) — follow the chain DoD → Test Plan → per-item verdict. For each DoD
   item, state whether the diff proves it, and how you checked. Name anything you did not verify.
   If the PR links no ticket, use its Test Plan. If it carries no Test Plan, use the stated Type of
   change. Say which one you used.
3. **Adversarial pass** — list the edge cases, error paths, and ordering assumptions the author
   most likely did not test. State which are covered and which are not.

**Pass 2 — Tests.** Apply the [`testing` skill](.claude/skills/testing/SKILL.md) in Review mode and
the "Testing Review" section below. A test that passes for a reason unrelated to the property it
names is a 🔴 finding.

**Pass 3 — Documentation.** Apply the [`documentation` skill](.claude/skills/documentation/SKILL.md)
in Check mode against [`DOCUMENTATION.md`](./DOCUMENTATION.md) and the "Style & Documentation" and
"Documentation Consistency" sections below.

Report excess, not only absence. Documentation that repeats the signature, restates the code, or
explains a decision the reader cannot act on is a finding, and the fix is a deletion. Quote the
lines to delete.

**Pass 4 — Wording.** Apply the [`plain-english` skill](.claude/skills/plain-english/SKILL.md),
which picks its mode from the destination of the text. Read the changed files, the PR description,
and the commit messages in the diff you reviewed. Report the sentence and the rewrite.

### Findings

Report one list for all four passes. Reference the specific file and line.

- 🔴 Bug, security, correctness, or a guard that passes for the wrong reason (must fix)
- 🟡 Improvement, performance, design, or documentation excess (fix or justify)
- 🟣 Nit (optional)

For each 🔴 and 🟡, give a concrete failure scenario (inputs → wrong result, or reader → wrong
conclusion), then a code block with the fix. End the review by naming the commit you reviewed.

### Code Quality Review

- Readability and maintainability  
- Flag duplicated code  
- Ensure functions are focused and not overly long
- Make sure components, hooks, and functions follow the single responsibility principle
- Avoid side effects in functions (prefer pure functions where possible)
- Naming of variables, components, hooks, and functions must follow **Ottinger's Naming Rules** ([what they are](https://objectmentor.com/resources/articles/naming.htm)) (names should reveal intent, be pronounceable, avoid encodings, not be too cute, etc.)  
- Code within files and modules must follow the **Step-Down Rule** ([see explanation](https://dzone.com/articles/the-stepdown-rule)) (functions stay on one layer of abstraction, inside a module order functions by higher-level concepts first, details later)

### Performance

- Flag inefficiencies (e.g., unnecessary re-renders, missing `useMemo`/`useCallback`)
- Avoid premature optimization  

### Correctness & Safety

- Spot potential bugs and edge cases  
- Verify sufficient error handling  (e.g., `try/catch`, error boundaries, etc.)
- Ensure async code handles rejections properly (e.g., `await`, `.catch()`)

### Security

- Identify insecure practices (e.g., hardcoded secrets like exposed API keys)  
- Flag outdated or vulnerable libraries (`npm run security:check`)
- Avoid `dangerouslySetInnerHTML` or similar unsafe patterns in React components without sanitization

### Style & Documentation

- Ensure style conventions are followed  
- Check for meaningful comments and JSDoc — verified against [DOCUMENTATION.md](./DOCUMENTATION.md)
- Suggest clearer names and documentation where needed  
- **Check every English string the PR adds or changes against the
  [`plain-english`](.claude/skills/plain-english/SKILL.md) skill.** This covers JSDoc, inline
  comments, Storybook descriptions, error and toast strings, and the PR body itself. Flag AI slop
  strictly: an em dash splicing two sentences, a semicolon in prose, a restricted modal
  (`should`, `may`, `might`, `could`, `would`), a phrasal verb (`spin up`, `reach out`,
  `dive into`), or AI vocabulary (`delve`,
  `crucial`, `seamless`, `robust`, `comprehensive`, `leverage`, `showcase`). This is a required
  review dimension, not a nitpick.

### Documentation Consistency

- Cross-check code changes against `README.md`, API docs, usage guides, and inline examples  
- Flag when function names, parameters, or behaviors change but docs are not updated  
- Highlight outdated instructions or examples caused by code changes  
- Ensure new features or breaking changes are properly documented  
- Make sure that any new added pages are included in the sitemap page and sitemap XML file

### Design Language Review

Every user-facing change is measured against [DESIGN.md](./DESIGN.md):

- Does it hold the **dual mandate** — timeless AND modern, trustworthy AND elegant? Flag drift
  toward either pole (legacy-institution stiffness or generic-startup gloss)
- **Semantic tokens only** — flag raw hex or `oklch()` values in components (dark mode must keep working)
- **Font roles** used correctly — `font-classic` reserved for voice/values moments and page titles,
  Inter for working UI, `font-monospace` for numbers and tickers; running prose keeps its `65ch` justified measure
- **Motion conventions** — buttons carry `.btn-tactile`; height animates via `grid-template-rows`
  (`0fr` → `1fr`), never `display` toggles or the `max-height` trick — flag the wrong mechanism
  even when it currently looks fine; accent and motion stay restrained and purposeful
- **All themes and the component's breakpoints hold** — check the Storybook theme toggle and
  viewport variants for layout-bearing changes (today that's dark and light; hold in every
  theme the app ships, not just the one it was built in)
- **Values of very different sizes** — for a change to a chart, check it with data whose largest
  and smallest values differ by a factor of a thousand, such as the share classes of Berkshire
  Hathaway. Every value other than zero draws a visible mark. Unless DESIGN.md §3 "Values of very
  different sizes" names the chart as an exception, a raised mark carries its note and the text
  keeps the true value ([ADR 0039](docs/adr/0039-small-values-draw-at-a-floor.md))
- New reusable components ship **Storybook stories** for their meaningful states

### Testing Review

The full doctrine lives in [TESTING.md](./TESTING.md); review against it:

- Confirm sufficient test coverage — across the layers: unit (jsdom), interaction/play
  (Storybook), and story coverage of meaningful states
- Suggest missing edge cases or error condition tests
- Ensure React components have appropriate tests (e.g., rendering, props, state changes)  
- Verify tests follow the **"Arrange, Define, Act, Assert"** pattern with **exactly one
  `expect` per test** and `should … when …` names
- For UI changes: stories exist for new/changed states; interactive changes have a play test;
  layout-bearing changes are exercised at their breakpoints and in all themes
- **New or changed component means its story is updated. New logic means a unit test covers
  it.** A `src/components/ui` folder with no `.stories.tsx` fails the story-presence gate
  (`npm run check:stories`)

### What NOT to Do

- Avoid nitpicks on trivial formatting
- Do not raise whitespace, line breaks, or anything else Biome owns
- Do not suggest unnecessary rewrites if code is clear and correct
- Do not enforce rules outside these guidelines, [`DOCUMENTATION.md`](./DOCUMENTATION.md),
  [`TESTING.md`](./TESTING.md), [`DESIGN.md`](./DESIGN.md), and the `testing`, `documentation`,
  and `plain-english` skills

---

## Commit Guidelines

All commits must follow the following format:

```sh
<type>[<scope>]: <short summary>

[<commit body>]

[<footer>]
```

### Commit Types

- **`feat`**: Adds new functionality to code by adding functions or features
- **`fix`**: Restores intended functionality by fixing bugs (including linting errors) - does not intentionally add new functionality
- **`refactor`**: Improves existing code without adding functionality by, for example:
  - Simplifying code structure
  - Improving readability
  - Improving performance (time/space)
  - Reducing dependencies
  - etc.
- **`style`**: A specific type of refactoring. Formatting, indentation, or code style changes (no logic changes)
- **`perf`**: A specific type of refactoring. Performance-focused refactoring without changing external behavior
- **`test`**: Adds or modifies automated tests (specifications for expected behavior)
- **`docs`**: Changes only to software documentation. Usually in the form of JSDoc comments, or markdown files (design docs, README, etc.)
- **`ci`**: **Direct** changes to Continuous Integration pipeline configuration
- **`cd`**: **Direct** changes to Continuous Deployment pipeline configuration
- **`build`**: Changes affecting build system or dependencies. Changes to resulting build output, i.e., the bundle. (e.g., updating/ adding a new library dependency, changing the Vite/ TypeScript config). Usually in `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`.
- **`revert`**: Reverts a previous commit
- **`chore`**: Catchall commit type. For routine maintenance tasks not affecting app logic, CI/CD, or build output (e.g., updating files such as `.gitignore`, LICENSE files, generic project management templates, or updating automation scripts like `Makefile` files or similar.)

`.claude/` holds tooling for agents, such as skills, routines, and settings. It is not product code. A commit that changes only `.claude/` has the type `chore`, never `feat`, `fix`, or `docs`. A commit that also changes product code takes the type of the product change.

### Scope (Optional)

Add scope for area-specific changes when it helps understanding:

- Package names
- Service or module names
- Component areas

**Examples:**

- `feat(auth): add user login validation`
- `fix(database): handle connection timeout errors`

### Short Summary

- Use **imperative mood** ("add", not "added" or "adds")
- Keep under **72 characters**
- Be descriptive but concise

### Commit Body (Optional)

- Explain **why** the change was made, not what it does
- Use when additional context is needed
- Separate from summary with blank line

### Footer (Optional)

- Reference issues or breaking changes
- Use when relevant for context

**Example Commit:**

```sh
fix: prevent racing of requests

Introduce a request id and a reference to latest request. Dismiss
incoming responses other than from latest request.

Remove timeouts which were used to mitigate the racing issue but are
obsolete now.

Reviewed-by: Z
Refs: #123
```

---

## Skills

### What Is a Skill

A skill is a domain-specific knowledge bundle that loads into the agent's context only when relevant work is triggered. Skills live in `.claude/skills/{name}/SKILL.md`.

### What Belongs in a Skill vs. Elsewhere

| Content | Location | Loaded |
| ------- | -------- | ------ |
| Universal dev rules (all code) | AGENTS.md | Always |
| Domain knowledge for work on one area, such as components or pages | .claude/skills/{name}/SKILL.md | On trigger |
| Large reference data (lookup tables), few-shot examples, and examples taken from the codebase | .claude/skills/{name}/references/*.md | On demand |
| Live external data queries | MCP tools / WebFetch | Runtime |
| Decisions that later work must follow | docs/adr/ | On demand |
| Project status and strategy | Linear | Runtime |
| Prompts of scheduled, unattended sessions | .claude/routines/*.md | At run time |

### When to Create a Skill

Create a skill when:

- The knowledge is needed only for a specific subset of project work
- The content is substantial enough to waste context budget if always loaded
- The domain has procedures, invariants, or reference data that reduce hallucination
- The domain knowledge is expected to create meaningfully higher quality outputs

Do NOT create a skill when:

- The rule applies to all code universally → put it in AGENTS.md
- The content is a one-off decision → record it in the ticket or the PR, or in an ADR if the test in "Architecture Decision Records" says so
- You need to execute actions or query live systems → use a tool (MCP)
- The guidance is trivial or obvious from the code → neither

### Adding a New Skill

1. Create `.claude/skills/{name}/SKILL.md` with frontmatter (name, description, version)
2. Write procedures and decision rules in the body
3. Put lookup data, few-shot examples, and examples taken from the codebase in
   `.claude/skills/{name}/references/` as separate markdown files
4. Add staleness headers to reference files. The minimum is `last-verified` and `update-frequency`. Add `source` to say where the data comes from. Only add domain-specific fields when they apply.
5. If reference content derives from source code, note the source file in the header
6. If a reference file holds few-shot examples or examples taken from the codebase, its first
   paragraph says three things:
   - The file is a snapshot of the date in `last-verified`.
   - The file is a full list, or it is not.
   - Where an example differs from the rules of `SKILL.md`, the rules decide.

   A lookup table or a quoted standard needs no such paragraph.
7. Consider adding a **Self-Improvement** section if the skill covers a domain that evolves through usage (templates, conventions, examples). This section instructs the agent to propose updates to the skill when the user corrects or refines a pattern during use.

**Minimal SKILL.md example:**

```markdown
---
name: my-skill-name
description: >
  Use when [trigger conditions — what the user is working on or asking about].
version: 0.1.0
---

# Skill Title

## Purpose

[One paragraph: what domain knowledge this provides and why it matters.]

## Procedures

[Step-by-step rules and decision procedures for the domain.]

## Critical Invariants

[What must never be violated.]

## Authoritative Sources

- [Source name and URL or file path for live lookup]
```

### Best Practices

- Skills are auto-discovered. Do not list other skills inside a skill. A pointer to a prerequisite or next skill is fine.
- Keep SKILL.md focused on procedures and decision rules. Move large reference or lookup data, few-shot examples, and examples taken from the codebase into `references/`.
- Include "Authoritative Sources" section with URLs for live lookup when references are insufficient
- Include staleness instructions so the agent knows when to prompt for updates
- **Rules in `SKILL.md`, examples in `references/`.** `SKILL.md` keeps the rules and points to the
  reference file. A rule stays true when the code changes. An example taken from the codebase
  drifts. In `references/`, the header dates the example, and the first paragraph says how far it
  holds. So a new component or a moved file makes the example out of date, not the rule
- **Keep authoritative data as-is in terms of content.** When including external reference data (e.g., taxonomy files, standards documents), store it in its original form or a lossless format conversion. Do not rewrite, summarize, or reinterpret authoritative content. A copy that stays as it is cannot drift from the source.

---

## Routines

A routine is a scheduled task that starts a fresh cloud session on a fixed schedule, such as the
Dependabot review. Each routine of this repository has one file in `.claude/routines/`.

- **The file holds the routine.** A YAML header holds the scheduler fields: name, scheduled task
  ID, schedule, environment, session, notifications, model, and repositories. The body below it is the prompt.
- **The scheduler holds a pointer to the prompt.** The prompt of the scheduled task says: run the
  routine in `.claude/routines/<file>` on `main`. The session reads the file at run time, so a
  released PR changes the prompt. The header fields still live in the scheduler too.
- **Change a routine through a PR.** If the PR changes a header field, also change the scheduled
  task to match after the release. The header is the record of what the scheduler holds.
- **One repository, its own routines.** A routine lives in the repository it writes to. A routine
  that only reads another repository, such as the upstream sync, still lives here. A routine that
  writes to several repositories lives in `ironcapitaleu/arkad`.
- **Recreate a lost routine from its file.** Create a scheduled task with the fields of the header
  and the pointer prompt.

The **[`routine` skill](.claude/skills/routine/SKILL.md)** holds the file format, the sections of a
prompt, and the rules of an unattended run. Read it before you write or change a routine.

---

## Deviations

If you must deviate from any guideline, **include a code comment** explaining why. Consistency, safety, and clarity are the priorities in this project.

---

## JavaScript/TypeScript Guidelines

Some general guidelines to follow when writing JavaScript/TypeScript code in this project. Some of these (as well as rules that are not listed here) are enforced via linters or formatters, but it's good to gather some important ones in one place for reference.

### Variable Declaration

- General rule for variable declarations:
  - Use `const` by default
  - Use `let` when you need to reassign
  - Avoid `var` in modern JavaScript
- **Declare Objects with `const`**: Declaring objects with const will prevent any accidental change of type.
- **Declare Arrays with `const`**: Declaring arrays with const will prevent any accidental change of type.

### Variable Initialization

- **Initialize Variables**: Always initialize variables when declaring them.
- **Don't use `new Object()`**:
  - Use `""` instead of `new String()`
  - Use `0` instead of `new Number()`
  - Use `false` instead of `new Boolean()`
  - Use `{}` instead of `new Object()`
  - Use `[]` instead of `new Array()`
  - Use `function (){}` instead of `new Function()`

### TypeScript-Specific Guidelines

- Use TypeScript's type system effectively: prefer interfaces and types for complex structures, use unions and intersections as needed.
- Avoid using `any` type unless absolutely necessary; prefer more specific types.
- Use `unknown` instead of `any` when the type is not known
- Enable strict mode in `tsconfig.json` (`"strict": true`)
- Use `readonly` for properties that should not be modified after initialization
- Prefer `interface` over `type` for defining object shapes, unless using advanced type features

### Miscellaneous

- Use **arrow functions** for anonymous functions and callbacks
- Prefer **template literals** (`` `Hello, ${name}!` ``) over string
  concatenation (`'Hello, ' + name + '!'`)
- Avoid global variables, avoid `new`, avoid `==`, avoid `eval()`
- Always declare `local variables`
- Use **async/await** for asynchronous code instead of Promises directly
- **Declarations on Top**: Put all declarations at the top of each script or function.
- Use **triple equals (`===`)** for comparisons to avoid type coercion issues.
- **Avoid Number, String, and Boolean as Objects**: Always treat numbers, strings, or booleans as primitive values. Not as objects. Declaring these types as objects, slows down execution speed, and produces nasty side effects (e.g., cannot compare a String object with a string primitive), or cannot compare objects by default.
- **Avoid using `eval()`**: The `eval()` function is used to run text as code. In almost all cases, it should not be necessary to use it. It poses serious security risk as it allows arbitrary code to be executed.
- Never set `undefined` to a variable manually. Use `null` instead to indicate an empty value. As a guideline, JavaScript's `undefined` should only be used by the JavaScript engine itself. In other words, `undefined` is set naturally. Use `null` for intentional purposes, i.e., to indicate that a variable has no value for now.

---

## CSS Guidelines

### Layout Philosophy

- Think **outside-in**: design from the largest page regions down to the smallest component details before writing any CSS.
- Each container is responsible only for laying out its **direct children** — do not attempt to control deeply nested elements from a parent layout.
- Avoid using a single monolithic layout to control the entire page. Each component is its own layout context.
- Build in phases: macro layout → component layout → spacing and typography → visual polish. Do not style details before structure is solid.
- Write **semantic HTML first** — structure and content before any layout CSS.

### When to Use Grid vs. Flexbox

**Use Grid when:**

- Laying out elements in **two dimensions** (rows and columns simultaneously)
- A defined, explicit structure is needed — full page layout, card grids, named regions
- A component's sole responsibility is arranging items in a two-dimensional layout (e.g., `<CardGrid>`, `<PhotoGrid>`)

**Use Flexbox when:**

- Laying out elements in **one dimension** — a row of links or a vertical stack
- Items need to grow or shrink dynamically
- Aligning elements inside a component (icon + label, button groups, header with title and action)

Real-world pages use both: Grid for page structure, Flexbox inside regions for components.

| Scope | Primary tool |
| --- | --- |
| Page structure | Grid |
| Section / region layout | Grid or Flexbox |
| Individual component internals | Flexbox |
| Inline element alignment | Flexbox |

### React Components

- Inside a React component, **default to Flexbox**. Components are micro-layouts — small, self-contained pieces of UI that are almost always one-dimensional alignment problems.
- Reach for Grid inside a component only when the component's explicit purpose is a two-dimensional layout. Its children should still use Flexbox internally.
- A component that requires a complex internal Grid layout is often a signal that it is doing too much — revisit the single responsibility principle.

### Spacing

- Use **`gap`** on flex and grid containers for spacing between items — do not apply margins to individual children for this purpose.
- Use **`padding`** for internal component spacing (e.g., button padding, card padding, nav link hit areas).
- Use **`margin`** sparingly: acceptable for vertical rhythm in text-heavy content, one-off nudges, or `margin: 0 auto` for centering a block element with a fixed width.
- Avoid using `margin` for layout alignment — that is the responsibility of Grid and Flexbox.

### Responsive Design

- Consider **mobile and desktop layouts from the start**, not as an afterthought. Sketch at least two versions — mobile and desktop — before writing any CSS.
- Prefer **intrinsically responsive** techniques over explicit breakpoints where possible:
  - Grid: use `repeat(auto-fit, minmax(250px, 1fr))` to let the grid determine column count automatically
  - Flexbox: use `flex-wrap: wrap` combined with `flex-basis` to allow natural reflow without breakpoints
- When a layout direction change is required (e.g., row on desktop → column on mobile), use a media query — but prefer a single, deliberate breakpoint over many fragmented ones:

```css
.header {
  display: flex;
  flex-direction: row;
}

@media (max-width: 768px) {
  .header {
    flex-direction: column;
  }
}
```

- Avoid `px` for spacing and font sizes where `rem` or `em` would better support accessibility and scaling.

### Navigation — Mobile Patterns

- Do not simply collapse a horizontal nav into a visible vertical column on mobile — this is rarely the right UX choice.
- Prefer one of these established patterns:
  - **Hamburger menu** (most common): hide links by default, reveal on toggle via an `open` class controlled by JavaScript
  - **Slide-in drawer**: a panel sliding in from the left or right, suitable for app-like interfaces
  - **Bottom navigation bar**: fixed bar at the bottom of the screen, appropriate for mobile-first apps with 3–5 top-level destinations
- Ensure all tap targets meet the minimum accessible size of **44×44px**.

```css
.nav-links {
  display: flex;
  gap: 1rem;
}

.hamburger {
  display: none;
}

@media (max-width: 768px) {
  .nav-links {
    display: none;
    flex-direction: column;
    width: 100%;
  }

  .nav-links.open {
    display: flex;
  }

  .hamburger {
    display: block;
  }
}
```

### Collapse / Expand Animations

- Avoid toggling `display: none` / `display: block` when animated transitions are needed — it produces an instant snap with no animation.
- Avoid the `max-height` transition trick — it bases duration on the max value rather than actual content height, producing sluggish or uneven animations.
- Prefer the **`grid-template-rows` technique** for smooth, content-aware height transitions:

```css
.collapsible-body {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.3s ease;
}

.collapsible-body > div {
  overflow: hidden;
}

.collapsible-body.open {
  grid-template-rows: 1fr;
}
```

- Always include `aria-expanded` on trigger elements for accessibility.

---

## Reporting

When reporting information to the user, be extremely concise. Sacrifice grammar for the sake of concision. Follow the [`plain-english` skill](.claude/skills/plain-english/SKILL.md).
