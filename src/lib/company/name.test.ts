import { describe, expect, it } from "vitest";

import { readableName, untaggedName } from "./name";

describe("readableName", () => {
	it("should keep the capitals when the name is filed in capitals", () => {
		const expectedResult = "JPMORGAN CHASE & CO";

		const result = readableName("JPMORGAN CHASE & CO");

		expect(result).toBe(expectedResult);
	});

	it("should turn the name to capitals when it is filed in mixed case", () => {
		const expectedResult = "APPLOVIN CORP";

		const result = readableName("AppLovin Corp");

		expect(result).toBe(expectedResult);
	});

	it("should drop the state tag when the name ends with one", () => {
		const expectedResult = "DANAHER CORP";

		const result = readableName("DANAHER CORP /DE/");

		expect(result).toBe(expectedResult);
	});

	it("should drop the state tag when it has no closing slash", () => {
		const expectedResult = "PRUDENTIAL FINANCIAL INC";

		const result = readableName("PRUDENTIAL FINANCIAL INC /NJ");

		expect(result).toBe(expectedResult);
	});

	it("should drop the state tag when it uses backslashes", () => {
		const expectedResult = "MERCK & CO INC";

		const result = readableName("MERCK & CO INC \\DE\\");

		expect(result).toBe(expectedResult);
	});

	it("should drop the state tag when it is in lower case", () => {
		const expectedResult = "EXAMPLE HOLDINGS INC";

		const result = readableName("Example Holdings Inc /de/");

		expect(result).toBe(expectedResult);
	});

	it("should keep a slash when it sits inside the name", () => {
		const expectedResult = "AT&T INC/NEW YORK";

		const result = readableName("AT&T INC/NEW YORK");

		expect(result).toBe(expectedResult);
	});
});

describe("untaggedName", () => {
	it.each([
		["filed in mixed case", "Apple Inc.", "Apple Inc."],
		["filed in capitals", "3M CO", "3M CO"],
		["filed with a state tag", "DANAHER CORP /DE/", "DANAHER CORP"],
		[
			"filed with a state tag in lower case",
			"Example Holdings Inc /de/",
			"Example Holdings Inc",
		],
		["filed with a slash inside", "Quad/Graphics, Inc.", "Quad/Graphics, Inc."],
	])(
		"should keep the filed case and drop a state tag when the name is %s",
		(_, filedName, expectedResult) => {
			const result = untaggedName(filedName);

			expect(result).toBe(expectedResult);
		},
	);
});
