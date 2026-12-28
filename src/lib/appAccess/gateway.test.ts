import { describe, expect, it } from "vitest";

import { parseRequestId } from "./gateway";

describe("parseRequestId", () => {
	it("should return the ID when it has only letters, digits, hyphens, and underscores", () => {
		const expectedResult = "3f2A-b9_c";

		const result = parseRequestId("3f2A-b9_c");

		expect(result).toBe(expectedResult);
	});

	it.each([null, "", "../../logout", "a b", "a?b=c", "a".repeat(129)])(
		"should return null when the ID is %j",
		(value) => {
			const expectedResult = null;

			const result = parseRequestId(value);

			expect(result).toBe(expectedResult);
		},
	);
});
