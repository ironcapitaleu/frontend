import { describe, expect, it } from "vitest";

import { fileSlug } from "./saveFile";

describe("fileSlug", () => {
	it("should keep only small letters, digits, and single hyphens when the title has other characters", () => {
		const expectedResult = "free-cash-flow-vs-r-d-2026";

		const result = fileSlug("Free Cash Flow vs. R&D (2026)");

		expect(result).toBe(expectedResult);
	});
});
