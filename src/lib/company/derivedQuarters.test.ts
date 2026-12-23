import { describe, expect, it } from "vitest";

import type { FinancialsBlock } from "./companyFile";
import { derivedQuarters } from "./derivedQuarters";
import type { IsoDate } from "./types";

/** A block of three quarters with the derived flags of `derived`. A line without flags is all `false`. */
function blockWith(derived: Record<string, boolean[]>): FinancialsBlock {
	const periods = ["2025-03-29", "2025-06-28", "2025-09-27"].map((end) => ({
		endsOn: end as IsoDate,
		label: end,
	}));
	return {
		periods,
		concepts: Object.keys(derived),
		line: () => periods.map(() => null),
		derived: (concept) => derived[concept] ?? periods.map(() => false),
		metrics: {
			grossMargin: [],
			operatingMargin: [],
			netMargin: [],
			pretaxMargin: [],
			researchDevelopmentShare: [],
			freeCashFlow: [],
			freeCashFlowMargin: [],
			shareholderReturns: [],
			cashAndInvestments: [],
			revenueGrowth: [],
		},
	};
}

describe("derivedQuarters", () => {
	it("should flag a quarter when one of the lines that a value reads is derived there", () => {
		const block = blockWith({
			OperatingCashFlow: [false, true, false],
			CapitalExpenditures: [false, false, true],
		});

		const expectedResult = [false, true, true];

		const result = derivedQuarters(block, [
			"OperatingCashFlow",
			"CapitalExpenditures",
		]);

		expect(result).toEqual(expectedResult);
	});

	it("should flag no quarter when the lines that a value reads have no derived flags", () => {
		const block = blockWith({});

		const expectedResult = [false, false, false];

		const result = derivedQuarters(block, ["NetIncome", "Revenue"]);

		expect(result).toEqual(expectedResult);
	});

	it("should flag a derived gross profit only where its revenue or cost of revenue is derived", () => {
		const block = blockWith({
			GrossProfit: [true, true, true],
			CostOfRevenue: [false, true, false],
		});

		const expectedResult = [false, true, false];

		const result = derivedQuarters(block, ["GrossProfit"]);

		expect(result).toEqual(expectedResult);
	});

	it("should flag no quarter when the gross profit is filed and its cost of revenue is derived", () => {
		const block = blockWith({ CostOfRevenue: [true, true, false] });

		const expectedResult = [false, false, false];

		const result = derivedQuarters(block, ["GrossProfit"]);

		expect(result).toEqual(expectedResult);
	});
});
