import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import {
	closeSide,
	FUNDING_SIDES,
	type FundingLevel,
	type FundingSide,
	fundingRing,
	fundingView,
	openSide,
	type RingPart,
	ringName,
	levelColors,
	shadeColor,
	sidesWithoutTotal,
} from "./fundingView";

/** The minimal company file with `lines` in its annual block, two fiscal years. */
function fileWithLines(lines: Record<string, (number | null)[]>) {
	const file = minimalCompanyFile();
	return parseCompanyFile({
		...file,
		financials: {
			...file.financials,
			annual: { ...file.financials.annual, lines },
		},
	});
}

/** A balance sheet of two fiscal years whose parts add up. */
const SHEET = {
	Liabilities: [100, 120],
	Equity: [50, -10],
	CurrentLiabilities: [40, 50],
	NonCurrentLiabilities: [60, 70],
	AccountsPayable: [10, 15],
	LongTermDebt: [45, 50],
	LongTermDebtIncludingCurrentMaturities: [50, 58],
	RetainedEarnings: [20, -30],
	AccumulatedOtherComprehensiveIncome: [-5, -2],
};

/** Returns the values of the part `key` of `level`. */
function partValues(
	lines: Record<string, (number | null)[]>,
	level: FundingLevel,
	key: string,
) {
	const part = fundingView(fileWithLines(lines), level).series.find(
		(series) => series.key === key,
	);
	return part?.points.map(({ value }) => value);
}

describe("fundingView", () => {
	it("should give the liabilities and the equity when the level is the total", () => {
		const expectedResult = [
			[100, 120],
			[50, -10],
		];

		const result = fundingView(fileWithLines(SHEET), "total").series.map(
			({ points }) => points.map(({ value }) => value),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should open the level of each side when the level is the total", () => {
		const expectedResult = ["liabilities", "equity"];

		const result = fundingView(fileWithLines(SHEET), "total").series.map(
			({ opens }) => opens,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should hold the sides in the order of FUNDING_SIDES when the level is the total", () => {
		const expectedResult = FUNDING_SIDES;

		const result = fundingView(fileWithLines(SHEET), "total").series.map(
			({ key }) => key,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should stack only the liabilities when the parts of equity can be negative", () => {
		const expectedResult = [false, true, false];

		const result = (["total", "liabilities", "equity"] as const).map(
			(level) => fundingView(fileWithLines(SHEET), level).stacks,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give the debt due within a year as the long-term debt with current maturities less the long-term debt when the level is the liabilities", () => {
		const expectedResult = [5, 8];

		const result = partValues(SHEET, "liabilities", "debtDueWithinAYear");

		expect(result).toEqual(expectedResult);
	});

	it("should give no debt due within a year when the long-term debt is missing", () => {
		const expectedResult = [null, null];

		const result = partValues(
			{ ...SHEET, LongTermDebt: [null, null] },
			"liabilities",
			"debtDueWithinAYear",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give the rest of the current liabilities when the level is the liabilities", () => {
		const expectedResult = [25, 27];

		const result = partValues(SHEET, "liabilities", "otherCurrent");

		expect(result).toEqual(expectedResult);
	});

	it("should count a missing part as zero when it takes the rest of a whole", () => {
		const expectedResult = [35, 42];

		const result = partValues(
			{ ...SHEET, AccountsPayable: [null, null] },
			"liabilities",
			"otherCurrent",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give no rest when the whole is missing", () => {
		const expectedResult = [null, 27];

		const result = partValues(
			{ ...SHEET, CurrentLiabilities: [null, 50] },
			"liabilities",
			"otherCurrent",
		);

		expect(result).toEqual(expectedResult);
	});

	it.each<[string, Record<string, (number | null)[]>, (number | null)[]]>([
		[
			"take the total less the current liabilities and the long-term debt",
			{ NonCurrentLiabilities: [null, null] },
			[15, 20],
		],
		[
			"count a missing long-term debt as zero",
			{ NonCurrentLiabilities: [null, null], LongTermDebt: [null, null] },
			[60, 70],
		],
		[
			"keep the line in a year that has it",
			{ NonCurrentLiabilities: [null, 65] },
			[15, 15],
		],
		[
			"stay empty without the total liabilities",
			{ NonCurrentLiabilities: [null, null], Liabilities: [null, 120] },
			[null, 20],
		],
		[
			"stay empty without the current liabilities",
			{ NonCurrentLiabilities: [null, null], CurrentLiabilities: [null, 50] },
			[null, 20],
		],
	])(
		"should %s when a year lacks the non-current liabilities",
		(_, lines, expectedResult) => {
			const result = partValues(
				{ ...SHEET, ...lines },
				"liabilities",
				"otherNonCurrent",
			);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should add the parts of the liabilities up to their total when the file lacks the non-current liabilities and the debt", () => {
		const file = fileWithLines({
			Liabilities: [100, 120],
			CurrentLiabilities: [40, 50],
		});

		const expectedResult = [100, 120];

		const { series } = fundingView(file, "liabilities");
		const result = expectedResult.map((_, year) =>
			series.reduce(
				(total, { points }) => total + (points[year]?.value ?? 0),
				0,
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give the rest of the equity as the paid-in capital when the level is the equity", () => {
		const expectedResult = [35, 22];

		const result = partValues(SHEET, "equity", "paidInAndOther");

		expect(result).toEqual(expectedResult);
	});

	it("should give no total when a side is missing", () => {
		const expectedResult = [150, null];

		const result = fundingView(
			fileWithLines({ ...SHEET, Equity: [50, null] }),
			"total",
		).totals;

		expect(result).toEqual(expectedResult);
	});

	it("should name the fiscal years and the currency in the caption", () => {
		const file = fileWithLines(SHEET);
		const [first, last] = file.financials.annual.periods;

		const expectedResult = `${first?.label} to ${last?.label} · ${file.company.currency}`;

		const result = fundingView(file, "total").caption;

		expect(result).toEqual(expectedResult);
	});
});

describe("fundingRing", () => {
	it("should give the two sides when no side is open", () => {
		const expectedResult = ["liabilities", "equity"];

		const result = fundingRing(fileWithLines(SHEET), []).series.map(
			({ key }) => key,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should put the parts of the liabilities next to the equity when the liabilities are open", () => {
		const expectedResult = [
			"accountsPayable",
			"debtDueWithinAYear",
			"otherCurrent",
			"longTermDebt",
			"otherNonCurrent",
			"equity",
		];

		const result = fundingRing(fileWithLines(SHEET), [
			"liabilities",
		]).series.map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});

	it("should give the parts of both sides when both sides are open", () => {
		const expectedResult = [
			"accountsPayable",
			"debtDueWithinAYear",
			"otherCurrent",
			"longTermDebt",
			"otherNonCurrent",
			"paidInAndOther",
			"retainedEarnings",
			"otherComprehensiveIncome",
		];

		const result = fundingRing(fileWithLines(SHEET), [
			"equity",
			"liabilities",
		]).series.map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the liabilities and the equity as the whole when a side is open", () => {
		const expectedResult = [150, 110];

		const result = fundingRing(fileWithLines(SHEET), ["liabilities"]).totals;

		expect(result).toEqual(expectedResult);
	});

	it("should give each part its side, its place and the count of its side when a side is open", () => {
		const expectedResult = [
			["equity", 0, 3],
			["equity", 1, 3],
			["equity", 2, 3],
		];

		const result = fundingRing(fileWithLines(SHEET), ["equity"])
			.series.filter(({ side }) => side === "equity")
			.map(({ side, shade, shades }) => [side, shade, shades]);

		expect(result).toEqual(expectedResult);
	});

	it("should open only the side that is closed when a side is open", () => {
		const expectedResult = ["liabilities", null, null, null];

		const result = fundingRing(fileWithLines(SHEET), ["equity"]).series.map(
			({ opens }) => opens,
		);

		expect(result).toEqual(expectedResult);
	});
});

/** A part of the ring at `shade` of `shades` in `side`. */
function ringPart(side: FundingSide, shade: number, shades: number): RingPart {
	return {
		key: "part",
		name: "Part",
		opens: null,
		points: [],
		format: String,
		side,
		shade,
		shades,
	};
}

describe("shadeColor", () => {
	it("should give the full color of the side when the side is closed", () => {
		const expectedResult = "var(--chart-2)";

		const result = shadeColor(ringPart("equity", 0, 1));

		expect(result).toBe(expectedResult);
	});

	it("should give each part the color of the same part in card 5.2 when the side is open", () => {
		const expectedResult = levelColors("liabilities");

		const result = [0, 1, 2, 3, 4].map((shade) =>
			shadeColor(ringPart("liabilities", shade, 5)),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give a part past the list the color of its side when the side is open", () => {
		const expectedResult = "var(--chart-2)";

		const result = shadeColor(ringPart("equity", 3, 4));

		expect(result).toBe(expectedResult);
	});
});

describe("levelColors", () => {
	it("should give each side its own color when the level is the total", () => {
		const expectedResult = ["var(--chart-4)", "var(--chart-2)"];

		const result = levelColors("total");

		expect(result).toEqual(expectedResult);
	});

	it("should give the liabilities plum when the level is the total", () => {
		const expectedResult = "var(--chart-4)";

		const result = levelColors("total")[FUNDING_SIDES.indexOf("liabilities")];

		expect(result).toBe(expectedResult);
	});

	it("should give the current parts plum and the non-current parts ochre when the level is the liabilities", () => {
		const expectedResult = [
			"var(--chart-4)",
			"color-mix(in oklab, var(--chart-4) 65%, var(--card))",
			"color-mix(in oklab, var(--chart-4) 30%, var(--card))",
			"var(--chart-3)",
			"color-mix(in oklab, var(--chart-3) 35%, var(--card))",
		];

		const result = levelColors("liabilities");

		expect(result).toEqual(expectedResult);
	});

	it.each(["liabilities", "equity"] as const)(
		"should hold one color per part when the level is the %s",
		(side) => {
			const expectedResult = fundingView(fileWithLines(SHEET), side).series
				.length;

			const result = levelColors(side).length;

			expect(result).toBe(expectedResult);
		},
	);
});

describe("ringName", () => {
	it.each([
		[[], "Liabilities and Equity"],
		[["liabilities"], "Parts of liabilities, and equity"],
		[["equity"], "Liabilities, and parts of equity"],
		[["liabilities", "equity"], "Parts of liabilities and of equity"],
	] as const)(
		"should name the ring when the open sides are %j",
		(opened, name) => {
			const expectedResult = name;

			const result = ringName(opened);

			expect(result).toBe(expectedResult);
		},
	);
});

describe("sidesWithoutTotal", () => {
	const LINES = { Equity: [50, 60], AccountsPayable: [10, 15] };

	it.each<
		[string, Record<string, (number | null)[]>, FundingSide[], FundingSide[]]
	>([
		["a side has parts and no total", LINES, [], ["liabilities"]],
		["the side is open", LINES, ["liabilities"], []],
		["the side has a total", SHEET, [], []],
		["the side has no part", { Equity: [50, 60] }, [], []],
		[
			"the side has a total of zero",
			{ Equity: [50, 0], RetainedEarnings: [5, -30] },
			[],
			["equity"],
		],
		[
			"every part of the side is zero",
			{ Equity: [50, 60], AccountsPayable: [10, 0] },
			[],
			[],
		],
	])(
		"should tell which sides need a button when %s",
		(_, lines, opened, expectedResult) => {
			const file = fileWithLines(lines);

			const result = sidesWithoutTotal(file, opened, 1);

			expect(result).toEqual(expectedResult);
		},
	);
});

describe("openSide", () => {
	it("should keep the open side when another side opens", () => {
		const expectedResult = ["liabilities", "equity"];

		const result = openSide(["liabilities"], "equity");

		expect(result).toEqual(expectedResult);
	});

	it("should open a side once when the side is already open", () => {
		const expectedResult = ["equity"];

		const result = openSide(["equity"], "equity");

		expect(result).toEqual(expectedResult);
	});
});

describe("closeSide", () => {
	it("should keep the other side open when one of two open sides closes", () => {
		const expectedResult = ["equity"];

		const result = closeSide(["liabilities", "equity"], "liabilities");

		expect(result).toEqual(expectedResult);
	});

	it("should leave the sides as they are when the side is not open", () => {
		const expectedResult = ["liabilities"];

		const result = closeSide(["liabilities"], "equity");

		expect(result).toEqual(expectedResult);
	});
});
