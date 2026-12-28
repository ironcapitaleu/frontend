# ADR 0077: The New Address Alone Confirms an Email Change

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The agent of STA-1032, from the design that the project lead approved on 2026-12-24 |
| Ticket | ([STA-1032](https://linear.app/state-machine/issue/STA-1032), accessed 2026-12-25) |

## Context

A signed-in user can change the email of the account. The app has no password. A user signs in with
a code or link from a mail to this email, or with Google or GitHub. The approved design has two
steps. The user types the new address, and then types the 6-digit code from the mail sent there.

Supabase Auth has a setting for this change, `double_confirm_changes`. If it is on, both the old and
the new address must confirm. It is on by default. The choice binds the `AuthGateway` port, the
dialog that changes the email, and the settings of the Supabase project.

## Assumptions

- Some users change the email because they can no longer read the old address. A sign that
  this is false: in the first year after the release, no notice to an old address bounces.
- Supabase can send a notice to the old address after the change. The notice is off until someone
  turns it on. This is false if a test change on the hosted project sends no notice.

## Decision

1. **Only the new address confirms.** The user enters one code. The Supabase project has
   `double_confirm_changes` off.
2. **The old address gets a notice after the change.** The Supabase project has the notification
   "Email address changed" on.
3. **A half-confirmed change is a failure.** If the setting is on, Supabase accepts the code of the
   new address, returns no user, and keeps the old email. The adapter then reports a
   `FailedAuthRequest`, so the app never tells the user that the email changed.

## Options Considered

Read on 2026-12-25 in the Supabase documentation and in the source of its server.

| Option | Codes the user types | Works without the old address | A stranger at an open session can take the account |
| ------ | -------------------- | ----------------------------- | -------------------------------------------------- |
| **A (chosen): the new address confirms** | 1 | Yes | Yes, and the old address gets a notice |
| B: both addresses confirm | 2 | No | No, unless the stranger also reads the old mail |

- A helps the user who lost the old address, and it is the flow of the approved design.
- B is safer. It locks out the user who lost the old address, and it needs a second code field that
  the design does not have.

## Consequences

- A person who uses an open session of someone else can move the account to another address. The
  notice tells the owner of the account, but it does not undo the change.
- The email change must not go live before three things are in place: both settings, and a mail
  template for the change that shows the 6-digit code. If `double_confirm_changes` is on, each
  change ends in an error. If the template shows no code, the user has nothing to type.
- A Google or GitHub account that is linked before the change still signs in after it, even if
  its address is the old one. The change moves only the sign-in mail.

## Open Questions

- An account that holds paid data or API keys can need more protection. A plan with a payment, or
  the first report of a stolen account, reopens this decision.

## Sources

- ([Supabase: CLI Configuration](https://supabase.com/docs/guides/local-development/cli/config),
  accessed 2026-12-25): the setting `auth.email.double_confirm_changes`, its default `true`, and
  its effect.
- ([Supabase: Email Templates](https://supabase.com/docs/guides/auth/auth-email-templates),
  accessed 2026-12-25): the notification "Email address changed", which a project must turn on.
- ([Supabase Auth, `internal/api/verify.go`](https://github.com/supabase/auth/blob/513f51435e080d9c41b2844ff1ed007a2b198192/internal/api/verify.go),
  accessed 2026-12-25): `emailChangeVerify` returns no user after the first of two confirmations.
  After a full change, it updates the email identity of the user, or creates one if the user has
  none, such as a user who signed up with Google. It changes no other identity. Then it sends the
  notice to the old address.
- `node_modules/@supabase/auth-js/dist/module/lib/fetch.js`, version 2.120.1: the comment in
  `_sessionResponse` says that the first confirmation of a secure email change returns no user and
  no session.
