import { describe, expect, it } from "vitest";

import type { FinancialsBlock } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { bridgeRows } from "./cashBridge";
import { costShares, incomeBridge, incomeParts } from "./incomeCards";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const annual = apple.financials.annual;
const latest = annual.periods.length - 1;
const quarterly = apple.financials.quarterly;
const latestQuarter = quarterly.periods.length - 1;

/** The keys of the rows of the bridge of the only period of `lines`. */
function bridgeKeys(lines: Record<string, number>): string[] {
	const block = blockOf(
		Object.fromEntries(
			Object.entries(lines).map(([line, value]) => [line, [value]]),
		),
	);
	const bridge = incomeBridge(block, "annual", 0);
	return bridge === null ? [] : bridgeRows(bridge).map(({ key }) => key);
}

/** Reads `lines`, and `null` for any other line. */
function readerOf(lines: Record<string, number>) {
	return (line: string) => lines[line] ?? null;
}

/** Apple's annual block with only `lines`, each a value per period. */
function blockOf(
	lines: Record<string, readonly (number | null)[]>,
): FinancialsBlock {
	return { ...annual, line: (line: string) => lines[line] ?? [] };
}

const SMALL = {
	Revenue: 100,
	CostOfRevenue: 40,
	ResearchDevelopment: 10,
	OperatingIncome: 30,
	IncomeTaxExpense: 5,
	NetIncome: 27,
};

describe("incomeParts", () => {
	it("should hold the rest of gross profit after R&D and operating income in SG&A and other when the file states them", () => {
		const expectedResult = 20;

		const result = incomeParts(readerOf(SMALL))?.sgaAndOther;

		expect(result).toBe(expectedResult);
	});

	it("should take other income as net income plus tax minus operating income when the file lacks pretax income", () => {
		const expectedResult = 2;

		const result = incomeParts(readerOf(SMALL))?.otherIncome;

		expect(result).toBe(expectedResult);
	});

	it("should take gross profit as revenue minus cost of revenue when the file lacks gross profit", () => {
		const expectedResult = 60;

		const result = incomeParts(readerOf(SMALL))?.grossProfit;

		expect(result).toBe(expectedResult);
	});

	it("should take cost of revenue as revenue minus gross profit when the file lacks cost of revenue", () => {
		const expectedResult = 35;

		const result = incomeParts(
			readerOf({ Revenue: 100, GrossProfit: 65, NetIncome: 10 }),
		)?.costOfRevenue;

		expect(result).toBe(expectedResult);
	});

	it("should take other income as pretax income minus operating income when the file states pretax income", () => {
		const expectedResult = 10;

		const result = incomeParts(
			readerOf({ ...SMALL, PretaxIncome: 40, IncomeTaxExpense: 10 }),
		)?.otherIncome;

		expect(result).toBe(expectedResult);
	});

	it("should hold the rest of net income in other items when net income differs from pretax income minus tax", () => {
		const expectedResult = -5;

		const result = incomeParts(
			readerOf({
				...SMALL,
				PretaxIncome: 40,
				IncomeTaxExpense: 10,
				NetIncome: 25,
			}),
		)?.otherItems;

		expect(result).toBe(expectedResult);
	});

	it("should give no parts when the file lacks revenue", () => {
		const expectedResult = null;

		const result = incomeParts(readerOf({ NetIncome: 10 }));

		expect(result).toBe(expectedResult);
	});
});

describe("incomeBridge", () => {
	it("should run from total revenue to net income in the order of the statement when the file holds every line", () => {
		const expectedResult = [
			"Revenue",
			"CostOfRevenue",
			"GrossProfit",
			"ResearchDevelopment",
			"SellingGeneralAdmin",
			"OperatingIncome",
			"otherPretaxIncome",
			"IncomeTaxExpense",
			"NetIncome",
		];

		const bridge = incomeBridge(annual, "annual", latest);
		const result =
			bridge === null ? [] : bridgeRows(bridge).map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});

	it("should start each step where the row before ends when the bridge is Apple's latest year", () => {
		const bridge = incomeBridge(annual, "annual", latest);
		const rows = bridge === null ? [] : bridgeRows(bridge);
		const expectedResult = true;

		const result = rows.every(
			(row, at) => row.fromZero || row.from === rows[at - 1]?.to,
		);

		expect(result).toBe(expectedResult);
	});

	it("should end on the net income of the file when the bridge is Apple's latest year", () => {
		const expectedResult = annual.line("NetIncome")[latest];

		const bridge = incomeBridge(annual, "annual", latest);
		const result = bridge === null ? null : bridgeRows(bridge).at(-1)?.to;

		expect(result).toBe(expectedResult);
	});

	it("should leave out the R&D row when the file lacks R&D", () => {
		const block = blockOf({
			Revenue: [100],
			CostOfRevenue: [40],
			OperatingIncome: [30],
			NetIncome: [25],
		});
		const expectedResult = false;

		const bridge = incomeBridge(block, "annual", 0);
		const result =
			bridge === null
				? null
				: bridgeRows(bridge).some(({ key }) => key === "ResearchDevelopment");

		expect(result).toBe(expectedResult);
	});

	it("should end the step before each total on that total when the bridge is Apple's latest year", () => {
		const bridge = incomeBridge(annual, "annual", latest);
		const rows = bridge === null ? [] : bridgeRows(bridge);
		const expectedResult = true;

		const result = rows.every(
			(row, at) =>
				!row.total ||
				at === 0 ||
				Math.abs((rows[at - 1]?.to ?? Number.NaN) - row.to) <= 1,
		);

		expect(result).toBe(expectedResult);
	});

	it("should hold the operating expenses in other items when the file lacks operating income", () => {
		const expectedResult = [
			"Revenue",
			"CostOfRevenue",
			"GrossProfit",
			"IncomeTaxExpense",
			"otherNetIncome",
			"NetIncome",
		];

		const result = bridgeKeys({
			Revenue: 100,
			GrossProfit: 60,
			IncomeTaxExpense: 5,
			NetIncome: 20,
		});

		expect(result).toEqual(expectedResult);
	});

	it("should draw no gross profit when the file lacks both gross profit and cost of revenue", () => {
		const expectedResult = [
			"Revenue",
			"SellingGeneralAdmin",
			"OperatingIncome",
			"otherPretaxIncome",
			"IncomeTaxExpense",
			"NetIncome",
		];

		const result = bridgeKeys({
			Revenue: 100,
			OperatingIncome: 30,
			IncomeTaxExpense: 5,
			NetIncome: 27,
		});

		expect(result).toEqual(expectedResult);
	});

	it("should draw gross profit as revenue minus cost of revenue when the file lacks gross profit", () => {
		const block = blockOf({
			Revenue: [100],
			CostOfRevenue: [40],
			NetIncome: [20],
		});
		const expectedResult = 60;

		const bridge = incomeBridge(block, "annual", 0);
		const result =
			bridge === null
				? null
				: bridgeRows(bridge).find(({ key }) => key === "GrossProfit")?.to;

		expect(result).toBe(expectedResult);
	});

	it("should mark the bridge derived when the quarter is derived", () => {
		const expectedResult = true;

		const result = incomeBridge(quarterly, "quarterly", latestQuarter)?.derived;

		expect(result).toBe(expectedResult);
	});

	it("should give no bridge when the file lacks net income in the period", () => {
		const expectedResult = null;

		const result = incomeBridge(blockOf({ Revenue: [100] }), "annual", 0);

		expect(result).toBe(expectedResult);
	});
});

describe("costShares", () => {
	it("should divide cost of revenue by revenue when both are present", () => {
		const block = blockOf({
			Revenue: [200],
			CostOfRevenue: [50],
			NetIncome: [20],
		});
		const expectedResult = 0.25;

		const result = costShares(block, "annual").series.find(
			({ key }) => key === "costOfRevenue",
		)?.points[0]?.value;

		expect(result).toBe(expectedResult);
	});

	it("should give no share in a period when revenue is zero there", () => {
		const block = blockOf({
			Revenue: [0, 200],
			CostOfRevenue: [50, 50],
			NetIncome: [20, 20],
		});
		const expectedResult = null;

		const result = costShares(block, "annual").series.find(
			({ key }) => key === "costOfRevenue",
		)?.points[0]?.value;

		expect(result).toBe(expectedResult);
	});

	it("should give no share in a period when revenue is below zero there", () => {
		const block = blockOf({
			Revenue: [-10, 200],
			CostOfRevenue: [50, 50],
			NetIncome: [20, 20],
		});
		const expectedResult = null;

		const result = costShares(block, "annual").series.find(
			({ key }) => key === "costOfRevenue",
		)?.points[0]?.value;

		expect(result).toBe(expectedResult);
	});

	it("should mark the share of SG&A and other derived when only cost of revenue is derived and the file lacks gross profit", () => {
		const lines: Record<string, readonly number[]> = {
			Revenue: [100],
			CostOfRevenue: [40],
			ResearchDevelopment: [10],
			OperatingIncome: [30],
			NetIncome: [20],
		};
		const block: FinancialsBlock = {
			...quarterly,
			periods: quarterly.periods.slice(0, 1),
			line: (line) => lines[line] ?? [],
			derived: (line) => [line === "CostOfRevenue"],
		};
		const expectedResult = true;

		const result = costShares(block, "quarterly").series.find(
			({ key }) => key === "sgaAndOther",
		)?.points[0]?.derived;

		expect(result).toBe(expectedResult);
	});

	it("should draw no line for a cost with no share in the window", () => {
		const block = blockOf({
			Revenue: [200],
			CostOfRevenue: [50],
			NetIncome: [20],
		});
		const expectedResult = ["costOfRevenue"];

		const result = costShares(block, "annual").series.map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the latest five fiscal years when the screen is a phone", () => {
		const expectedResult = Math.min(5, annual.periods.length);

		const result = costShares(annual, "annual", true).periods.length;

		expect(result).toBe(expectedResult);
	});
});
