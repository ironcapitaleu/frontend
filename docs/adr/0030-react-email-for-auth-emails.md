# ADR 0030: React Email Builds the Auth Emails

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-12 ([STA-834 comment `2e6ea43f`](https://linear.app/state-machine/issue/STA-834#comment-2e6ea43f), accessed 2026-12-12). Amendment 1 accepted by the project lead on 2026-12-12 ([STA-834 comment `ec34b45c`](https://linear.app/state-machine/issue/STA-834#comment-ec34b45c), accessed 2026-12-12) |
| Date | 2026-12-12 |
| Deciders | The project lead |
| Ticket | ([STA-834](https://linear.app/state-machine/issue/STA-834), accessed 2026-12-12) |

## Context

Supabase Auth sends three emails that the app uses: confirm sign-up, magic link, and reset
password. Each email is an HTML template in the Supabase dashboard, with the template variable
`{{ .ConfirmationURL }}` in its link. The brand decisions of STA-829 fix the look of every system
email, version C: a black band with the champagne logo, a champagne line under the band, a white
body, a Playfair title, Inter text, and one deep champagne button.

Email apps support a small part of HTML and CSS. Most ignore `<style>` rules, CSS custom
properties, `oklch()`, SVG, and flexbox. An email template keeps its styles inline and lays out
with tables. So the templates cannot reuse the components or the tokens of the app.

The choice binds each later system email, such as a new sign-in or a changed email address, and
the export step that fills the Supabase dashboard.

## Decision

1. **The auth emails are React components built with React Email.** They live in `src/emails/`,
   share one frame component, and render to HTML with `@react-email/render`.
2. **A script exports the HTML for the Supabase dashboard.** `npm run emails:export` writes one
   file per email, with the Supabase template variable in each button. A person pastes each file
   into the dashboard.
3. **React Email is a development dependency.** The app never imports `src/emails/`, so the app
   bundle does not hold it.

## Amendment 1: Two Emails With the Code and the App Link

Date: 2026-12-12.

**Reason.** The Context names three emails and `{{ .ConfirmationURL }}`. The app signs in only with
`signInWithOtp` and has no password. Supabase sends the confirm sign-up template to a new address
and the magic link template to a known one. The sign-in page asks for the 6-digit code, and the
confirm page at `/auth/confirm` checks `token_hash` only after a click. `{{ .ConfirmationURL }}`
opens the Supabase verify endpoint, which uses up the token on the first request, so a mail scanner
that opens the link first breaks the sign-in. The code holds at commit `154c46e` of `dev`:
`src/lib/auth/supabaseAuthGateway.ts` and `src/pages/internal/AuthConfirmPage.tsx`.

**Decision.**

1. **The export holds two emails: confirm sign-up and magic link.** The app never sends the reset
   password email, so the export has none.
2. **Each email shows `{{ .Token }}` as the code.** Its button opens
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`.

**Consequences.**

- The Site URL of the Supabase project is the origin of the link. It is `https://arkadic.com` for
  the sent emails.
- A later password flow adds its own email in a new PR.

**Sources.** ([Supabase: Email Templates](https://supabase.com/docs/guides/auth/auth-email-templates),
accessed 2026-12-12): the template variables `{{ .Token }}`, `{{ .TokenHash }}`, and
`{{ .SiteURL }}`.

## Amendment 2: Two Emails for a Change of the Address

Date: 2026-12-25. Decided by the agent of
([STA-1032](https://linear.app/state-machine/issue/STA-1032), accessed 2026-12-25).

**Reason.** Amendment 1 says that the export holds two emails, and that each email has a code and
a button. In the approved design of STA-1032, a user can change the email of the account with a
code from an email to the new address. The old address then gets a notice. Supabase sends both
emails from their own templates.

**Decision.**

1. **The export also holds the change email and the notice.** The files are `change-email.html` and
   `email-changed.html`.
2. **The code and the button of the frame are optional.** The change email shows `{{ .Token }}` and
   no button. The user enters the code in the dialog that is still open, and the page
   `/auth/confirm` verifies only sign-in links.
3. **The notice has a button and no code.** It shows `{{ .Email }}`, the new address. Its button
   opens an email to `contact@ironcapital.eu`. It does not open the contact page, because the form
   on that page sent nothing on 2026-12-25.

**Consequences.**

- The notice tells the old address which address the account now uses.
- Supabase sends the notice only if the project turns on "Email address changed".
- The project must turn off `double_confirm_changes`, as
  [ADR 0077](0077-the-new-address-alone-confirms-an-email-change.md) decides. If it is on, Supabase
  also sends the change email to the old address, and the change needs both codes.

**Sources.** ([Supabase: Email Templates](https://supabase.com/docs/guides/auth/auth-email-templates),
accessed 2026-12-25): the two templates, the example text of the notice, which puts the new address
in `{{ .Email }}`, and the setting that turns the notice on. `stubSendMessage` in
[`src/pages/public/ContactPage.tsx` at `9e8958d`](https://github.com/ironcapitaleu/frontend/blob/9e8958d8a194e884176aab4af8ad0e47fcc04ca9/src/pages/public/ContactPage.tsx),
accessed 2026-12-25: the contact form waits and sends nothing.
([Supabase Auth, `templatemailer.go`](https://github.com/supabase/auth/blob/513f51435e080d9c41b2844ff1ed007a2b198192/internal/mailer/templatemailer/templatemailer.go),
accessed 2026-12-25): `EmailChangeMail` also sends the change email to the current address if
`double_confirm_changes` is on.

## Options Considered

Measured on 2026-12-12 with `npm view` and `npm install` on branch `feat/auth-emails`.

| Option | Language | Stories in Storybook | Packages added to the lock file | License |
| ------ | -------- | -------------------- | ------------------------------- | ------- |
| **A (chosen): React Email** (`@react-email/components` 1.0.12, `@react-email/render` 2.3.2) | TSX, typed props | Yes, render to HTML in a loader | 50 | MIT |
| B: hand-written HTML tables | HTML | Only as raw HTML strings | 0 | None needed |
| C: MJML 5.4.1 | MJML markup | Needs a compile step in Storybook | Not measured | MIT |

- A keeps the emails in the language of the rest of the code. The texts and the colors are typed
  props, and one frame serves every email. The unit tests run in the same Vitest project.
- B adds no package, but each email repeats the table markup and the inline styles. A change to
  the frame touches every file.
- C needs its own markup language and a compile step, and the stories cannot import the templates
  as components.

## Consequences

- Each system email is a small component that passes its texts to the frame.
- The exported HTML is the record of what Supabase sends. A change to an email is a PR, then a new
  export, then a paste into the dashboard. No CI step checks that the dashboard holds the latest
  export.
- The email colors are hex values, not tokens, because email apps ignore CSS custom properties.
- `npm run security:check` reported no new advisory after the install on 2026-12-12. The two
  moderate advisories it reports were present before.
- The logo and the small mark are PNG files in `public/email/`, because email apps do not show SVG.
  A sent email loads them from `https://arkadic.com`.

## Open Questions

- The texts say each link works for one hour. One setting of the Supabase project, the email OTP
  expiry, sets the time of all three links, and its default in the CLI config is 3600 seconds. If
  the hosted project sets another time, the texts change with it.
- The Supabase CLI reads templates from local HTML files through `auth.email.template.<type>`
  in `supabase/config.toml`, and the Management API sets the templates of a hosted project. If the
  project adopts either, the export writes there, and the paste step ends.

## Sources

- `npm view @react-email/components version` and `npm view @react-email/render version`, run on
  2026-12-12: 1.0.12 and 2.3.2.
- `npm view mjml version license`, run on 2026-12-12: 5.4.1, MIT.
- `git diff package-lock.json | grep -cE '^\+\s+"node_modules/'` on branch `feat/auth-emails`, run
  on 2026-12-12: 50.
- `npm run security:check` on branch `feat/auth-emails`, run on 2026-12-12: 2 moderate, the same
  as on `dev`.
- ([Supabase: Email Templates](https://supabase.com/docs/guides/auth/auth-email-templates),
  accessed 2026-12-12): the template variables, including `{{ .ConfirmationURL }}`, and the
  dashboard and Management API as the places to set the templates of a hosted project.
- ([Supabase: CLI configuration](https://supabase.com/docs/guides/local-development/cli/config),
  accessed 2026-12-12): `auth.email.otp_expiry` defaults to 3600 seconds, and
  `auth.email.template.<type>.content_path` points to a local HTML file.
