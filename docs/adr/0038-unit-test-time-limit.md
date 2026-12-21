# ADR 0038: Unit-Test Time Limit of 1000 ms on CI

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-20 ([ironcapitaleu/frontend#612](https://github.com/ironcapitaleu/frontend/pull/612), accessed 2026-12-20). Amendment 1 proposed on 2026-12-21. The project lead confirms |
| Date | 2026-12-20 |
| Deciders | The project lead |
| Ticket | None |

## Context

A unit test runs on every PR, so its speed sets the pace of the review loop. `npm run
check:test-time` reads the Vitest JSON report of `npm run test:ci`. It lists each unit test that
takes the list limit or longer, and fails CI on one that takes the fail limit or longer. The
limits bind every unit test in the repo.

Terms:

- **List limit**: the time at which a test shows as a warning annotation.
- **Fail limit**: the time at which a test fails the `Unit tests` job.
- **Local run**: `npm run test:ci` on the development container.
- **CI run**: the `Unit tests` job on the `ubuntu-22.04` GitHub runner, with coverage on.

On 2026-12-20, a local run of 2538 unit tests took 35.7 s of test time. 112 tests took 100 ms
or longer, and the slowest took 364 ms.

Two CI runs of the same tests gave different times. Of the slow tests that both runs list, the
second run took 1.1 to 1.7 times as long as the first. Three tests that took 341 to 381 ms in
the first run took 527 to 590 ms in the second. One test took 195 ms locally and 527 ms on CI,
2.7 times as long.

Most slow tests render a whole page to check one rule. StockScreener takes about 150 ms to
render with no clicks. In SideBySide, the first render of a file takes about 160 ms and each
later render takes about 50 ms. The same rule tested as a plain function takes about 1 ms.

## Decision

1. **The list limit is 100 ms and the fail limit is 1000 ms.** Both live in
   `scripts/test-time/slowTests.mjs`.
2. **The limits only go down.** Each PR that moves the rules of a page out of page tests and into
   function tests lowers the fail limit when the slowest CI time allows it. The next steps are
   500 ms, then 200 ms.
3. **A test over the fail limit gets faster, and the limit stays.**

## Amendment 1: The Fail Limit Stays at 1000 ms

Date: 2026-12-21.

**Reason.** The page rules of SideBySide, StockScreener, CompanyPage, and the contact page now
have function tests, and the slowest CI time is still 284 to 567 ms. Measured on 2026-12-21. The
local runs used commit `ce59142`:

| Cost | Size | Source |
| ---- | ---- | ------ |
| Slowest test per CI run | 360, 521, 567, 411, 511, 444, 284, 545 ms | The eight CI runs in Sources, in their order there, step "Unit Test Time Check" |
| Slowest test, local run with coverage | 394 ms | `npm run test:ci` |
| Slowest test, local run without coverage | 298 ms | `npx vitest run --project unit` |
| The same four tests without and with coverage, local runs | 298 → 394, 231 → 394, 293 → 371, 224 → 327 ms (+32, +71, +27, +46 %) | `ContactPage` success dialog, first `SideBySidePage` test, `App` screener link, `CompanyPage` quarterly view, in the two runs above |
| First test of a file, against a later test of the same file | 205 ms against 110 ms | `SideBySidePage.test.tsx`, three local runs |
| jsdom start-up on the first style lookup | about 50 ms | A CPU profile of the first test of `SideBySidePage.test.tsx` |
| The same first test with that start-up paid in the setup file | 190 ms against 205 ms | Three local runs each |

- Most of the cost of a first test is the JavaScript engine compiling React and the page code on
  first use. A setup file cannot remove that cost, only move it.
- Coverage adds 27 to 71 % to the time of a test, and the gate measures under coverage.
- 4 of the 8 CI runs had a test over 500 ms. A fail limit of 500 ms fails CI runs with no test
  change, as it did on 2026-12-20.

**Decision.** The fail limit stays at 1000 ms. Part 2 of the decision no longer plans the steps to
500 ms and 200 ms. Its rule that the limits only go down stays: a PR can lower the fail limit when
the slowest CI time leaves room under the new limit. The list limit stays at 100 ms. A test over
100 ms stays on the list, so a slower test still shows.

**Consequences.**

- The fail limit is no reason to rewrite a page test.
- A slow test still gets faster when the list shows it, as part 3 of the decision says.
- The first open question is closed. Page rules that move into functions do not bring the fail
  limit to 500 ms.
- A move to another CI runner, or a gate that times tests without coverage, reopens the limit.

## Options Considered

Measured on 2026-12-20 on CI runs 50676718548 (commit `ce02127`) and 50677298205 (commit
`c741e0c`) of this repository.

| Option | Slowest CI time | Fails on a run with no test change |
| ------ | --------------- | ---------------------------------- |
| **Fail at 1000 ms (chosen)** | 590 ms | Not in the two runs: the slowest test fails only at 1.7 times its highest CI time, the top of the measured spread |
| Fail at 500 ms | 590 ms | Yes: the second run failed three tests that the first passed |
| Fail at 500 ms on the local run only | 364 ms locally | No, but CI checks no time |

- 1000 ms is above the slowest CI time with room for the noise of the runner. CI still fails a
  test that is far slower than the rest.
- 500 ms failed on CI with no change to the failing tests, so a red build said nothing about the
  PR.
- A local-only gate leaves CI without a check, and nothing proves the local run happened.

## Consequences

- CI fails a unit test only when it is far slower than the rest.
- A test between 500 and 1000 ms on CI passes. The list still shows it as a warning.
- A run more than 1.7 times as slow as the slowest measured run can fail a test with no change.
  That test then gets faster, as part 3 of the decision says.
- The gate measures the time of each test under parallel load with coverage on. It does not
  measure the time of the whole suite.

## Open Questions

- When the page tests of SideBySide and StockScreener check their rules as functions, the
  slowest CI time drops. Then the fail limit goes to 500 ms. The project lead decides each step.
- A faster or slower CI runner changes the noise. A move to another runner reopens the limit.

## Sources

- CI run 50676718548, job 156372832333, annotations of step "Unit Test Time Check", read on 2026-12-20.
- CI run 50677298205, job 156374724160, annotations of step "Unit Test Time Check", read on 2026-12-20.
- `npm run test:ci` and `node scripts/test-time/check.mjs reports/unit-tests.json` on commit
  `c741e0c`, run on 2026-12-20.
- CI runs 50695218606, 50696068828, 50696532834, 50696950192, 50697195215, 50698974118,
  50699220860, and 50699478737, annotations of step "Unit Test Time Check", read on 2026-12-21.
- `npm run test:ci`, `npx vitest run --project unit`, and a CPU profile of
  `src/pages/public/SideBySidePage.test.tsx` on commit `ce59142`, run on 2026-12-21.
