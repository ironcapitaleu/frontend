# ADR 0047: Group the Minor and Patch Updates of Each Ecosystem

| Field | Value |
| ----- | ----- |
| Date | 2026-12-22 |
| Decided by | The owner, in the chat |
| Ticket | None |

## Context

Dependabot opens update PRs into `dev` once a week. Until this ADR it used three groups: GitHub
Actions, the development packages of npm, and the production packages of npm. Each group also took
major updates.

The routine that reviews these PRs never merges a major update. It hands off a PR with a major
update as a whole, so every small update in the same PR waits for a person. Both npm groups change
`package-lock.json`, so the merge of one makes Dependabot rebase the other, and the rebase runs CI
again.

In this ADR, a major update changes the first number of a version, such as 1.4 to 2.0 or 0.9 to
1.0. An update that stays below 1.0, such as 0.4 to 0.5, is a minor update. On 2026-12-21, the
backend repository `arkad` started to group its `cargo` updates and counts 0.4 to 0.5 as minor too.

The choice binds `.github/dependabot.yaml` and the Dependabot routine, which reads the group names
and the meaning of a major update.

## Assumptions

- A minor update below 1.0 rarely breaks the site, and CI catches a break. If such updates start to
  fail CI often, or one breaks the site with a green CI, the decision is open again.

## Decision

1. **One PR per ecosystem and week holds all its minor and patch updates.** The groups are
   `npm-minor-and-patch` and `github-actions-minor-and-patch`.
2. **A major update keeps a PR of its own.** A person decides on it.
3. **A security update keeps a PR of its own.** `applies-to: version-updates` leaves it out of the
   groups.
4. **An update that stays below 1.0 counts as minor.** Before this ADR, the Dependabot routine
   counted 0.4 to 0.5 as major and left it to a person. Now the routine can merge such an update
   with its group, after it reads the release notes for breaking changes. An update from 0.9 to 1.0
   stays major.

## Amendment 1: One PR for the Major Update of a Package Family

Date: 2026-12-23. The owner asked for the change in the chat. Claude chose the families.

**Reason.** Some packages accept only one major version of another package. The package files of
2026-12-23 name these peer dependencies:

- The six direct `@storybook` packages need `storybook` `^11.0.7`.
- `@vitest/browser-playwright` and `@vitest/coverage-v8` need `vitest` `5.1.2`, and
  `@testing-library/jest-dom` needs `vitest` `>=5 <6`.
- `react-dom` needs `react` `^19.3.1`, and `@types/react-dom` needs `@types/react` `^19.3.0`.

A PR that moves one of them alone to the next major version can fail `npm ci`. `react-is` and the
types follow the major version of `react`, so they move with it. The review of
[ironcapitaleu/frontend#679](https://github.com/ironcapitaleu/frontend/pull/679), accessed
2026-12-23, found this.

**Decision.** A package family shares one PR for its major update. The groups are `storybook-major`,
`vitest-major`, and `react-major`. This changes part 2 of the Decision for these packages. Every
other major update keeps a PR of its own, and a person still decides on each major update.

**Consequences.**

- The minor and patch updates of a family stay in `npm-minor-and-patch`.
- A package outside a family can still block a major update. For example,
  `@vitejs/plugin-react` needs `vite` `^8.0.0`, so it can block the next one of Vite.
- The three groups are not tested. The GitHub docs say that a dependency goes into the first group
  that it matches ([Dependabot options
  reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference),
  read through a web search on 2026-12-23). This amendment does not settle whether a major update
  matches a group for minor and patch updates. If a family still splits, put its group first,
  remove its `update-types`, and leave the family out of `npm-minor-and-patch`. The group then takes
  every update of the family, so a major update also holds back its small updates.

**Two corrected facts of "Consequences".**

- The routine can merge the small updates of a week in the first run after they arrive, not in the
  same night.
- `@dependabot ignore` also closes the grouped PR ([Dependabot pull request comment
  commands](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-pull-request-comment-commands),
  read through a web search on 2026-12-23). The other updates of the group wait for a new PR.

## Options Considered

| Option | npm PRs per week without a major update | What a major update blocks |
| ------ | --------------------------------------- | -------------------------- |
| **A: one npm group for minor and patch updates (chosen)** | 1 | Only itself |
| B: a development and a production group for minor and patch updates | 2 | Only itself |
| C: a development and a production group for all updates (the state before) | 2 | Every update of its group |

- A gives the fewest PRs, and a major update holds back no update of another package.
- B shows at once whether an update reaches the user, but keeps the rebase.

## Consequences

- The routine can merge the small updates of a week in the night they arrive.
- An update that fails CI blocks the other updates of its group. A person takes it out with
  `@dependabot ignore <package> minor version` or `patch version`, and lets it in again with
  `@dependabot unignore <package>`.
- A week with several major updates opens several PRs, and each one waits for a person. Dependabot
  opens no new update PR at its limit of open PRs, so the limit is 20 for each ecosystem. At 20
  open PRs, the small updates stop too.
- This ADR does not test how Dependabot classifies an update below 1.0. If Dependabot counts 0.4 to
  0.5 as major, that update gets a PR of its own.

## Sources

- The three groups before this ADR: `git show 2c12fb1:.github/dependabot.yaml`.
- The rule for versions below 1.0 before this ADR:
  `git show 2c12fb1:.claude/routines/dependabot-review-and-merge.md`, "Major-bump policy".
- The groups of `arkad`: `git show ab3ac2d:.github/dependabot.yaml` in `ironcapitaleu/arkad`.
