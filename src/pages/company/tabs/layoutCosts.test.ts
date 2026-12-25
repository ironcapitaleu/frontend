import { describe, expect, it } from "vitest";

import type {
	FinancialsBlock,
	IndustryTemplate,
} from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { statementLayouts } from "../../../test/fixtures/company/gold-statement-layouts";
import { layoutCostShares } from "./layoutCosts";

const { annual, quarterly } = parseCompanyFile(
	goldCompanyFiles.AAPL,
).financials;

/** The latest periods of `block`, with a value per period in `lines`. */
function blockOf(
	block: FinancialsBlock,
	lines: Record<string, readonly (number | null)[]>,
): FinancialsBlock {
	const count = Math.max(...Object.values(lines).map(({ length }) => length));
	return {
		...block,
		periods: block.periods.slice(-count),
		line: (line) => lines[line] ?? [],
	};
}

/** The name and the shares of each line of card 2.4, with a value per fiscal year in `lines`. */
function sharesOf(
	template: IndustryTemplate,
	lines: Record<string, readonly (number | null)[]>,
) {
	return layoutCostShares(
		blockOf(annual, lines),
		statementLayouts[template].income,
		"annual",
	).series.map(({ name, points }) => [name, points.map(({ value }) => value)]);
}

describe("layoutCostShares", () => {
	it("should draw the total of the costs when an insurer files no part of them", () => {
		const lines = {
			Revenue: [100, 200],
			BenefitsLossesAndExpenses: [80, 150],
		};
		const expectedResult = [["Benefits, losses and expenses", [0.8, 0.75]]];

		const result = sharesOf("insurer", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should draw the parts of a cost and the rest of it when the file holds them", () => {
		const lines = {
			Revenue: [100],
			ProvisionForCreditLosses: [5],
			NoninterestExpense: [50],
			CompensationExpense: [30],
			OccupancyExpense: [10],
		};
		const expectedResult = [
			["Provision for credit losses", [0.05]],
			["Salaries and benefits", [0.3]],
			["Occupancy", [0.1]],
			["Other noninterest expense", [0.1]],
		];

		const result = sharesOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should draw no rest when the parts add up to the cost", () => {
		const lines = {
			Revenue: [100],
			NoninterestExpense: [50],
			CompensationExpense: [50],
		};
		const expectedResult = [["Salaries and benefits", [0.5]]];

		const result = sharesOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should give the rest no share in a period when one of the parts is missing there", () => {
		const lines = {
			Revenue: [100, 100, 100],
			NoninterestExpense: [50, 50, 50],
			CompensationExpense: [30, 30, 30],
			OccupancyExpense: [null, 10, 10],
		};
		const expectedResult = [
			["Salaries and benefits", [0.3, 0.3, 0.3]],
			["Occupancy", [null, 0.1, 0.1]],
			["Other noninterest expense", [null, 0.1, 0.1]],
		];

		const result = sharesOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should draw the cost itself when no part has a value in most periods", () => {
		const lines = {
			Revenue: [100, 100],
			NoninterestExpense: [50, 60],
			CompensationExpense: [30, null],
		};
		const expectedResult = [["Noninterest expense", [0.5, 0.6]]];

		const result = sharesOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should keep a part in the rest when only a few periods hold it", () => {
		const lines = {
			Revenue: [100, 100, 100],
			NoninterestExpense: [50, 50, 50],
			CompensationExpense: [30, 30, 30],
			OccupancyExpense: [null, null, 10],
		};
		const expectedResult = [
			["Salaries and benefits", [0.3, 0.3, 0.3]],
			["Other noninterest expense", [0.2, 0.2, 0.2]],
		];

		const result = sharesOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should draw the parts when only the first period files the total and no part", () => {
		const lines = {
			Revenue: [100, 100, 100],
			BenefitsLossesAndExpenses: [80, null, null],
			PolicyholderBenefitsAndClaims: [null, 60, 70],
		};
		const expectedResult = [["Benefits and claims", [null, 0.6, 0.7]]];

		const result = sharesOf("insurer", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should draw the latest five fiscal years when the screen is a phone", () => {
		const block = blockOf(annual, {
			Revenue: [100, 100, 100, 100, 100, 100],
			OperatingInterestIncome: [100, 100, 100, 100, 100, 100],
			OperatingInterestExpense: [1, 2, 3, 4, 5, 6],
			NoninterestExpense: [10, 20, 30, 40, 50, 60],
		});
		const expectedResult = [
			["Interest expense", [0.02, 0.03, 0.04, 0.05, 0.06]],
			["Noninterest expense", [0.2, 0.3, 0.4, 0.5, 0.6]],
		];

		const result = layoutCostShares(
			block,
			statementLayouts.bank.income,
			"annual",
			true,
		).series.map(({ name, points }) => [
			name,
			points.map(({ value }) => value),
		]);

		expect(result).toEqual(expectedResult);
	});

	it("should mark the derived quarter of the window when the screen is a phone", () => {
		const block: FinancialsBlock = {
			...blockOf(quarterly, {
				Revenue: [100, 100, 100, 100, 100, 100, 100, 100, 100],
				NoninterestExpense: [50, 50, 50, 50, 50, 50, 50, 50, 50],
			}),
			derived: () => [
				false,
				true,
				false,
				false,
				false,
				false,
				false,
				false,
				false,
			],
		};
		const expectedResult = [
			true,
			false,
			false,
			false,
			false,
			false,
			false,
			false,
		];

		const result = layoutCostShares(
			block,
			statementLayouts.bank.income,
			"quarterly",
			true,
		).series[0]?.points.map(({ derived }) => derived);

		expect(result).toEqual(expectedResult);
	});

	it("should draw a part of a single period when an insurer files no total", () => {
		const lines = {
			Revenue: [100, 100, 100],
			PolicyholderBenefitsAndClaims: [60, 60, 60],
			PolicyAcquisitionCostAmortization: [null, null, 15],
		};
		const expectedResult = [
			["Benefits and claims", [0.6, 0.6, 0.6]],
			["Amortization of policy acquisition costs", [null, null, 0.15]],
		];

		const result = sharesOf("insurer", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should draw the cost itself on a phone when its parts end before the window", () => {
		const block = blockOf(annual, {
			Revenue: [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100],
			NoninterestExpense: [50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50],
			CompensationExpense: [
				30,
				30,
				30,
				30,
				30,
				30,
				null,
				null,
				null,
				null,
				null,
			],
		});
		const expectedResult = [["Noninterest expense", [0.5, 0.5, 0.5, 0.5, 0.5]]];

		const result = layoutCostShares(
			block,
			statementLayouts.bank.income,
			"annual",
			true,
		).series.map(({ name, points }) => [
			name,
			points.map(({ value }) => value),
		]);

		expect(result).toEqual(expectedResult);
	});

	it("should draw the rest on a phone when one of the parts ends before the window", () => {
		const block = blockOf(annual, {
			Revenue: [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100],
			NoninterestExpense: [50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50],
			CompensationExpense: [30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
			OccupancyExpense: [10, 10, 10, 10, 10, 10, null, null, null, null, null],
		});
		const expectedResult = [
			["Salaries and benefits", [0.3, 0.3, 0.3, 0.3, 0.3]],
			["Other noninterest expense", [0.2, 0.2, 0.2, 0.2, 0.2]],
		];

		const result = layoutCostShares(
			block,
			statementLayouts.bank.income,
			"annual",
			true,
		).series.map(({ name, points }) => [
			name,
			points.map(({ value }) => value),
		]);

		expect(result).toEqual(expectedResult);
	});

	it("should count only the periods with a cost when the first periods hold none", () => {
		const lines = {
			Revenue: [100, 100, 100, 100, 100],
			NoninterestExpense: [null, null, null, 50, 50],
			CompensationExpense: [null, null, null, 50, 50],
		};
		const expectedResult = [
			["Salaries and benefits", [null, null, null, 0.5, 0.5]],
		];

		const result = sharesOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should keep a part in the rest on a phone when a desktop keeps it there", () => {
		const block = blockOf(annual, {
			Revenue: [100, 100, 100, 100, 100, 100],
			NoninterestExpense: [50, 50, 50, 50, 50, 50],
			CompensationExpense: [30, 30, 30, 30, 30, 30],
			OccupancyExpense: [null, null, null, 10, 10, 10],
		});
		const expectedResult = [
			"Salaries and benefits",
			"Other noninterest expense",
		];

		const result = layoutCostShares(
			block,
			statementLayouts.bank.income,
			"annual",
			true,
		).series.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should draw the parts when an insurer files no total of its costs", () => {
		const lines = {
			Revenue: [100],
			PolicyholderBenefitsAndClaims: [60],
			PolicyAcquisitionCostAmortization: [15],
		};
		const expectedResult = [
			["Benefits and claims", [0.6]],
			["Amortization of policy acquisition costs", [0.15]],
		];

		const result = sharesOf("insurer", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should draw the interest expense when the revenue of a bank holds the interest income", () => {
		const lines = {
			Revenue: [100],
			OperatingInterestIncome: [80],
			OperatingInterestExpense: [30],
			NoninterestIncome: [20],
			NoninterestExpense: [40],
		};
		const expectedResult = [
			["Interest expense", [0.3]],
			["Noninterest expense", [0.4]],
		];

		const result = sharesOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should draw no cost of revenue when a bank has a value of gross profit", () => {
		const lines = { Revenue: [100], GrossProfit: [70] };
		const expectedResult: unknown[] = [];

		const result = sharesOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should give no share in a period when the revenue is not above zero there", () => {
		const lines = { Revenue: [0, 100], NoninterestExpense: [50, 50] };
		const expectedResult = [["Noninterest expense", [null, 0.5]]];

		const result = sharesOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should mark the rest of a cost derived when one of its parts is derived", () => {
		const lines: Record<string, number> = {
			Revenue: 100,
			NoninterestExpense: 50,
			CompensationExpense: 30,
		};
		const block: FinancialsBlock = {
			...quarterly,
			periods: quarterly.periods.slice(-1),
			line: (line) => (line in lines ? [lines[line]] : []),
			derived: (line) => [line === "CompensationExpense"],
		};
		const expectedResult = true;

		const result = layoutCostShares(
			block,
			statementLayouts.bank.income,
			"quarterly",
		).series.find(({ key }) => key === "otherNoninterestExpense")?.points[0]
			?.derived;

		expect(result).toBe(expectedResult);
	});
});
