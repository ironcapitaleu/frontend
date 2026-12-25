// Writes the auth emails as HTML files for the Supabase dashboard.
//
// Run `npm run emails:export`. Each file holds the Supabase template variables of
// its email, such as `{{ .Token }}` for the code, and loads its pictures from the
// production site. Paste only after the release to `main`
// serves https://arkadic.com/email/logo.png. In the Supabase
// dashboard, paste `email-changed.html` into the security notification "Email
// address changed", and turn that notification on. Paste every other file into
// Authentication, Emails, Templates. Use the subject that this script prints.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { renderAuthEmails } from "../src/emails/authEmails";

const OUTPUT_DIR = process.argv[2] ?? "emails-dist";

mkdirSync(OUTPUT_DIR, { recursive: true });
for (const { fileName, subject, html } of await renderAuthEmails()) {
	const path = join(OUTPUT_DIR, fileName);
	writeFileSync(path, html);
	console.log(`${path}  Subject: ${subject}`);
}
