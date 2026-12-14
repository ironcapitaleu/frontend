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
		const expectedResult = ">Co-founder, Arkadic<";

		const result = await renderEmailSignature(SAMPLE);

		expect(result).toContain(expectedResult);
	});

	it("should load the mark from the production site when no origin is given", async () => {
		const expectedResult = `src="${PRODUCTION_ASSET_ORIGIN}/email/mark-stone.png"`;

		const result = await renderEmailSignature(SAMPLE);

		expect(result).toContain(expectedResult);
	});

	it("should escape markup in the name when rendered", async () => {
		const expectedResult = "&lt;b&gt;Jane&lt;/b&gt;";

		const result = await renderEmailSignature({
			name: "<b>Jane</b>",
			role: "Analyst",
		});

		expect(result).toContain(expectedResult);
	});

	it("should declare UTF-8 when rendered", async () => {
		const expectedResult = true;

		const result = /<meta[^>]+charset=utf-8/i.test(
			await renderEmailSignature(SAMPLE),
		);

		expect(result).toBe(expectedResult);
	});
});
