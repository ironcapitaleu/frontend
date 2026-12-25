# ADR 0079: The Only Account That Holds the Email Stays Connected

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The agent of STA-1032 |
| Ticket | ([STA-1032](https://linear.app/state-machine/issue/STA-1032), accessed 2026-12-25) |

## Context

A signed-in user can connect and disconnect Google and GitHub accounts. The ticket says that the
last sign-in method cannot be removed. The app sends sign-in codes to the email of the user, so
this email decides who can sign in.

Supabase Auth stores each way to sign in as an identity: the email, Google, or GitHub. A user who
signed up with Google can have no email identity. Supabase refuses to remove the last identity. If
no identity that stays holds the email of the user, Supabase replaces this email with the email of
another identity. The choice binds the `AuthGateway` port, the card that shows the sign-in methods,
and the settings of the Supabase project.

## Assumptions

- Supabase replaces the email as its source says. This is false if a test on the hosted project
  removes the only identity with the email of the user, and the email stays.
- Few users need to disconnect the account that holds their email. A sign that this is false: users
  report that they cannot disconnect an account.

## Decision

1. **A user can disconnect an account only if another identity holds the email of the user.** The
   port reports this in `removable`, and `disconnectProvider` checks it again before the call.
2. **The Supabase project has `enable_manual_linking` on** before a page calls `connectProvider` or
   `disconnectProvider`.

## Options Considered

Read on 2026-12-25 in the source of the Supabase server.

| Option | The sign-in codes can move to another address | A user who signed up with Google can disconnect it |
| ------ | --------------------------------------------- | -------------------------------------------------- |
| **A (chosen): another identity must hold the email** | No | Only if another identity has the same email |
| B: only the last identity stays, as Supabase does | Yes, with no question to the user | If any other account is connected |

- A keeps the email of the user, and the page can explain why the button is missing.
- B lets the user disconnect more accounts. It changes the email as a side effect, and the user
  learns this only when the next code goes to another address.

## Consequences

- The app checks the rule in the browser. A request that goes to Supabase directly can still remove
  the account, but it can change only the account of its own user.
- If `enable_manual_linking` is off, each connection and each disconnection ends in an error.
- An email change gives the user an email identity ([ADR 0077](0077-the-new-address-alone-confirms-an-email-change.md)).
  After it, the user can disconnect each Google and GitHub account.

## Open Questions

- Does the hosted project replace the email as the source says? To answer this before a page uses
  the port, remove the only identity that holds the email of a test user, with a direct call to
  Supabase. The user needs a second identity with another email. If the email stays, the decision
  is open again.

## Sources

- ([Supabase Auth, `internal/api/identity.go`](https://github.com/supabase/auth/blob/513f51435e080d9c41b2844ff1ed007a2b198192/internal/api/identity.go),
  accessed 2026-12-25): `DeleteIdentity` refuses to remove the last identity.
- ([Supabase Auth, `internal/models/user.go`](https://github.com/supabase/auth/blob/513f51435e080d9c41b2844ff1ed007a2b198192/internal/models/user.go),
  accessed 2026-12-25): `UpdateUserEmailFromIdentities` keeps the email if an identity holds it.
  If not, it takes the email of another identity.
- ([Supabase Auth, `internal/api/api.go`](https://github.com/supabase/auth/blob/513f51435e080d9c41b2844ff1ed007a2b198192/internal/api/api.go),
  accessed 2026-12-25): all routes under `/user/identities` need the manual linking setting.
