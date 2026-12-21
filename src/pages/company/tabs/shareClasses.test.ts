import { describe, expect, it } from "vitest";

import type { ShareClass } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import {
	exampleShareClasses,
	shareClassesCompanyFile,
} from "../../../test/fixtures/company/share-classes-company-file";
import { foldClasses, shareClassesCard } from "./shareClasses";

/** A class named `name` with the counts `counts`. */
function shareClass(name: string, counts: (number | null)[]): ShareClass {
	return { member: name, name, sharesOutstanding: counts };
}

describe("shareClassesCard", () => {
	it("should return null when the file holds no share class", () => {
		const file = parseCompanyFile(minimalCompanyFile());

		const expectedResult = null;

		const result = shareClassesCard(file, "quarterly");

		expect(result).toBe(expectedResult);
	});

	it("should return null when the file holds one share class", () => {
		const file = parseCompanyFile(
			shareClassesCompanyFile(exampleShareClasses().slice(0, 1)),
		);

		const expectedResult = null;

		const result = shareClassesCard(file, "quarterly");

		expect(result).toBe(expectedResult);
	});

	it("should return null when no class has a count on any date", () => {
		const nulls = [null, null, null, null, null, null];
		const file = parseCompanyFile(
			shareClassesCompanyFile(
				exampleShareClasses().map((entry) => ({
					...entry,
					shares_outstanding: nulls,
				})),
			),
		);

		const expectedResult = null;

		const result = shareClassesCard(file, "quarterly");

		expect(result).toBe(expectedResult);
	});

	it("should name the card and stack the classes when the file holds three classes", () => {
		const file = parseCompanyFile(shareClassesCompanyFile());

		const expectedResult = {
			number: "5.6",
			title: "Share Classes",
			caption: "Q4 FY2025 to Q4 FY2026 · quarter ends · adjusted for splits",
			label: "Shares outstanding by class, Q4 FY2025 to Q4 FY2026",
			layout: "stacked",
			names: ["Class A", "Class B", "Common Class C"],
		};

		const card = shareClassesCard(file, "quarterly");
		const result = card && {
			number: card.number,
			title: card.title,
			caption: card.caption,
			label: card.label,
			layout: card.layout,
			names: card.data.series.map(({ name }) => name),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should start at the first date with a count when no class has a count on the earlier dates", () => {
		const file = parseCompanyFile(shareClassesCompanyFile());

		const expectedResult = [
			"2025-01-26",
			"2025-04-27",
			"2025-07-27",
			"2025-10-26",
			"2026-01-25",
		];

		const result = shareClassesCard(file, "quarterly")?.data.periods.map(
			({ end }) => end,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should end at the last date with a count when no class has a count on the later dates", () => {
		const file = parseCompanyFile(
			shareClassesCompanyFile([
				{
					member: "CommonClassA",
					name: "Class A",
					shares_outstanding: [null, 600, 605, 610, null, null],
				},
				{
					member: "CommonClassB",
					name: "Class B",
					shares_outstanding: [null, 300, 298, 296, null, null],
				},
			]),
		);

		const expectedResult = ["2025-01-26", "2025-04-27", "2025-07-27"];

		const result = shareClassesCard(file, "quarterly")?.data.periods.map(
			({ end }) => end,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep a gap when a class has no count on a date", () => {
		const file = parseCompanyFile(shareClassesCompanyFile());

		const expectedResult = [300, 298, 296, null, 290];

		const result = shareClassesCard(
			file,
			"quarterly",
		)?.data.series[1].points.map(({ value }) => value);

		expect(result).toEqual(expectedResult);
	});

	it("should add all the shares outstanding of the same dates when the Data table lists the classes", () => {
		const file = parseCompanyFile(shareClassesCompanyFile());

		const expectedResult = [
			{
				name: "All shares outstanding",
				values: [1000, 1003, 1007, 1012, 1013],
			},
		];

		const result = shareClassesCard(file, "quarterly")?.tableSeries?.map(
			({ name, points }) => ({
				name,
				values: points.map(({ value }) => value),
			}),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should write a count in full when the tooltip shows it", () => {
		const file = parseCompanyFile(shareClassesCompanyFile());

		const expectedResult = "1,234,567";

		const result = shareClassesCard(file, "quarterly")?.data.series[0].format(
			1234567,
		);

		expect(result).toBe(expectedResult);
	});

	it("should draw only the fiscal year ends under the names of the fiscal years when the view is annual", () => {
		const file = parseCompanyFile(shareClassesCompanyFile());

		const expectedResult = [
			{ label: "FY2025", end: "2025-01-26" },
			{ label: "FY2026", end: "2026-01-25" },
		];

		const result = shareClassesCard(file, "annual")?.data.periods;

		expect(result).toEqual(expectedResult);
	});

	it("should name the fiscal year ends in the caption when the view is annual", () => {
		const file = parseCompanyFile(shareClassesCompanyFile());

		const expectedResult =
			"FY2025 to FY2026 · fiscal year ends · adjusted for splits";

		const result = shareClassesCard(file, "annual")?.caption;

		expect(result).toBe(expectedResult);
	});

	it("should add all the shares outstanding of the fiscal year ends when the view is annual", () => {
		const file = parseCompanyFile(shareClassesCompanyFile());

		const expectedResult = [1000, 1013];

		const result = shareClassesCard(
			file,
			"annual",
		)?.tableSeries?.[0].points.map(({ value }) => value);

		expect(result).toEqual(expectedResult);
	});

	it("should return null when the view is annual and no class has a count on a fiscal year end", () => {
		const file = parseCompanyFile(
			shareClassesCompanyFile(
				exampleShareClasses().map((entry) => ({
					...entry,
					shares_outstanding: [null, null, 605, 610, 615, null],
				})),
			),
		);

		const expectedResult = null;

		const result = shareClassesCard(file, "annual");

		expect(result).toBe(expectedResult);
	});
});

describe("shareClassesCard on the gold company files", () => {
	it("should name the classes of Meta when it reads the gold file of Meta", () => {
		const file = parseCompanyFile(goldCompanyFiles.META);

		const expectedResult = ["Common Class A", "Common Class B"];

		const result = shareClassesCard(file, "quarterly")?.data.series.map(
			({ name }) => name,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should name the classes of Alphabet when it reads the gold file of Alphabet", () => {
		const file = parseCompanyFile(goldCompanyFiles.GOOGL);

		// Alphabet files class C under two members in the gold data.
		const expectedResult = [
			"Capital Class C",
			"Class A Common Stock",
			"Class B Common Stock",
			"Class C Common Stock",
		];

		const result = shareClassesCard(file, "quarterly")?.data.series.map(
			({ name }) => name,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should return null when it reads the gold file of Apple", () => {
		const file = parseCompanyFile(goldCompanyFiles.AAPL);

		const expectedResult = null;

		const result = shareClassesCard(file, "quarterly");

		expect(result).toBe(expectedResult);
	});
});

describe("foldClasses", () => {
	it("should keep every class when there are five", () => {
		const classes = ["A", "B", "C", "D", "E"].map((name) =>
			shareClass(name, [1]),
		);

		const expectedResult = classes;

		const result = foldClasses(classes);

		expect(result).toEqual(expectedResult);
	});

	it("should fold the fifth and later classes into Other classes when there are six", () => {
		const classes = [
			shareClass("A", [1, 1]),
			shareClass("B", [2, 2]),
			shareClass("C", [3, 3]),
			shareClass("D", [4, 4]),
			shareClass("E", [5, 7]),
			shareClass("F", [6, 8]),
		];

		const expectedResult = [
			{ name: "A", counts: [1, 1] },
			{ name: "B", counts: [2, 2] },
			{ name: "C", counts: [3, 3] },
			{ name: "D", counts: [4, 4] },
			{ name: "Other classes", counts: [11, 15] },
		];

		const result = foldClasses(classes).map(({ name, sharesOutstanding }) => ({
			name,
			counts: sharesOutstanding,
		}));

		expect(result).toEqual(expectedResult);
	});

	it("should give Other classes no count on a date when a folded class has no count there", () => {
		const classes = [
			shareClass("A", [1, 1]),
			shareClass("B", [2, 2]),
			shareClass("C", [3, 3]),
			shareClass("D", [4, 4]),
			shareClass("E", [5, null]),
			shareClass("F", [6, 8]),
		];

		const expectedResult = [11, null];

		const result = foldClasses(classes)[4].sharesOutstanding;

		expect(result).toEqual(expectedResult);
	});
});
