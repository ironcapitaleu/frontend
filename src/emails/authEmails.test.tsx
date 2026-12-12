import { describe, expect, it } from "vitest";

import {
	AUTH_EMAILS,
	PRODUCTION_ASSET_ORIGIN,
	renderAuthEmails,
	SUPABASE_SIGN_IN_CODE,
} from "./authEmails";

/** The sign-in link as it stands in the HTML, where `&` is `&amp;`. */
const RENDERED_SIGN_IN_LINK =
	"{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=email";

describe("renderAuthEmails", () => {
	it("should render the confirm sign-up and magic link files when called", async () => {
		const expectedResult = ["confirm-sign-up.html", "magic-link.html"];

		const result = (await renderAuthEmails()).map(({ fileName }) => fileName);

		expect(result).toEqual(expectedResult);
	});

	it("should point every button at the confirm page of the app when rendered", async () => {
		const expectedResult = AUTH_EMAILS.map(() => true);

		const result = (await renderAuthEmails()).map(({ html }) =>
			html.includes(`href="${RENDERED_SIGN_IN_LINK}"`),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should show the Supabase code variable in every email when rendered", async () => {
		const expectedResult = AUTH_EMAILS.map(() => true);

		const result = (await renderAuthEmails()).map(({ html }) =>
			html.includes(`>${SUPABASE_SIGN_IN_CODE}<`),
		);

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
		const expectedResult = ["Welcome to Arkadic", "Sign in to Arkadic"];

		const result = (await renderAuthEmails()).map(
			({ html }) => /<h1[^>]*>([^<]+)</.exec(html)?.[1] ?? null,
		);

		expect(result).toEqual(expectedResult);
	});
});
