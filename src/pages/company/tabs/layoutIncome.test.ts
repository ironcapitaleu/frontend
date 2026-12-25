import { describe, expect, it } from "vitest";

import type {
	FinancialsBlock,
	IndustryTemplate,
} from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { statementLayouts } from "../../../test/fixtures/company/gold-statement-layouts";
import { bridgeRows } from "./cashBridge";
import { layoutBridge, layoutCostShares, readsLayout } from "./layoutIncome";

const { annual, quarterly } = parseCompanyFile(
	goldCompanyFiles.AAPL,
).financials;

/** The latest annual period of Apple with only `lines`. */
function blockOf(lines: Record<string, number>): FinancialsBlock {
	return {
		...annual,
		periods: annual.periods.slice(-1),
		line: (line) => (line in lines ? [lines[line]] : []),
	};
}

function bridgeOf(template: IndustryTemplate, lines: Record<string, number>) {
	return layoutBridge(
		blockOf(lines),
		statementLayouts[template].income,
		"annual",
		0,
	);
}

/** The label and the value of each row of the bridge of `lines`. */
function rowsOf(template: IndustryTemplate, lines: Record<string, number>) {
	const bridge = bridgeOf(template, lines);
	return bridge === null
		? null
		: bridgeRows(bridge).map(({ label, value }) => [label, value]);
}

describe("readsLayout", () => {
	it.each([
		["bank", true],
		["insurer", true],
		["industrial", false],
		["broker_dealer", false],
		["real_estate", false],
		[null, false],
	] as const)(
		"should tell whether the card follows the layout for the template %s",
		(template, expectedResult) => {
			const result = readsLayout(template);

			expect(result).toBe(expectedResult);
		},
	);
});

describe("layoutBridge", () => {
	it("should show the costs, the other income, and the income before tax for Berkshire Hathaway FY2025", () => {
		const lines = {
			Revenue: 371_444,
			BenefitsLossesAndExpenses: 318_473,
			PretaxIncome: 82_459,
			IncomeTaxExpense: 15_199,
			NetIncome: 67_260,
		};
		const expectedResult = [
			["Total revenue", 371_444],
			["Benefits, losses and expenses", -318_473],
			["Other income", 29_488],
			["Income before tax", 82_459],
			["Income tax", -15_199],
			["Net income", 67_260],
		];

		const result = rowsOf("insurer", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should show no cost of revenue when a bank has a value of gross profit", () => {
		const lines = {
			Revenue: 100,
			GrossProfit: 70,
			ProvisionForCreditLosses: 10,
			NoninterestExpense: 50,
			PretaxIncome: 40,
			IncomeTaxExpense: 8,
			NetIncome: 32,
		};
		const expectedResult = [
			["Net revenue", 100],
			["Provision for credit losses", -10],
			["Noninterest expense", -50],
			["Income before tax", 40],
			["Income tax", -8],
			["Net income", 32],
		];

		const result = rowsOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should add a release of credit losses to the revenue when the provision is below zero", () => {
		const lines = {
			Revenue: 100,
			ProvisionForCreditLosses: -10,
			NoninterestExpense: 50,
			PretaxIncome: 60,
			NetIncome: 60,
		};
		const expectedResult = [
			["Net revenue", 100],
			["Provision for credit losses", 10],
			["Noninterest expense", -50],
			["Income before tax", 60],
			["Net income", 60],
		];

		const result = rowsOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should show the interest expense when the revenue of a bank holds the interest income", () => {
		const lines = {
			Revenue: 100,
			OperatingInterestIncome: 80,
			OperatingInterestExpense: 30,
			NetInterestIncome: 50,
			NoninterestIncome: 20,
			NoninterestExpense: 40,
			PretaxIncome: 30,
			IncomeTaxExpense: 6,
			NetIncome: 24,
		};
		const expectedResult = [
			["Total revenue", 100],
			["Interest expense", -30],
			["Noninterest expense", -40],
			["Income before tax", 30],
			["Income tax", -6],
			["Net income", 24],
		];

		const result = rowsOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should show the parts of the costs when an insurer files no total of them", () => {
		const lines = {
			Revenue: 100,
			PolicyholderBenefitsAndClaims: 60,
			PolicyAcquisitionCostAmortization: 15,
			PretaxIncome: 20,
			IncomeTaxExpense: 4,
			NetIncome: 16,
		};
		const expectedResult = [
			["Total revenue", 100],
			["Benefits and claims", -60],
			["Amortization of policy acquisition costs", -15],
			["Other expenses", -5],
			["Income before tax", 20],
			["Income tax", -4],
			["Net income", 16],
		];

		const result = rowsOf("insurer", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should hold every cost in one row when the file has no cost", () => {
		const lines = {
			Revenue: 100,
			PretaxIncome: 20,
			IncomeTaxExpense: 4,
			NetIncome: 16,
		};
		const expectedResult = [
			["Total revenue", 100],
			["Costs and expenses", -80],
			["Income before tax", 20],
			["Income tax", -4],
			["Net income", 16],
		];

		const result = rowsOf("insurer", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should hold the rest of net income in other items when the tax does not explain it", () => {
		const lines = {
			Revenue: 100,
			NoninterestExpense: 60,
			PretaxIncome: 40,
			IncomeTaxExpense: 8,
			NetIncome: 29,
		};
		const expectedResult = [
			["Net revenue", 100],
			["Noninterest expense", -60],
			["Income before tax", 40],
			["Income tax", -8],
			["Other items", -3],
			["Net income", 29],
		];

		const result = rowsOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should name the tax with the other items when the file lacks the income tax", () => {
		const lines = {
			Revenue: 100,
			NoninterestExpense: 60,
			PretaxIncome: 40,
			NetIncome: 32,
		};
		const expectedResult = [
			["Net revenue", 100],
			["Noninterest expense", -60],
			["Income before tax", 40],
			["Income tax and other items", -8],
			["Net income", 32],
		];

		const result = rowsOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should show no income before tax when the file lacks it and the income tax", () => {
		const lines = { Revenue: 100, NoninterestExpense: 60, NetIncome: 32 };
		const expectedResult = [
			["Net revenue", 100],
			["Noninterest expense", -60],
			["Other items", -8],
			["Net income", 32],
		];

		const result = rowsOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should say that it computes the income before tax when the file lacks it", () => {
		const lines = { Revenue: 100, IncomeTaxExpense: 4, NetIncome: 16 };
		const expectedResult =
			"The company file holds no income before tax for FY2026, so the bridge adds the income tax to the net income.";

		const result = bridgeOf("insurer", lines)?.note;

		expect(result).toBe(expectedResult);
	});

	it("should mark the bridge derived when a cost of the quarter is derived", () => {
		const lines: Record<string, number> = {
			Revenue: 100,
			NoninterestExpense: 60,
			NetIncome: 40,
		};
		const block: FinancialsBlock = {
			...quarterly,
			periods: quarterly.periods.slice(-1),
			line: (line) => (line in lines ? [lines[line]] : []),
			derived: (line) => [line === "NoninterestExpense"],
		};
		const expectedResult = true;

		const result = layoutBridge(
			block,
			statementLayouts.bank.income,
			"quarterly",
			0,
		)?.derived;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["revenue", { NetIncome: 10 }],
		["net income", { Revenue: 10 }],
	])("should give no bridge when the file lacks %s", (_, lines) => {
		const expectedResult = null;

		const result = bridgeOf("bank", lines);

		expect(result).toBe(expectedResult);
	});
});

/** The name and the shares of each line of card 2.4, with a value per fiscal year in `lines`. */
function sharesOf(
	template: IndustryTemplate,
	lines: Record<string, readonly (number | null)[]>,
) {
	const count = Math.max(...Object.values(lines).map(({ length }) => length));
	const block: FinancialsBlock = {
		...annual,
		periods: annual.periods.slice(-count),
		line: (line) => lines[line] ?? [],
	};
	return layoutCostShares(
		block,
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
			Revenue: [100, 100],
			NoninterestExpense: [50, 50],
			CompensationExpense: [30, 30],
			OccupancyExpense: [null, 10],
		};
		const expectedResult = [
			["Salaries and benefits", [0.3, 0.3]],
			["Occupancy", [null, 0.1]],
			["Other noninterest expense", [null, 0.1]],
		];

		const result = sharesOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should draw the cost itself when a period has the cost and none of its parts", () => {
		const lines = {
			Revenue: [100, 100],
			NoninterestExpense: [50, 60],
			CompensationExpense: [30, null],
		};
		const expectedResult = [["Noninterest expense", [0.5, 0.6]]];

		const result = sharesOf("bank", lines);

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
