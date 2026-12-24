# ADR 0062: The Account Area Lives Under `/account`, With One Path per Screen

| Field | Value |
| ----- | ----- |
| Date | 2026-12-24 |
| Decided by | The project owner approved the drawn screens. The agent of STA-1021 chose the paths, the redirects, and the folder |
| Ticket | [STA-1021](https://linear.app/state-machine/issue/STA-1021), accessed 2026-12-24 |

## Context

The account area has six screens: an overview, saved items, API keys, usage, plan and billing, and
the profile. Each screen comes in its own PR, and most of them wait for a backend. The menus, the
mails, and the screens need one rule for where a screen lives.

## Assumptions

- A screen of the account area shows the data of the signed-in user only.

## Decision

1. **Each screen of the account area has its own path under `/account`**, such as
   `/account/profile`. The screens become tabs of one page. `/account` itself leads to the first
   screen.
2. **A signed-out visitor at a path of the account area goes to `/login`.** The page draws no
   account content first.
3. **A screen, a tab, or a menu entry goes live only when its real data source exists.** Until then,
   the screen exists in Storybook alone.
4. **The pages of the account area live in `src/pages/internal/` and never appear in the sitemap.**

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

## Consequences

- A user can bookmark a screen of the account.
- A change of these paths breaks links in mails and bookmarks, so it needs a redirect.
- The check of the sign-in runs in the browser. It protects no data. Each backend checks the user on
  its own.

## Sources

- The company routes and the sign-in route: `src/App.tsx` at commit `bf29959`.
