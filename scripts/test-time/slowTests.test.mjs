import { describe, expect, it } from "vitest";

import { failingTests, findSlowTests, formatAnnotation } from "./slowTests.mjs";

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

	it("should leave a test off the list when the report gives no duration", () => {
		const report = reportOf(undefined);

		const expectedResult = [];

		const result = findSlowTests(report, "/repo");

		expect(result).toEqual(expectedResult);
	});
});

describe("failingTests", () => {
	it("should keep only the tests of 1000 ms or longer when the list holds slower and faster ones", () => {
		const slow = [
			{ file: "a", name: "slowest", ms: 1500 },
			{ file: "a", name: "at the limit", ms: 1000 },
			{ file: "a", name: "listed only", ms: 999 },
		];

		const expectedResult = ["slowest", "at the limit"];

		const result = failingTests(slow).map((test) => test.name);

		expect(result).toEqual(expectedResult);
	});
});

describe("formatAnnotation", () => {
	it("should give an error annotation when the test takes 1000 ms or longer", () => {
		const test = { file: "src/a.test.ts", name: "slow test", ms: 1000 };

		const expectedResult =
			"::error file=src/a.test.ts,title=Slow unit test (1000 ms)::slow test (1000 ms)";

		const result = formatAnnotation(test);

		expect(result).toBe(expectedResult);
	});

	it("should give a warning annotation when the test takes less than 1000 ms", () => {
		const test = { file: "src/a.test.ts", name: "listed test", ms: 999 };

		const expectedResult =
			"::warning file=src/a.test.ts,title=Slow unit test (999 ms)::listed test (999 ms)";

		const result = formatAnnotation(test);

		expect(result).toBe(expectedResult);
	});

	it("should escape a colon and a comma when the file path holds them", () => {
		const test = { file: "src/a:b,c.test.ts", name: "test", ms: 100 };

		const expectedResult =
			"::warning file=src/a%3Ab%2Cc.test.ts,title=Slow unit test (100 ms)::test (100 ms)";

		const result = formatAnnotation(test);

		expect(result).toBe(expectedResult);
	});

	it("should escape a percent sign and a line break when the test name holds them", () => {
		const test = { file: "src/a.test.ts", name: "50%\nof rows", ms: 100 };

		const expectedResult =
			"::warning file=src/a.test.ts,title=Slow unit test (100 ms)::50%25%0Aof rows (100 ms)";

		const result = formatAnnotation(test);

		expect(result).toBe(expectedResult);
	});
});
