import { describe, expect, it } from "vitest";

import {
	AUTH_EMAILS,
	PRODUCTION_ASSET_ORIGIN,
	renderAuthEmails,
} from "./authEmails";

/** The sign-in link as it stands in the HTML, where `&` is `&amp;`. */
const RENDERED_SIGN_IN_LINK =
	"{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=email";

/** Returns the file name of each email whose HTML holds `text`. */
const filesWith = async (text: string): Promise<string[]> =>
	(await renderAuthEmails())
		.filter(({ html }) => html.includes(text))
		.map(({ fileName }) => fileName);

describe("renderAuthEmails", () => {
	it("should render one file for each email when called", async () => {
		const expectedResult = [
			"confirm-sign-up.html",
			"magic-link.html",
			"change-email.html",
			"email-changed.html",
		];

		const result = (await renderAuthEmails()).map(({ fileName }) => fileName);

		expect(result).toEqual(expectedResult);
	});

	it("should link to the confirm page of the app when the email is for a sign-in", async () => {
		const expectedResult = ["confirm-sign-up.html", "magic-link.html"];

		const result = await filesWith(`href="${RENDERED_SIGN_IN_LINK}"`);

		expect(result).toEqual(expectedResult);
	});

	it("should show the Supabase code variable when the email asks for a code", async () => {
		const expectedResult = [
			"confirm-sign-up.html",
			"magic-link.html",
			"change-email.html",
		];

		const result = await filesWith(">{{ .Token }}<");

		expect(result).toEqual(expectedResult);
	});

	it("should show no button when the email holds the code for a new address", async () => {
		const expectedResult = [
			"confirm-sign-up.html",
			"magic-link.html",
			"email-changed.html",
		];

		const result = await filesWith("<a ");

		expect(result).toEqual(expectedResult);
	});

	it("should open an email to Arkadic when the email is the notice of a change", async () => {
		const expectedResult = ["email-changed.html"];

		const result = await filesWith(
			'href="mailto:contact@ironcapital.eu?subject=My%20Arkadic%20email%20was%20changed"',
		);

		expect(result).toEqual(expectedResult);
	});

	it("should show the address for a report when the email is the notice of a change", async () => {
		const expectedResult = ["email-changed.html"];

		const result = await filesWith("write to contact@ironcapital.eu now");

		expect(result).toEqual(expectedResult);
	});

	it("should name the new address when the email is the notice of a change", async () => {
		const expectedResult = ["email-changed.html"];

		const result = await filesWith(">{{ .Email }}<");

		expect(result).toEqual(expectedResult);
	});

	it("should load the logo from the production site when rendered", async () => {
		const expectedResult = AUTH_EMAILS.map(() => true);

		const result = (await renderAuthEmails()).map(({ html }) =>
			html.includes(`src="${PRODUCTION_ASSET_ORIGIN}/email/logo.png"`),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should render the title of each email in its h1 when rendered", async () => {
		const expectedResult = [
			"Welcome to Arkadic",
			"Sign in to Arkadic",
			"Confirm your new email",
			"Your email was changed",
		];

		const result = (await renderAuthEmails()).map(
			({ html }) => /<h1[^>]*>([^<]+)</.exec(html)?.[1] ?? null,
		);

		expect(result).toEqual(expectedResult);
	});
});
