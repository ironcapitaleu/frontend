# ADR 0061: Reading Needs No Account, and Every User Can Save

| Field | Value |
| ----- | ----- |
| Date | 2026-12-24 |
| Decided by | The project owner approved both parts. The agent of STA-1021 proposed them |
| Ticket | [STA-1021](https://linear.app/state-machine/issue/STA-1021), accessed 2026-12-24 |

## Context

A visitor can sign in, but no page depends on the sign-in. The account area adds saved items, API
keys, and plans. The company pages, the screener, and the "Save" button need one answer to the
question what needs a sign-in.

## Assumptions

- The company pages and the screener stay free to read.

## Decision

1. **Every public page stays open to a signed-out visitor.** Only an action that stores something for
   a person needs a sign-in, such as "Save", an API key, or a plan.
2. **Every signed-in user can save companies and screens.** The type of plan does not matter.

## Options Considered

| Option | A signed-out visitor reads a company | A search engine reads a company |
| ------ | ------------------------------------ | ------------------------------- |
| **Sign-in only to store something (chosen)** | Yes | Yes |
| Sign-in to read the company pages | No | No |

For part 2, the other option was a limit on saved items for users without a paid plan. The owner left
it for later.

## Consequences

- A page or a chart never checks the sign-in before it shows its data.
- "Save" works for a signed-out visitor too: it leads to the sign-in.

## Open Questions

- A limit on saved items for users without a paid plan can come later. It changes part 2.

## Sources

- The approval of the owner: [STA-1021](https://linear.app/state-machine/issue/STA-1021), accessed
  2026-12-24.
