# ADR 0037: TypeScript 6 Next to TypeScript 7 for Storybook

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-18 ([ironcapitaleu/frontend#536](https://github.com/ironcapitaleu/frontend/pull/536), accessed 2026-12-18) |
| Date | 2026-12-18 |
| Deciders | The project lead |
| Ticket | None |

## Context

The app compiles with TypeScript 7. Storybook 11 reads the props of a component through the
compiler API of the `typescript` package. TypeScript 7 does not ship that API. With TypeScript 7
installed as `typescript`, Storybook 11.0.7 prints a warning on every run. It says: "TypeScript 7
does not include the compiler API that Storybook uses to read your component types for Controls and
the Docs args table." It goes on: "If your project uses TypeScript 7, install TypeScript 7 and
TypeScript 6 side by side." It ends: "Until then, Controls and the Docs args table show no props."

95 story files in `src/` set `autodocs` on 2026-12-18, so the props table of each of those Docs
pages depends on the API.

Terms:

- **TS 7**: TypeScript 7.0.2, the compiler that checks the app.
- **TS 6**: the package `@typescript/typescript6`, which ships the TypeScript 6 compiler API.

## Decision

1. **`typescript` in `package.json` installs TS 6, and `@typescript/native` installs TS 7.** The
   entries read `"typescript": "npm:@typescript/typescript6@^6.0.2"` and
   `"@typescript/native": "npm:typescript@~7.0.2"`. Storybook imports `typescript` and gets the
   compiler API.
2. **Every type check calls TS 7 by its path, `node node_modules/@typescript/native/bin/tsc`.** Two
   installed packages declare a `tsc` command, so the bare `tsc` command can run either compiler.

## Options Considered

Measured on 2026-12-18 on the branch of ironcapitaleu/frontend#536, with npm 11 and Storybook
11.0.7.

| Option | Docs props tables | Compiler of `typing:check` |
| ------ | ----------------- | -------------------------- |
| **A (chosen): TS 6 as `typescript`, TS 7 as `@typescript/native`, TS 7 by path** | Filled. The build wrote prop data for all 97 story files | TS 7.0.2 |
| B: TS 7 as `typescript` only | Empty, by Storybook's warning | TS 7.0.2 |
| C: The packages of A, with the bare `tsc` command | Filled | TS 7 or TS 6, by the link order of npm |
| D: Stay on Storybook 10 | Filled | TS 7.0.2 |

- A keeps the props tables and pins the compiler.
- B loses the props tables on 95 Docs pages.
- C hides a switch to TS 6: `node_modules/@typescript/old` (TypeScript 6.0.3, a dependency of
  `@typescript/typescript6`) and `node_modules/@typescript/native` both declare `bin.tsc`. A clean
  `npm ci` linked TS 7 on this machine, but the lockfile does not fix the link order, and TS 6
  passes the same check, so nothing reports a switch.
- D leaves the dev dependencies on a major version that receives no new releases.

## Consequences

- The props tables of the Docs pages keep working.
- A script or a CI step that needs the compiler names the TS 7 path. The bare `tsc` command is not
  reliable in this repository.
- An editor that uses the TypeScript of the workspace finds TS 6 in `node_modules/typescript`. The
  editor and CI can then check with different compilers.
- `tsserver` in `node_modules/.bin` belongs to TypeScript 6.0.3.

## Open Questions

- Does Dependabot open bump PRs for the aliased `@typescript/native`? If not, TS 7 stays on 7.0.2.
  The next Dependabot run on `dev` answers it.
- A Storybook release that reads props with TS 7 ends this decision. Then `typescript` installs TS
  7 again, `@typescript/native` goes, and the scripts call `tsc`.

## Sources

- Storybook CLI output on 2026-12-18, `npm run test:storybook` with Storybook 11.0.7 and TS 7 as
  `typescript`: the warning quoted in Context.
- `grep -rln autodocs src .storybook | wc -l` on 2026-12-18: 95.
- `npm run build-storybook` on 2026-12-18 with option A: 97 files in
  `services/core/docgen/` of the build.
- `node -e "console.log(require('./node_modules/<pkg>/package.json').bin)"` on 2026-12-18:
  `@typescript/native` declares `tsc`, `@typescript/old` declares `tsc` and `tsserver`,
  `typescript` (`@typescript/typescript6` 6.0.2) declares `tsc6`.
