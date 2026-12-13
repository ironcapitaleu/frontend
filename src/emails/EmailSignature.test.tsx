import { describe, expect, it } from "vitest";

import { PRODUCTION_ASSET_ORIGIN } from "./authEmails";
import { renderEmailSignature } from "./EmailSignature";

const SAMPLE = { name: "Jane Doe", role: "Co-founder" } as const;

describe("renderEmailSignature", () => {
	it("should show the name on the first line when rendered", async () => {
		const expectedResult = "Jane Doe";

		const result = /<div[^>]*>([^<]+)<\/div>/.exec(
			await renderEmailSignature(SAMPLE),
		)?.[1];

		expect(result).toBe(expectedResult);
	});

	it("should follow the role with the company name when rendered", async () => {
		const expectedResult = true;

		const result = (await renderEmailSignature(SAMPLE)).includes(
			">Co-founder, Arkadic<",
		);

		expect(result).toBe(expectedResult);
	});

	it("should load the mark from the production site when no origin is given", async () => {
		const expectedResult = true;

		const result = (await renderEmailSignature(SAMPLE)).includes(
			`src="${PRODUCTION_ASSET_ORIGIN}/email/mark.png"`,
		);

		expect(result).toBe(expectedResult);
	});

	it("should escape markup in the name when rendered", async () => {
		const expectedResult = false;

		const result = (
			await renderEmailSignature({ name: "<b>Jane</b>", role: "Analyst" })
		).includes("<b>Jane</b>");

		expect(result).toBe(expectedResult);
	});
});
