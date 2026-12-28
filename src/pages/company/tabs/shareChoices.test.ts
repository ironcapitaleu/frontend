import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import {
	classesOnlyCompanyFile,
	twoClasses,
} from "../../../test/fixtures/company/classes-only-company-file";
import {
	berkshireShares,
	filedSharesCompanyFile,
} from "../../../test/fixtures/company/filed-shares-company-file";
import { minimalMetrics } from "../../../test/fixtures/company/minimal-company-file";
import { noTotalReason, shareChoices } from "./shareChoices";

/** Returns the names of the choices of the file that `classesOnlyCompanyFile` builds. */
function namesOf(...given: Parameters<typeof classesOnlyCompanyFile>) {
	return (
		shareChoices(parseCompanyFile(classesOnlyCompanyFile(...given)))?.map(
			({ name }) => name,
		) ?? null
	);
}

/** Empties the quarterly block of the file that `classesOnlyCompanyFile` builds. */
function withoutQuarters() {
	const json = classesOnlyCompanyFile(twoClasses);
	json.financials.quarterly = {
		period_ends: [],
		lines: { Revenue: [] },
		derived: { Revenue: [] },
		metrics: minimalMetrics(0),
	};
	return parseCompanyFile(json);
}

describe("noTotalReason", () => {
	it("should name the latest year when the company has no quarters", () => {
		const expectedResult = "The company files no total for the latest year";

		const result = noTotalReason(withoutQuarters());

		expect(result).toBe(expectedResult);
	});
});

describe("shareChoices", () => {
	it("should count each class at the year ends when the company has no quarters", () => {
		const expectedResult = [
			["Class B", ["FY2024"]],
			["Class A", ["FY2024"]],
		];

		const result = shareChoices(withoutQuarters())?.map(({ name, counts }) => [
			name,
			counts.map(({ period }) => period.label),
		]);

		expect(result).toEqual(expectedResult);
	});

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

	it("should offer only the common shares outstanding when the company also files treasury shares per class", () => {
		const json = filedSharesCompanyFile(berkshireShares);
		json.financials.quarterly = json.financials.annual as never;
		json.shares = { period_ends: [], shares_outstanding: [], split_factor: [] };

		const expectedResult = ["Class B", "Equivalent Class A", "Class A"];

		const result = shareChoices(parseCompanyFile(json))?.map(
			({ name }) => name,
		);

		expect(result).toEqual(expectedResult);
	});
});
