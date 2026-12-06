import { describe, expect, it } from "vitest";

import type { FinancialsBlock } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { bridgeRows } from "./cashBridge";
import { costShares, incomeBridge, incomeParts } from "./incomeCards";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const annual = apple.financials.annual;
const latest = annual.periods.length - 1;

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

	it("should hold the rest of net income before tax in other income when the file states the operating income", () => {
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
			"otherIncome",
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
			bridge !== null &&
			bridgeRows(bridge).some(({ key }) => key === "ResearchDevelopment");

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
