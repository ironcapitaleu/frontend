# ADR 0063: The Router State Carries the Page to Return to After a Sign-In

| Field | Value |
| ----- | ----- |
| Date | 2026-12-24 |
| Decided by | The agent of STA-1024 |
| Ticket | [STA-1024](https://linear.app/state-machine/issue/STA-1024), accessed 2026-12-24 |

## Context

A sign-in ends on `/login`. The header link, the account pages, and later the "Save" button need a
way back to the page where the visitor was. A sign-in with a code stays in the app. A provider and
the link of the mail leave it: a provider opens `/login` again, and the link opens `/auth/confirm`,
often in a new tab.

## Assumptions

- A visitor finishes a sign-in within one hour.
- A visitor opens the link of the mail in the browser that asked for it. In another browser, the
  sign-in works and ends on `/login`.

## Decision

1. **Each link to `/login` from a page outside the sign-in names that page in the router state.** The
   address stays `/login`.
2. **The sign-in page stores the path in the local storage before the visitor leaves it.** The path
   is valid for one hour, and the return removes it. The page of the mail link reads the path when it
   opens, because the first tab signs in at the same moment and removes it.
3. **Both sources accept only a path of this site**, and never a page of the sign-in.

## Amendment 1: The Router State Also Carries the Company to Save

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The agent of STA-1026 |

**Reason:** If the "Save" link itself stores the company, the company stays stored after the visitor
leaves without a sign-in. The next person who signs in on that browser then gets it.

**Decision:** A link that asks for a save adds the company to the router state as `saving`. The
sign-in page stores the company next to the path when a sign-in starts. A link that names a page and
no company removes a stored company at that moment.

**Consequences:**

- A new "Save" link passes `{ ...signInState(location), saving: company }`.
- A direct visit of `/login` within the hour keeps the stored company, because a return from a
  provider looks the same. If another person signs in there, that person gets the company.
- A sign-in page that a visitor left open still carries the company in its router state. If another
  person signs in there, that person gets the company.

## Amendment 2: The Router State Also Carries a Screen to Save

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The agent of STA-1026 |

**Reason:** The screener keeps its filters in the page only, so a sign-in loses them. A screen also
needs a name, so the page cannot save it alone. Any tab can save a company, because the save goes to
the account. The visitor enters the name of a screen, so its settings must reach the tab in front of
the visitor.

**Decision:** `saving` holds a company or the settings of a screen
([ADR 0066](0066-a-saved-screen-is-its-settings.md)). The tab that finishes the sign-in hands a
screen to the page in the router state, and removes it from the local storage. The page of the mail
link reads the screen when it opens, as it does with the path. The page then sets the filters from
the settings, removes the screen from the router state, and opens the dialog that asks for a name.

**Consequences:**

- The browser can hold one item to save. A new one replaces it.
- With the link of the mail, the first tab opens the dialog too, because it signs in at the same
  moment. A name in both tabs saves two screens.
- The cases of Amendment 1 hold for a screen too. The next person then sees the dialog with the
  settings, and nothing is saved until that person enters a name.

## Options Considered

| Option | Another site can set the target | Extra addresses for one page | Entries in the redirect list of Supabase |
| ------ | ------------------------------- | ---------------------------- | ---------------------------------------- |
| **Router state and local storage (chosen)** | No | None | `/login`, as today |
| A parameter, such as `/login?next=/screener` | Yes, through a link | One per page | A pattern for the parameter |
| Local storage alone | No | None | `/login`, as today |

- A parameter lets a foreign link choose where the sign-in ends, so only the check of the path
  protects the visitor.
- With local storage alone, a direct visit of `/login` cannot differ from a visit through a link.

## Consequences

- A new entry point, such as "Save", passes `signInState(location)` as the state of its link.
- A visitor who leaves the sign-in half done and opens `/login` directly within the hour still
  returns to the first page.
- A browser that blocks storage loses the way back for a provider and for the link of the mail. The
  sign-in itself works.

## Sources

- The sign-in flow: `src/pages/internal/LoginPage.tsx` and `src/pages/internal/AuthConfirmPage.tsx`
  at commit `16962cb`.
