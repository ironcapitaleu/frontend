import { describe, expect, it } from "vitest";

import {
	AUTH_EMAILS,
	PRODUCTION_ASSET_ORIGIN,
	renderAuthEmails,
	SUPABASE_CONFIRMATION_URL,
} from "./authEmails";

describe("renderAuthEmails", () => {
	it("should render one file per auth email when called", async () => {
		const expectedResult = AUTH_EMAILS.map(({ fileName }) => fileName);

		const result = (await renderAuthEmails()).map(({ fileName }) => fileName);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the Supabase link variable unescaped in every button when rendered", async () => {
		const expectedResult = AUTH_EMAILS.map(() => true);

		const result = (await renderAuthEmails()).map(({ html }) =>
			html.includes(`href="${SUPABASE_CONFIRMATION_URL}"`),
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

	it("should name each subject in the rendered title of its email when rendered", async () => {
		const expectedResult = [
			"Confirm your email",
			"Sign in to Arkadic",
			"Reset your password",
		];

		const result = (await renderAuthEmails()).map(
			({ html }) => /font-size:26px[^>]*>([^<]+)</.exec(html)?.[1] ?? null,
		);

		expect(result).toEqual(expectedResult);
	});
});
