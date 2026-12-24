# ADR 0061: Reading Needs No Account, and the Account Area Lives Under `/account`

| Field | Value |
| ----- | ----- |
| Date | 2026-12-24 |
| Decided by | The project owner approved the scope and the drawn screens. The agent of STA-1021 proposed them, and chose parts 3 to 5 of the decision |
| Ticket | [STA-1021](https://linear.app/state-machine/issue/STA-1021), accessed 2026-12-24 |

## Context

A visitor can sign in at `/login` with a mail code, Google, or GitHub, but no page depends on the
sign-in. The account area adds six screens: an overview, saved items, API keys, usage, plan and
billing, and the profile. Each screen comes in its own PR, and most of them wait for a backend. The
pages, the "Save" button, and the header need one answer to two questions: what needs a sign-in, and
where the screens of the account live.

## Assumptions

- The company pages and the screener stay free to read.
- A screen of the account area shows the data of the signed-in user only. Nobody shares its address.

## Decision

1. **Every public page stays open to a signed-out visitor.** Only an action that stores something for
   a person needs a sign-in, such as "Save", an API key, or a plan.
2. **Every signed-in user can save companies and screens.** The type of plan does not matter.
3. **Each screen of the account area has its own path under `/account`**, such as
   `/account/profile`. The screens become tabs of one page. `/account` itself leads to the first
   screen.
4. **A signed-out visitor at a path of the account area goes to `/login`.** The page draws no
   account content first.
5. **A screen, a tab, or a menu entry goes live only when its real data source exists.** Until then,
   the screen exists in Storybook alone.
6. **The pages of the account area live in `src/pages/internal/` and never appear in the sitemap.**

## Options Considered

| Option | Link to one screen | Back button between screens | Load of one screen |
| ------ | ------------------ | --------------------------- | ------------------ |
| **A path per screen (chosen)** | Yes | Yes | Only its own data |
| One long page at `/account` | With an anchor | No | The data of all six screens |
| A dialog over the current page | No | No | Only its own data |

- A mail or an error message can link to one screen, such as the plan, only if the screen has an
  address.
- The company page already has a path per tab, at `/companies/:symbol/:tab`, so a reader knows the
  pattern.
- A sign-in wall on the company pages was not an option. It hides the pages from readers and from
  search engines.

## Consequences

- A user can bookmark a screen of the account.
- A change of these paths breaks links in mails and bookmarks, so it needs a redirect.
- The check of the sign-in runs in the browser. It protects no data. Each backend checks the user on
  its own.

## Open Questions

- A limit on saved items for users without a paid plan can come later. It changes part 2.

## Sources

- The approval of the owner: [STA-1021](https://linear.app/state-machine/issue/STA-1021), accessed
  2026-12-24.
- The company routes and the sign-in route: `src/App.tsx` at commit `bf29959`.
