# ADR 0085: An App Gets Access Only at a Web Address

| Field | Value |
| ----- | ----- |
| Date | 2026-12-27 |
| Decided by | The agent of STA-1166 |
| Ticket | ([STA-1166](https://linear.app/state-machine/issue/STA-1166), accessed 2026-12-27) |

## Context

An AI client, such as Claude, can sign in to Arkadic through the OAuth server of Supabase Auth. The
user allows or refuses the access on the page `/oauth/consent`. The browser then opens the redirect
address of the app, and this address receives the code that gives the access.

Any app can register itself under any name. The page needs a fact that the user can check, and a rule
for the addresses that the browser opens. The choice binds each later page that opens the address of
an app, and it decides which AI clients can sign in.

## Assumptions

- Claude and ChatGPT on the web use an `https:` address. Claude Code uses `http:` on the computer of
  the user. If a client that customers need uses another form, the decision is open again.
- Supabase Auth refuses `http:` outside the computer of the user, and accepts custom schemes. Its
  source said so on 2026-12-27.

## Decision

1. **The page shows the host of the redirect address more prominently than the name of the app.** It
   shows both as text. It loads no logo and links to no address of the app.
2. **The site opens only `https:`, and `http:` on `localhost`, `127.0.0.0/8`, or `[::1]`.** For any
   other address, the page offers no "Allow". `AppAddress` holds the rule.

## Options Considered

Read on 2026-12-27.

| Option | The user can check who gets the access | Runs code or opens a file | Desktop apps with their own scheme, such as `cursor:` |
| ------ | -------------------------------------- | ------------------------- | ----------------------------------------------------- |
| **A (chosen): `https:`, and `http:` on the own computer** | Yes, by the host | No | Cannot sign in |
| B: every scheme except a list of dangerous ones | No, for a custom scheme | Only if the list misses a scheme | Can sign in |
| C: A, and a list of known custom schemes | No, any program can claim the scheme | No | Can sign in if listed |

- A gives the user one fact that a foreign app cannot invent. For an address on the
  computer of the user, the page says to allow access only after a sign-in that the user started there.
- B depends on a complete list of dangerous schemes for every operating system.
- C is a small step from A, if a customer needs such an app.

## Consequences

- A desktop app with its own scheme can use an API key instead.
- The page shows a host in another script in its ASCII form, such as `xn--clude-5ve.ai`.

## Open Questions

- Does a client that customers use need a custom scheme? The first such request reopens Decision 2.

## Sources

- ([Supabase Auth, `internal/api/oauthserver/service.go` at commit `59ac1a4`](https://github.com/supabase/auth/blob/59ac1a40e42d1c3bad4320bd369c53ec3a960789/internal/api/oauthserver/service.go),
  accessed 2026-12-27): `validateRedirectURI` allows custom schemes, and `http:` only on the computer
  of the user.
- ([Supabase, OAuth 2.1 flows](https://supabase.com/docs/guides/auth/oauth-server/oauth-flows),
  accessed 2026-12-27): the redirect address must match a registered address exactly.
