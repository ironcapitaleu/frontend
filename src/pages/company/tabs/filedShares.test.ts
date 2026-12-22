import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import {
	berkshireShares,
	filedSharesCompanyFile,
	jpmorganShares,
} from "../../../test/fixtures/company/filed-shares-company-file";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import { filedSharesCard } from "./filedShares";

/** The index of FY2025, the latest fiscal year of the made-up files. */
const LATEST = 5;

type Counted = Parameters<typeof filedSharesCompanyFile>[0];
type Splits = Parameters<typeof filedSharesCompanyFile>[1];

/** Returns card 5.6 of a file with `counted` at the fiscal year at `year`. */
function cardOf(counted: Counted, year = LATEST, splits: Splits = []) {
	return filedSharesCard(
		parseCompanyFile(filedSharesCompanyFile(counted, splits)),
		year,
	);
}

/** Returns the name and the note of each row that shows in the first group. */
function firstRows(counted: Counted, year = LATEST, splits: Splits = []) {
	return cardOf(counted, year, splits)?.groups[0].rows.map(({ name, note }) => [
		name,
		note,
	]);
}

describe("filedSharesCard", () => {
	it("should list each class with its change on the year before when Berkshire files no total", () => {
		const counted: Counted = berkshireShares;

		const expectedResult = [
			["Class B", "+3.6% on FY2024"],
			["Equivalent Class A", "no change"],
			["Class A", "−5.8% on FY2024"],
		];

		const result = firstRows(counted);

		expect(result).toEqual(expectedResult);
	});

	it("should show common, preferred, treasury and bought back shares apart when JPMorgan files them all", () => {
		const counted: Counted = jpmorganShares;

		const expectedResult = [
			["Common shares", "outstanding"],
			["Preferred shares", "issued"],
			["Held by the company", "treasury shares"],
			["Bought back in the year", ""],
		];

		const result = cardOf(counted)?.groups.map(({ title, detail }) => [
			title,
			detail,
		]);

		expect(result).toEqual(expectedResult);
	});

	it("should show five rows and fold the rest when a group has more rows", () => {
		const counted: Counted = jpmorganShares;

		const expectedResult = [5, 19];

		const result = [
			cardOf(counted)?.groups[1].rows.length,
			cardOf(counted)?.groups[1].rest.length,
		];

		expect(result).toEqual(expectedResult);
	});

	it("should show the component with the most years when others repeat its values", () => {
		const counted: Counted = jpmorganShares;

		const expectedResult = ["Common Stock, from the equity statement"];

		const result = cardOf(counted)?.groups[3].rows.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should leave a component out when the company files the same concept", () => {
		const counted: Counted = [
			["SharesOutstanding", null, [9, 9, 9, 9, 9, 9]],
			["SharesOutstanding", "component:Common Stock", [9, 9, 9, 9, 9, 9]],
		];

		const expectedResult = [["All common shares", "no change"]];

		const result = firstRows(counted);

		expect(result).toEqual(expectedResult);
	});

	it("should show equal components once when two components hold the same values", () => {
		const counted: Counted = [
			["SharesOutstanding", "component:Common Stock", [9, 9, 9, 9, 9, 9]],
			["SharesOutstanding", "component:Class A", [9, 9, 9, 9, 9, 9]],
		];

		const expectedResult = [
			["Common Stock, from the equity statement", "no change"],
		];

		const result = firstRows(counted);

		expect(result).toEqual(expectedResult);
	});

	it("should name the last year with a count when the chosen year has none", () => {
		const counted: Counted = [
			["SharesOutstanding", "Class A", [null, 5, 6, null, null, null]],
		];

		const expectedResult = [["Class A", "last filed for FY2022"]];

		const result = firstRows(counted);

		expect(result).toEqual(expectedResult);
	});

	it("should read none left when a class falls to zero", () => {
		const counted: Counted = [
			["SharesOutstanding", "Class A", [null, 5, 6, 7, 8, 0]],
		];

		const expectedResult = [["Class A", "none left"]];

		const result = firstRows(counted);

		expect(result).toEqual(expectedResult);
	});

	it("should read none when the first shares come after the chosen year", () => {
		const counted: Counted = [
			["PreferredSharesIssued", "Series A", [5, 5, 5, 5, 5, 5]],
			["PreferredSharesIssued", "Series B", [null, 0, 9, 9, 9, 9]],
		];

		const expectedResult = [
			["Series A", "no change"],
			["Series B", "none"],
		];

		const result = firstRows(counted, 1);

		expect(result).toEqual(expectedResult);
	});

	it("should put the count of the company first when a class is larger", () => {
		const counted: Counted = [
			["SharesOutstanding", "Class A and Class B", [9, 9, 9, 9, 9, 9]],
			["SharesOutstanding", null, [6, 6, 6, 6, 6, 6]],
		];

		const expectedResult = [
			["All common shares", "no change"],
			["Class A and Class B", "no change"],
		];

		const result = firstRows(counted);

		expect(result).toEqual(expectedResult);
	});

	it("should show the sixth row when it is the only one left", () => {
		const counted: Counted = ["A", "B", "C", "D", "E", "F"].map((series) => [
			"PreferredSharesIssued",
			`Series ${series}`,
			[1, 1, 1, 1, 1, 1],
		]);

		const expectedResult = 6;

		const result = cardOf(counted)?.groups[0].rows.length;

		expect(result).toBe(expectedResult);
	});

	it("should read not filed when the first count comes after the chosen year", () => {
		const counted: Counted = [
			["SharesOutstanding", "Class A", [1, 2, 3, 4, 5, 6]],
			["SharesOutstanding", "Class B", [null, null, null, null, 5, 6]],
		];

		const expectedResult = [
			["Class A", "+50.0% on FY2021"],
			["Class B", "not filed"],
		];

		const result = firstRows(counted, 2);

		expect(result).toEqual(expectedResult);
	});

	it("should give no percent when a split lies between the two filings", () => {
		const counted: Counted = [["SharesOutstanding", null, [1, 1, 1, 1, 1, 10]]];

		const expectedResult = [["All common shares", "split since FY2024"]];

		const result = firstRows(counted, LATEST, [
			{ filed: "2025-08-01", ratio: 10 },
		]);

		expect(result).toEqual(expectedResult);
	});

	it("should name the split when it lies between the counts", () => {
		const counted: Counted = [["SharesOutstanding", null, [1, 1, 1, 1, 1, 10]]];

		const expectedResult =
			"Counts filed before 1 Aug 2025 are on the basis before the 10-for-1 split.";

		const result = cardOf(counted, LATEST, [
			{ filed: "2025-08-01", ratio: 10 },
		])?.note;

		expect(result).toBe(expectedResult);
	});

	it("should give no percent when the filing of the chosen year is the first to show the split", () => {
		const counted: Counted = [["SharesOutstanding", null, [1, 1, 1, 1, 1, 10]]];

		const expectedResult = [["All common shares", "split since FY2024"]];

		const result = firstRows(counted, LATEST, [
			{ filed: "2026-02-20", ratio: 10 },
		]);

		expect(result).toEqual(expectedResult);
	});

	it("should give a percent when the filing of the year before already shows the split", () => {
		const counted: Counted = [
			["SharesOutstanding", null, [1, 1, 1, 1, 10, 11]],
		];

		const expectedResult = [["All common shares", "+10.0% on FY2024"]];

		const result = firstRows(counted, LATEST, [
			{ filed: "2025-02-20", ratio: 10 },
		]);

		expect(result).toEqual(expectedResult);
	});

	it("should name each split when two splits lie between the counts", () => {
		const counted: Counted = [["SharesOutstanding", null, [1, 1, 4, 4, 4, 8]]];

		const expectedResult =
			"Counts filed before 1 Aug 2022 are on the basis before the 4-for-1 split. Counts filed before 1 Aug 2025 are on the basis before the 2-for-1 split.";

		const result = cardOf(counted, LATEST, [
			{ filed: "2022-08-01", ratio: 4 },
			{ filed: "2025-08-01", ratio: 2 },
		])?.note;

		expect(result).toBe(expectedResult);
	});

	it("should name no split when every count is filed after it", () => {
		const counted: Counted = [["SharesOutstanding", null, [1, 1, 1, 1, 1, 1]]];

		const expectedResult = null;

		const result = cardOf(counted, LATEST, [
			{ filed: "2020-08-01", ratio: 4 },
		])?.note;

		expect(result).toBe(expectedResult);
	});

	it("should show the shares issued when the company files none outstanding", () => {
		const counted: Counted = [
			["PreferredSharesOutstanding", null, [0, 0, 0, 0, 0, 0]],
			["PreferredSharesIssued", null, [5, 5, 5, 5, 5, 5]],
		];

		const expectedResult = ["issued"];

		const result = cardOf(counted)?.groups.map(({ detail }) => detail);

		expect(result).toEqual(expectedResult);
	});

	it("should show the shares issued when the last count outstanding is old", () => {
		const counted: Counted = [
			["PreferredSharesOutstanding", null, [5, null, null, null, null, null]],
			["PreferredSharesIssued", null, [5, 5, 5, 5, 5, 6]],
		];

		const expectedResult = [["All preferred shares", "+20.0% on FY2024"]];

		const result = firstRows(counted);

		expect(result).toEqual(expectedResult);
	});

	it("should show a component after the older counts when only it reaches the latest year", () => {
		const counted: Counted = [
			["TreasurySharesHeld", null, [5, 5, 5, 5, 5, null]],
			["TreasurySharesHeld", "component:Treasury Stock", [5, 5, 5, 5, 5, 6]],
		];

		const expectedResult = [
			["All treasury shares", "last filed for FY2024"],
			["Treasury Stock, from the equity statement", "+20.0% on FY2024"],
		];

		const result = firstRows(counted);

		expect(result).toEqual(expectedResult);
	});

	it("should leave a component out when neither it nor the company reaches the latest year", () => {
		const counted: Counted = [
			["TreasurySharesHeld", null, [5, 5, null, null, null, null]],
			[
				"TreasurySharesHeld",
				"component:Treasury Stock",
				[5, 5, 5, null, null, null],
			],
		];

		const expectedResult = [["All treasury shares", "last filed for FY2021"]];

		const result = firstRows(counted);

		expect(result).toEqual(expectedResult);
	});

	it("should show two components when their values differ", () => {
		const counted: Counted = [
			["SharesOutstanding", "component:Class A", [9, 9, 9, 9, 9, 9]],
			["SharesOutstanding", "component:Class B", [4, 4, 4, 4, 4, 4]],
		];

		const expectedResult = [
			["Class A, from the equity statement", "no change"],
			["Class B, from the equity statement", "no change"],
		];

		const result = firstRows(counted);

		expect(result).toEqual(expectedResult);
	});

	it("should show the redeemable shares apart when the company files them", () => {
		const counted: Counted = [
			["RedeemableSharesOutstanding", null, [5, 5, 5, 5, 5, 5]],
		];

		const expectedResult = ["Redeemable shares"];

		const result = cardOf(counted)?.groups.map(({ title }) => title);

		expect(result).toEqual(expectedResult);
	});

	it("should name the concept of each class when a group reads several concepts", () => {
		const counted: Counted = [
			["TreasurySharesHeld", null, [9, 9, 9, 9, 9, 9]],
			["CommonTreasurySharesHeld", "Class A", [4, 4, 4, 4, 4, 4]],
		];

		const expectedResult = [
			["All treasury shares", "no change"],
			["Class A, common treasury shares", "no change"],
		];

		const result = firstRows(counted);

		expect(result).toEqual(expectedResult);
	});

	it("should start at the first year with a count when the earlier years have none", () => {
		const counted: Counted = [
			["SharesOutstanding", null, [null, null, null, null, 5, 6]],
		];

		const expectedResult = ["FY2024", "FY2025"];

		const result = cardOf(counted)?.periods.map(({ label }) => label);

		expect(result).toEqual(expectedResult);
	});

	it("should list the exact values under the name of the group when the reader opens the table", () => {
		const counted: Counted = [
			["TreasurySharesHeld", null, [null, null, null, null, 5000, 6000]],
		];

		const expectedResult = [
			["Held by the company: All treasury shares", "5,000", "6,000"],
		];

		const result = cardOf(counted)?.data.series.map(
			({ name, points, format }) => [
				name,
				...points.map(({ value }) => format(value ?? 0)),
			],
		);

		expect(result).toEqual(expectedResult);
	});

	it("should return null when every count is zero", () => {
		const counted: Counted = [["SharesOutstanding", null, [0, 0, 0, 0, 0, 0]]];

		const expectedResult = null;

		const result = cardOf(counted);

		expect(result).toBe(expectedResult);
	});

	it("should leave a period out when it does not cover the fiscal year", () => {
		const file = filedSharesCompanyFile([
			["SharesBoughtBack", null, [1, 2, 3, 4, 5, 6]],
		]);
		const [bought] = file.share_counts.counts;
		bought.period_starts = bought.period_ends.map((end) =>
			end.startsWith("2025") ? "2025-10-01" : end.replace("12-31", "01-01"),
		);

		const expectedResult = [1, 2, 3, 4, 5, null];

		const result = filedSharesCard(parseCompanyFile(file), LATEST)?.groups[0]
			.rows[0].values;

		expect(result).toEqual(expectedResult);
	});

	it("should return null when the file has no share_counts", () => {
		const file = parseCompanyFile(minimalCompanyFile());

		const expectedResult = null;

		const result = filedSharesCard(file, 1);

		expect(result).toBe(expectedResult);
	});
});
