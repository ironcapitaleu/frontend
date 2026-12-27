import { describe, expect, it } from "vitest";

import type {
	FinancialsBlock,
	IndustryTemplate,
} from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { statementLayouts } from "../../../test/fixtures/company/gold-statement-layouts";
import { bridgeRows } from "./cashBridge";
import { layoutBridge } from "./layoutIncome";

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

	it("should name the total revenue when it holds the interest income and the file lacks the interest expense", () => {
		const lines = {
			Revenue: 100,
			OperatingInterestIncome: 80,
			NoninterestIncome: 20,
			NoninterestExpense: 40,
			PretaxIncome: 30,
			IncomeTaxExpense: 6,
			NetIncome: 24,
		};
		const expectedResult = [
			["Total revenue", 100],
			["Noninterest expense", -40],
			["Other expenses", -30],
			["Income before tax", 30],
			["Income tax", -6],
			["Net income", 24],
		];

		const result = rowsOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should show the interest expense when the revenue is below zero and holds the interest income", () => {
		const lines = {
			Revenue: -120,
			OperatingInterestIncome: 80,
			OperatingInterestExpense: 30,
			NoninterestIncome: -200,
			PretaxIncome: -150,
			IncomeTaxExpense: 0,
			NetIncome: -150,
		};
		const expectedResult = [
			["Total revenue", -120],
			["Interest expense", -30],
			["Income before tax", -150],
			["Income tax", 0],
			["Net income", -150],
		];

		const result = rowsOf("bank", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should show no interest expense when an insurer files interest lines that match its revenue", () => {
		const lines = {
			Revenue: 100,
			OperatingInterestIncome: 100,
			OperatingInterestExpense: 30,
			BenefitsLossesAndExpenses: 80,
			PretaxIncome: 20,
			IncomeTaxExpense: 4,
			NetIncome: 16,
		};
		const expectedResult = [
			["Total revenue", 100],
			["Benefits, losses and expenses", -80],
			["Income before tax", 20],
			["Income tax", -4],
			["Net income", 16],
		];

		const result = rowsOf("insurer", lines);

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

	it("should name the costs with the tax when the file holds only the revenue and the net income", () => {
		const lines = { Revenue: 100, NetIncome: 16 };
		const expectedResult = [
			["Total revenue", 100],
			["Costs, income tax and other items", -84],
			["Net income", 16],
		];

		const result = rowsOf("insurer", lines);

		expect(result).toEqual(expectedResult);
	});

	it("should show no income before tax when the file lacks it and the income tax", () => {
		const lines = { Revenue: 100, NoninterestExpense: 60, NetIncome: 32 };
		const expectedResult = [
			["Net revenue", 100],
			["Noninterest expense", -60],
			["Costs, income tax and other items", -8],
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
