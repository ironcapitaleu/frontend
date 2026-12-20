import { describe, expect, it } from "vitest";

import { failingTests, findSlowTests } from "./slowTests.mjs";

/** A Vitest JSON report with one file and the given test durations. */
function reportOf(...durations) {
	return {
		testResults: [
			{
				name: "/repo/src/a.test.ts",
				assertionResults: durations.map((duration, index) => ({
					fullName: `test ${index}`,
					duration,
				})),
			},
		],
	};
}

describe("findSlowTests", () => {
	it("should list only the tests of 100 ms or longer when the report holds faster ones", () => {
		const report = reportOf(5, 99.4, 100, 250);

		const expectedResult = ["test 3", "test 2"];

		const result = findSlowTests(report, "/repo").map((test) => test.name);

		expect(result).toEqual(expectedResult);
	});

	it("should give the file path relative to the root when the report holds absolute paths", () => {
		const report = reportOf(120);

		const expectedResult = "src/a.test.ts";

		const result = findSlowTests(report, "/repo").at(0)?.file;

		expect(result).toBe(expectedResult);
	});

	it("should count a test as 0 ms when the report gives no duration", () => {
		const report = reportOf(undefined);

		const expectedResult = [];

		const result = findSlowTests(report, "/repo");

		expect(result).toEqual(expectedResult);
	});
});

describe("failingTests", () => {
	it("should keep only the tests of 500 ms or longer when the list holds slower and faster ones", () => {
		const slow = [
			{ file: "a", name: "slowest", ms: 900 },
			{ file: "a", name: "at the limit", ms: 500 },
			{ file: "a", name: "listed only", ms: 499 },
		];

		const expectedResult = ["slowest", "at the limit"];

		const result = failingTests(slow).map((test) => test.name);

		expect(result).toEqual(expectedResult);
	});
});
