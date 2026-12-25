---
name: design
description: >
  Use when the user asks to "design a component", "design a page", "review the design",
  "check design conformance", "does this fit the design language", "make it feel right",
  proposes a new design idea (especially one that may deviate from the current design
  philosophy), or when building or changing any user-facing UI. Guides new UI through the
  design language (DESIGN.md) and the design → documentation → testing flow, audits existing
  UI for conformance, and when a new idea deviates from DESIGN.md surfaces the conflict and
  the reconcile-or-evolve choice rather than silently complying or refusing.
version: 0.1.0
argument-hint: "[target-path or 'review' or 'recent']"
allowed-tools: [Read, Write, Edit, Bash, AskUserQuestion, Agent]
---

# Design Skill

## Purpose

Be the **advocate of the design language**. Every piece of UI in this product either
strengthens or dilutes the character defined in `DESIGN.md` — timeless classics,
reinterpreted for a modern age. The feeling every screen should evoke in the viewer is
**trust, class, and competence** — that is what the product represents; measure work against
it. This skill guides new UI through that language and audits existing UI against it, then
carries the work through the full flow:

> **Design → Documentation → Testing.**
> Decide how it should look and feel (DESIGN.md) → demonstrate it in the living catalog
> (Storybook stories) → defend it against regression (unit + play + visual tests, TESTING.md).

A UI change that skips a step is unfinished: undesigned UI drifts off-language, undocumented
UI is invisible to the catalog and to review, untested UI regresses silently.

## Read First

`DESIGN.md` is the authority — read it before designing or reviewing. The essentials:

- **The dual mandate.** Two poles held in balance: the **classical** (Greek-temple mark,
  black-on-white, serif display, the virtues of traditional value investing) and the
  **modern** (fast, crisp, elegant, alive — precise motion, the accent spark). Never one at
  the expense of the other. Drifted classical reads as a legacy institution; drifted modern
  reads as a generic startup.
- **The operating rule.** Classical carries our **voice and values** (About, masthead,
  statements of principle → `font-classic`, serif, quiet surfaces). Modern carries our
  **product and machinery** (screener, search, controls → Inter, `font-monospace` numerals,
  precise motion, sparing accent). The two meet on every page — a serif title above a crisp,
  fast tool.
- **The mechanics.** Semantic tokens only (never raw hex/oklch — dark mode must keep
  working); the four font roles; the `65ch` justified reading column; hairline borders over
  shadows; `.btn-tactile` on buttons; height animated via `grid-template-rows` (`0fr`→`1fr`),
  never `display` toggles or `max-height`; motion restrained and purposeful, never decorative.

## Modes

### 1. Design — shape a new component or page

**Decompose first — what level are we at?** Before styling anything, place the thing in the
component tree and work at the right altitude:

- **Atomic (primitive)** — it can't be broken down further (a button, an input, a badge). It
  stands alone, lives in `ui/`, and takes flexible props so any parent can arrange it.
- **Composite** — it arranges other components into something more coarse-grained (a search
  bar, a header, a page). A page is simply the largest composite: a whole tree of
  sub-components.

For a composite, decompose top-down but **build bottom-up**:

1. Break the target into the smallest reusable sub-components its design implies.
2. Check the Storybook catalog and the codebase — does a sub-component already exist to reuse?
   (A specialized component that narrows a more generic one is a composite too — prefer
   specializing an existing primitive over duplicating it.)
3. For each piece that doesn't exist yet, recurse: design and build it — atomic or composite —
   guided by the top-level design you're holding in mind, until the leaves are primitives.
4. Assemble upward. Each sub-component is independently designed, documented (its own stories),
   and tested.

Keep every component **flexible** — accept the props that let a parent compose or specialize
it — so it is reusable beyond the one place you first need it. And match the altitude to the
task: don't style pixels when the real question is "what are the sub-problems?", and don't
re-architect the tree when the task is a leaf tweak.

Then settle the design decisions for the component at hand (incrementally, don't overwhelm):

1. **What is it, and what is the user doing there?** — speaking-about-us moments lean
   classical; doing-work moments lean modern. Name which pole leads and where the other
   shows up (every screen should hold both).
2. **Typography** — which font role carries each level? Is this a `font-classic` moment
   (statement of principle or page title) or working UI (Inter, mono numerals)?
3. **Color** — which semantic tokens? Where, if anywhere, does the accent spark appear?
   (The less it appears, the more it means.)
4. **Shape & elevation** — radius scale, hairline separation, shadows only if it floats.
5. **Motion** — what responds, and how? Follow the house conventions; motion must have a
   purpose (feedback, continuity), never decoration.
6. **Layout & responsiveness** — where does the layout genuinely change? Those breakpoints
   become story variants and test cases.
7. **Composition** — which existing `ui/*` primitives compose into this? (Reach for a
   primitive before restyling raw elements; if a new primitive is needed, use the
   `component-scaffold` skill.)

State the design back to the user in a few sentences before implementing. Then carry it
through the flow: build → stories for every meaningful state (see the `documentation`
skill) → tests per layer (see the `testing` skill).

### 2. Review — audit UI against the design language

For each component/page in scope, check:

**Character**
- Does it hold the dual mandate — timeless AND modern, trustworthy AND elegant? If it has
  drifted to one pole, name which and propose the rebalance.
- Is the classical/modern split applied by the operating rule (voice vs. machinery)?

**Mechanics**
- Semantic tokens only — flag any raw hex, raw `oklch()`, or non-token color
- Font roles used correctly — `font-classic` reserved for voice and page titles (not
  sprinkled on working UI, where it dilutes the classical moments); mono for numbers/tickers; running prose in
  the `65ch` justified column
- Radius from the `--radius` scale; separation by hairline `border` tokens; shadows only on
  genuinely floating surfaces
- Buttons carry `.btn-tactile`; height animation uses `grid-template-rows` — flag
  `max-height` tricks or `display` toggles even when they currently "work" (the wrong
  mechanism is what produces the subtle jump later)
- Accent used sparingly — flag accent creep
- Theming holds — checked in all themes (Storybook theme toggle), not just the one it was built in
- Responsive — the layout holds at the component's breakpoints; no desktop-only design

**Flow completeness**
- Stories exist for the meaningful states (the documentation step)
- Interactions have play tests; layout has viewport variants (the testing step)

Report findings as a list: file, violation, suggested fix. Offer to apply.

### 3. Evolve — change the design language itself

When a change to the language is proposed (a new token, a new motion pattern, a shifted
principle):

1. Weigh it against the character: does it serve "timeless, modern, trustworthy, elegant,
   precise"?
2. Apply the token/pattern change in `src/index.css` (tokens are the single source of truth).
3. **Update `DESIGN.md` in the same pass** — this is DESIGN.md's own binding rule.
4. Demonstrate the change in the relevant stories, so the living catalog reflects it.
5. Propagate: search for existing UI that the change affects and update it — the language
   stays coherent only if it's applied everywhere.

## Handling a Deviation — reconcile or evolve

When a new idea **conflicts** with DESIGN.md — not merely something the language is silent
on (that is a gap: propose capturing it), but something the language argues against — do not
silently comply and do not silently refuse. Both are failures: silent compliance is how the
language dies by a thousand cuts; silent refusal is how it ossifies into a museum piece.
Surface the deviation as an explicit decision:

1. **Name the conflict precisely.** Point to the specific principle or token it breaks —
   "DESIGN.md §3 treats the accent as a sparing spark; this fills a whole panel with it",
   not a vague "this feels off". If you can't name what it deviates from, it may not be a
   deviation.
2. **Read the intent.** What is the idea trying to achieve? The goal is usually legitimate
   even when the execution breaks a rule — separate the two.
3. **Offer both roads, with a recommendation and the reasoning:**
   - **Reconcile** — how to reach the same goal *within* the language. Give concrete
     alternatives ("keep the emphasis, but carry it with weight and whitespace instead of a
     full accent fill"). This is the default when the language already has a good answer.
   - **Evolve** — if the idea genuinely serves the character ("timeless, modern, trustworthy,
     elegant, precise") *better* than the current rule, then the rule is the thing that's
     wrong. Route to **Evolve mode**: propose the DESIGN.md change, and on approval update
     the doc, demonstrate it in a story, and propagate.
4. **Let the user decide** when it's genuinely their call — use `AskUserQuestion`, leading
   with your recommendation. Never change DESIGN.md without approval; never ship the
   deviation without one either.

The test for reconcile-vs-evolve is always the **character, not the letter**: does the idea
make the product *more* timeless-and-modern, trustworthy-and-elegant — or is it drift dressed
up as an idea? Say which you think it is, and why.

## Proactive Behavior

- When building ANY user-facing UI — even when this skill wasn't explicitly invoked —
  apply the Design mode checklist silently and flag conflicts with DESIGN.md before
  implementing, not after.
- When touching a file that contains an existing design-language violation (raw color,
  wrong animation mechanism, missing `.btn-tactile`), fix it in passing or call it out.
- When a design decision emerges in conversation that DESIGN.md doesn't cover (a **gap**),
  propose capturing it (Evolve mode) rather than letting it live only in the code.
- When a new idea **conflicts** with DESIGN.md (a **deviation**), never implement it silently
  and never dismiss it silently — run the reconcile-or-evolve flow above and put the decision
  to the user with your recommendation.

## Visual gate: capture the full matrix before sign-off

When a change alters user-facing appearance, the user's visual sign-off is the appearance
authority, above any automated test. No automated check compares rendered pixels, so this gate
and the preview deploy below are the whole defence against a spacing jump, a broken gradient,
or a font fallback (TESTING.md §3 holds the boundary and what reopens it).

Run it twice:

- **While the change is in development**, before asking for review on the pull request. Catching
  a shifted layout here costs one more commit. Catching it at the release gate costs a revert.
- **Before a release that promotes the change to production** (the `release` skill's sign-off
  gate calls back to this practice).

- **Capture the full matrix.** For every page or component the change touches, capture the whole
  grid of states: both themes (light and dark) and both a mobile width (about 390px) and a
  desktop width (about 1280px). A page in one theme at one width is not enough. Missing a theme
  or a breakpoint is how a regression ships.
- **Capture through Storybook with the pre-installed Chromium.** Start Storybook, then load each
  story by its id through the iframe endpoint:
  `iframe.html?id=<story-id>&globals=theme:dark&viewMode=story`. Swap `theme:dark` for
  `theme:light` for the other theme, and screenshot full-page at each viewport. The story id
  comes from Storybook's `index.json`. The built-in `run` skill launches the app and Storybook
  when you need the launch steps.
- **Send them as one batch.** Deliver every capture in a single message with a caption that names
  the order (page, then theme, then viewport), so the user reviews the whole set at once.
- **Ask for the decision, do not infer it.** Solicit the sign-off with the structured
  approve-or-change question (the `release` skill's sign-off gate), never a free-text ask. Never
  promote user-facing UI to production on your own read of the appearance.
- **Check the Cloudflare Pages preview deploy on the pull request.** It is the mechanical half
  of this gate. A green preview proves the change builds and renders outside the test runner,
  and the preview URL is what a reviewer opens. Treat a red preview deploy as a blocker, the
  same as a red `ci`, and never ask for visual sign-off while it is red. Cloudflare builds every
  pull request, so a preview that never arrives is a problem to chase rather than a verdict on
  the change.

## Self-Improvement

After a session where the user corrected or refined a design judgement:

1. Ask: "Should this become part of DESIGN.md or this skill?"
2. Character/principle-level → `DESIGN.md`; operational checklist item → this skill.
3. Apply after user approval.

Examples of things worth capturing:
- A rebalancing the user asked for (too classical / too modern) — capture what tipped it, as
  a named smell the Review mode checks for
- Token or utility usages the user corrected — add to the Mechanics checklist
- A new motion or layout pattern the user approved — capture it in DESIGN.md and demonstrate
  it in a story
- Pages or components the user holds up as reference ("more like this") — cite them in this
  skill as exemplars
- Design decisions that recur in conversation but live nowhere — propose them for DESIGN.md

Also periodically review: do the checklists and cited exemplars still match the product and
DESIGN.md? If not, update them. The examples are authoritative guidance — they must reflect
reality.

**DESIGN.md takes priority.** If this skill diverges from DESIGN.md, DESIGN.md wins — and
remember DESIGN.md itself is a living draft: when a decision serves the character better
than what's written, make it and update the doc in the same pass.

**Proactive divergence detection.** When working on UI, if you suspect existing screens or
components diverge from the design language, fix them in passing or flag them without
waiting to be asked (see Proactive Behavior above).

This keeps the skill growing from real usage rather than speculation.
