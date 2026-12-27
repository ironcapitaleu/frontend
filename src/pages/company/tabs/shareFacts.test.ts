import { describe, expect, it } from "vitest";

import type {
	CompanyOrigins,
	FiledShareCountOrigin,
} from "../../../lib/company/companyFile";
import {
	NO_ORIGINS,
	parseCompanyFile,
} from "../../../lib/company/parseCompanyFile";
import type { IsoDate } from "../../../lib/company/types";
import { classesOnlyCompanyFile } from "../../../test/fixtures/company/classes-only-company-file";
import { filedSharesCompanyFile } from "../../../test/fixtures/company/filed-shares-company-file";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { appleShareOrigins } from "../../../test/fixtures/company/share-origins";
import { shareChoices } from "./shareChoices";
import { filedShareFacts, shareFacts } from "./shareFacts";

const BEFORE_THE_SPLIT = "2020-06-27";
const LATEST = "2026-09-26";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const known = appleShareOrigins();

/** Returns the origins of Apple with other values in the one of the total before the split. */
function withTotal(
	value: number,
	laterSplits: number,
	member: string | null = null,
): CompanyOrigins {
	const [first] = known.shares;
	const fact = { ...first.fact, value };
	return { ...known, shares: [{ ...first, member, laterSplits, fact }] };
}

/** A company that files one class and no total, with a 10-for-1 split after its second quarter. */
function classBeforeASplit() {
	const file = parseCompanyFile(
		classesOnlyCompanyFile(
			{ "Class A": [10, 11, 120, 130] },
			[],
			[{ filed: "2025-07-31", ratio: 10 }],
		),
	);
	const originOn = (endsOn: string): FiledShareCountOrigin => ({
		concept: "SharesOutstanding",
		place: "class",
		member: "Class A",
		fact: {
			...known.shares[0].fact,
			endsOn: endsOn as FiledShareCountOrigin["fact"]["endsOn"],
			accessionNumber: `filing of ${endsOn}`,
		},
	});
	const origins: CompanyOrigins = {
		...NO_ORIGINS,
		shareCounts: [originOn("2024-12-31"), originOn("2025-03-31")],
	};
	return { file, origins, choice: shareChoices(file)?.[0] };
}

describe("shareFacts", () => {
	it("should show the filed number when no split follows the filing", () => {
		const expectedResult = [
			"Common stock shares outstanding",
			"At 26 Sept 2026",
			"14,532,259,000",
		];

		const row = shareFacts(apple, known, LATEST)?.facts[0];
		const result = [row?.name, row?.period, row?.value];

		expect(result).toEqual(expectedResult);
	});

	it("should multiply the filed number by the splits when a split follows the filing", () => {
		const expectedResult = [
			"+ Shares as filed: 4,283,939,000",
			"× Stock splits after the filing: 4",
		];

		const facts = shareFacts(apple, known, BEFORE_THE_SPLIT);
		const result = facts?.lines?.map(
			({ name, operator, value }) => `${operator} ${name}: ${value}`,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should take the splits of the origin when the file names another ratio for the date", () => {
		const origins = withTotal(8_567_878_000, 2);

		const expectedResult = ["8,567,878,000", "2"];

		const facts = shareFacts(apple, origins, BEFORE_THE_SPLIT);
		const result = facts?.lines?.map(({ value }) => value);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		{ shares: 7, laterSplits: 0.5, notes: 1 },
		{ shares: 110, laterSplits: 1.1, notes: 0 },
	])(
		"should write $notes notes on rounding when $shares shares take the ratio $laterSplits",
		({ shares, laterSplits, notes }) => {
			const origins = withTotal(shares, laterSplits);

			const expectedResult = notes;

			const facts = shareFacts(apple, origins, BEFORE_THE_SPLIT);
			const result = facts?.notes?.length ?? 0;

			expect(result).toBe(expectedResult);
		},
	);

	it("should keep the decimals of the filed number when the filing holds a part of a share", () => {
		const origins = withTotal(1234.5, 1);

		const expectedResult = "1,234.5";

		const facts = shareFacts(apple, origins, BEFORE_THE_SPLIT);
		const result = facts?.facts[0].value;

		expect(result).toBe(expectedResult);
	});

	it("should give no origin when only the count of a class is known on the date", () => {
		const origins = withTotal(1, 1, "CommonClassA");

		const expectedResult = {
			value: "17,135,756,000",
			facts: [],
			parts: [
				{
					name: "Number of shares",
					operator: "+",
					value: "17,135,756,000",
					origin: null,
				},
			],
		};

		const result = shareFacts(apple, origins, BEFORE_THE_SPLIT);

		expect(result).toEqual(expectedResult);
	});

	it("should return null when the file has no count on the date", () => {
		const expectedResult = null;

		const result = shareFacts(apple, known, "2020-01-01");

		expect(result).toBe(expectedResult);
	});

	it("should show the filed number of the class on the date when the reader picks a class", () => {
		const { file, origins, choice } = classBeforeASplit();

		const expectedResult = {
			value: "110",
			filed: "11",
			filing: "Filing filing of 2025-03-31",
			lines: ["11", "10"],
		};

		const facts = shareFacts(file, origins, "2025-03-31", choice);
		const result = {
			value: facts?.value,
			filed: facts?.facts[0].value,
			filing: facts?.facts[0].filing,
			lines: facts?.lines?.map(({ value }) => value),
		};

		expect(result).toEqual(expectedResult);
	});
});

describe("filedShareFacts", () => {
	/** A made-up company that files its buybacks over a year and over its last quarter. */
	function buybacks() {
		const file = parseCompanyFile(
			filedSharesCompanyFile([["SharesBoughtBack", null, [600]]]),
		);
		const [count] = file.filedShareCounts;
		const [year] = count.values;
		const quarter = { ...year, startsOn: "2020-10-01" as IsoDate, value: 90 };
		const originOf = ({ startsOn, endsOn }: typeof year, element: string) => ({
			concept: count.concept,
			place: count.place,
			member: count.member,
			fact: { ...known.shares[0].fact, element, startsOn, endsOn },
		});
		const shareCounts = [
			originOf(quarter, "SharesOfTheQuarter"),
			originOf(year, "SharesOfTheYear"),
		];
		return { file, count, year, origins: { ...known, shareCounts } };
	}

	it("should take the fact of the same period when two facts end on one day", () => {
		const { file, count, year, origins } = buybacks();

		const expectedResult = ["SharesOfTheYear", "600", undefined];

		const { facts, lines } = filedShareFacts(file, origins, count, year);
		const result = [facts[0].element, facts[0].value, lines];

		expect(result).toEqual(expectedResult);
	});

	it("should give no origin when the fact of the period is not known", () => {
		const { file, count, year } = buybacks();

		const expectedResult = null;

		const { parts } = filedShareFacts(file, NO_ORIGINS, count, year);
		const result = parts[0].origin;

		expect(result).toBe(expectedResult);
	});
});
