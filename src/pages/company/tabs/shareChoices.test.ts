import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import {
	classesOnlyCompanyFile,
	twoClasses,
} from "../../../test/fixtures/company/classes-only-company-file";
import { overviewCards } from "./overviewCards";
import { shareChoices } from "./shareChoices";
import { shareholderReturnsCards } from "./shareholderReturnsCards";

/** Returns the names of the choices of the file that `classesOnlyCompanyFile` builds. */
function namesOf(...given: Parameters<typeof classesOnlyCompanyFile>) {
	return (
		shareChoices(parseCompanyFile(classesOnlyCompanyFile(...given)))?.map(
			({ name }) => name,
		) ?? null
	);
}

describe("shareChoices", () => {
	it("should put the class with the largest latest count first when the company files no total", () => {
		const expectedResult = ["Class B", "Class A"];

		const result = namesOf(twoClasses);

		expect(result).toEqual(expectedResult);
	});

	it("should put the older total last when it ends before the classes", () => {
		const totals = [1860, 1870];

		const expectedResult = ["Class B", "Class A", "All common shares"];

		const result = namesOf(twoClasses, totals);

		expect(result).toEqual(expectedResult);
	});

	it("should offer no choice when the total is as late as the classes", () => {
		const totals = [1860, 1870, 1880, 1900];

		const expectedResult = null;

		const result = namesOf(twoClasses, totals);

		expect(result).toBe(expectedResult);
	});

	it("should offer no choice when the company files no class", () => {
		const expectedResult = null;

		const result = namesOf({});

		expect(result).toBe(expectedResult);
	});

	it("should put a class without a latest count after the others when its last count is larger", () => {
		const classes = { "Class C": [9000, 9000, null, null], ...twoClasses };

		const expectedResult = ["Class B", "Class A", "Class C"];

		const result = namesOf(classes);

		expect(result).toEqual(expectedResult);
	});

	it("should leave out a class when each of its counts is zero", () => {
		const classes = { ...twoClasses, "Class C": [0, 0, 0, 0] };

		const expectedResult = ["Class B", "Class A"];

		const result = namesOf(classes);

		expect(result).toEqual(expectedResult);
	});

	it("should restate the counts filed before a split when the company splits its stock", () => {
		const file = parseCompanyFile(
			classesOnlyCompanyFile(
				{ "Class A": [10, 11, 120, 130] },
				[],
				[{ filed: "2025-07-31", ratio: 10 }],
			),
		);

		const expectedResult = [100, 110, 120, 130];

		const result = shareChoices(file)?.[0].counts.map(
			({ sharesOutstanding }) => sharesOutstanding,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should name the class in the series of card 4.1 when a class is chosen", () => {
		const file = parseCompanyFile(classesOnlyCompanyFile());
		const choice = shareChoices(file)?.[0];

		const expectedResult = "Class B";

		const result = shareholderReturnsCards(file, choice).shareCount.levels
			.series[0].name;

		expect(result).toBe(expectedResult);
	});

	it("should say on card 1.6 that the company files classes only when it files no total", () => {
		const file = parseCompanyFile(classesOnlyCompanyFile());

		const expectedResult = "Files shares per class only.";

		const result = overviewCards(file, "annual").find(
			({ number }) => number === "1.6",
		)?.note;

		expect(result).toBe(expectedResult);
	});
});
