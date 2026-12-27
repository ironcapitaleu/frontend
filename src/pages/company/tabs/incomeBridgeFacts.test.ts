import { describe, expect, it } from "vitest";

import type { CompanyFile } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { statementLayouts } from "../../../test/fixtures/company/gold-statement-layouts";
import { minimalMetrics } from "../../../test/fixtures/company/minimal-company-file";
import { provenanceCompanyFile } from "../../../test/fixtures/company/provenance-company-file";
import {
	jpmorganCompanyFile,
	travelersCompanyFile,
} from "../../../test/fixtures/company/template-company-files";
import { bridgeRows } from "./cashBridge";
import { incomeBridgeFigures } from "./incomeBridgeFacts";
import { incomeBridge } from "./incomeCards";
import { layoutBridge } from "./layoutIncome";
import { valueFacts } from "./valueFacts";

const END = "2026-07-31";

type Template = "bank" | "insurer" | "industrial";
type Lines = Readonly<Record<string, number>>;

/** A company file with one quarter for each of `quarters`, oldest first. All hold the same lines, each with a made-up amount. */
function quartersOf(...quarters: readonly Lines[]): CompanyFile {
	const file = provenanceCompanyFile();
	const quarterly = {
		period_ends: ["2026-04-30", END].slice(-quarters.length),
		lines: Object.fromEntries(
			Object.keys(quarters[0]).map((line) => [
				line,
				quarters.map((one) => one[line]),
			]),
		),
		derived: {},
		metrics: minimalMetrics(quarters.length),
	};
	return parseCompanyFile({
		...file,
		financials: { ...file.financials, quarterly },
	});
}

/** The layout of `template`, and whether its bridge follows it. */
function layoutOf(template: Template) {
	const rows = statementLayouts[template].income;
	return { rows, followsLayout: template !== "industrial" };
}

/** The view of the row `key` in the bridge of `lines`. */
function rowFacts(
	lines: Lines,
	key: string,
	template: Template = "industrial",
) {
	const file = quartersOf(lines);
	const { quarterly } = file.financials;
	const { figureAt } = incomeBridgeFigures({
		block: quarterly,
		...layoutOf(template),
		view: "quarterly",
		periods: quarterly.periods,
	});
	const figure = figureAt(key, END);
	const facts = figure && valueFacts(file, [], "quarterly", figure, END);
	return (
		facts && {
			value: facts.value,
			lines: facts.parts.map(({ operator, name, value }) => [
				operator,
				name,
				value,
			]),
			notes: facts.notes,
		}
	);
}

/** Counts the rows of each bridge of `file`, and names the rows whose view has another value. */
function compared(file: CompanyFile, template: Template) {
	const layout = layoutOf(template);
	const views: readonly PeriodView[] = ["annual", "quarterly"];
	const rows = views.flatMap((view) => {
		const block = file.financials[view];
		const { periods } = block;
		const choices = { block, ...layout, view, periods };
		const { figureAt } = incomeBridgeFigures(choices);
		return periods.flatMap(({ endsOn }, index) => {
			const bridge = layout.followsLayout
				? layoutBridge(block, layout.rows, view, index)
				: incomeBridge(block, view, index);
			return (bridge === null ? [] : bridgeRows(bridge)).map((row) => {
				const figure = figureAt(row.key, endsOn);
				const facts = figure && valueFacts(file, [], view, figure, endsOn);
				const shown = facts?.value.replace("−", "-").replace(/[$,]/g, "");
				const isSame = Math.abs(Number(shown) - row.value) < 0.01;
				return isSame ? null : `${row.key}, ${view} ${endsOn}`;
			});
		});
	});
	return {
		hasRows: rows.length > 0,
		mismatches: rows.filter((row) => row !== null),
	};
}

/** Each file that lacks some of the `optional` lines of `lines`, and the file that lacks none. */
function withGaps(lines: Lines, optional: readonly string[]): CompanyFile[] {
	return optional
		.reduce<Lines[]>(
			(all, line) =>
				all.flatMap((one) => {
					const { [line]: _, ...others } = one;
					return [one, others];
				}),
			[lines],
		)
		.map((one) => quartersOf(one));
}

const INCOME = {
	Revenue: 1000,
	CostOfRevenue: 400,
	GrossProfit: 600,
	ResearchDevelopment: 100,
	OperatingIncome: 300,
	PretaxIncome: 320,
	IncomeTaxExpense: 70,
	NetIncome: 245,
};

const BANK = {
	Revenue: 1000,
	OperatingInterestIncome: 900,
	OperatingInterestExpense: 350,
	NoninterestIncome: 100,
	ProvisionForCreditLosses: 50,
	NoninterestExpense: 300,
	PretaxIncome: 290,
	IncomeTaxExpense: 60,
	NetIncome: 225,
};

const INSURER = {
	Revenue: 1000,
	BenefitsLossesAndExpenses: 800,
	PolicyholderBenefitsAndClaims: 600,
	PolicyAcquisitionCostAmortization: 150,
	InterestCreditedToPolicyholders: 20,
	PretaxIncome: 210,
	IncomeTaxExpense: 40,
	NetIncome: 165,
};

describe("incomeBridgeFigures", () => {
	it("should subtract the gross profit from the operating income and the R&D when a row holds the other operating expenses", () => {
		const expectedResult = {
			value: "−$200",
			lines: [
				["+", "Operating income", "$300"],
				["+", "Research and development", "$100"],
				["−", "Gross profit", "$600"],
			],
			notes: undefined,
		};

		const result = rowFacts(INCOME, "SellingGeneralAdmin");

		expect(result).toEqual(expectedResult);
	});

	it.each([
		[
			"SellingGeneralAdmin",
			{ GrossProfit: 600, OperatingIncome: 300 },
			'"Research and development"',
		],
		[
			"otherNetIncome",
			{},
			'"Cost of revenue", "Research and development", "Operating expenses", "Income before tax", "Income tax"',
		],
	])(
		"should name each line without a value when the row %s can hold it",
		(key, lines, names) => {
			const expectedResult = [
				`Our data lacks a value for these lines, so the result can still hold them or a part of them: ${names}.`,
			];

			const result = rowFacts({ Revenue: 1000, ...lines, NetIncome: 245 }, key);

			expect(result?.notes).toEqual(expectedResult);
		},
	);

	it("should show other items of zero when the bridge leaves out their row", () => {
		const lines = { ...INCOME, NetIncome: 250 };

		const expectedResult = "$0";

		const result = rowFacts(lines, "otherNetIncome")?.value;

		expect(result).toBe(expectedResult);
	});

	it("should give no other items when their lines cancel out", () => {
		const { PretaxIncome: _, ...lines } = INCOME;

		const expectedResult = null;

		const result = rowFacts(lines, "otherNetIncome");

		expect(result).toBe(expectedResult);
	});

	it("should take the interest expense off when the revenue of a bank holds the interest income", () => {
		const expectedResult = {
			value: "−$10",
			lines: [
				["+", "Income before tax", "$290"],
				["+", "Interest expense", "$350"],
				["+", "Provision for credit losses", "$50"],
				["+", "Noninterest expense", "$300"],
				["−", "Total revenue", "$1,000"],
			],
			notes: undefined,
		};

		const result = rowFacts(BANK, "otherPretaxIncome", "bank");

		expect(result).toEqual(expectedResult);
	});

	it("should name the costs, the pretax income, and the tax when a bank files none of them", () => {
		const lines = { Revenue: 1000, NetIncome: 225 };

		const expectedResult = [
			'Our data lacks a value for these lines, so the result can still hold them or a part of them: "Provision for credit losses", "Noninterest expense", "Income before tax", "Income tax".',
		];

		const result = rowFacts(lines, "otherNetIncome", "bank")?.notes;

		expect(result).toEqual(expectedResult);
	});

	it.each<[string, Lines, Template, string]>([
		[
			"a bank files no interest expense",
			{
				Revenue: 1000,
				OperatingInterestIncome: 900,
				NoninterestIncome: 100,
				ProvisionForCreditLosses: 50,
				NoninterestExpense: 300,
				PretaxIncome: 290,
				NetIncome: 225,
			},
			"bank",
			'"Interest expense"',
		],
		[
			"an insurer files only some parts of its costs",
			{
				Revenue: 1000,
				PolicyholderBenefitsAndClaims: 600,
				PretaxIncome: 210,
				NetIncome: 165,
			},
			"insurer",
			'"Amortization of policy acquisition costs", "Interest credited to policyholders"',
		],
		[
			"an insurer files each part of its costs, but no total",
			{
				Revenue: 1000,
				PolicyholderBenefitsAndClaims: 600,
				PolicyAcquisitionCostAmortization: 150,
				InterestCreditedToPolicyholders: 20,
				PretaxIncome: 210,
				NetIncome: 165,
			},
			"insurer",
			'"Benefits, losses and expenses"',
		],
	])(
		"should name the missing costs of other income when %s",
		(_, lines, template, names) => {
			const expectedResult = [
				`Our data lacks a value for these lines, so the result can still hold them or a part of them: ${names}.`,
			];

			const result = rowFacts(lines, "otherPretaxIncome", template)?.notes;

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		["a zero", { ...BANK, PretaxIncome: 300 }, "$0"],
		["no value", { Revenue: 1000, NetIncome: 225 }, undefined],
	])(
		"should give other income of a bank %s when the bridge leaves out its row",
		(_, lines, expectedResult) => {
			const result = rowFacts(lines, "otherPretaxIncome", "bank")?.value;

			expect(result).toBe(expectedResult);
		},
	);

	it("should give a row one name when its label differs between periods", () => {
		const { quarterly } = quartersOf(BANK, {
			...BANK,
			PretaxIncome: 310,
		}).financials;

		const expectedResult = {
			key: "otherPretaxIncome",
			label: "Other income and expenses",
		};

		const result = incomeBridgeFigures({
			block: quarterly,
			...layoutOf("bank"),
			view: "quarterly",
			periods: quarterly.periods,
		}).names;

		expect(result).toContainEqual(expectedResult);
	});

	it("should give a row the label of its period when the label differs between periods", () => {
		const { quarterly } = quartersOf(BANK, {
			...BANK,
			PretaxIncome: 310,
		}).financials;
		const { figureAt } = incomeBridgeFigures({
			block: quarterly,
			...layoutOf("bank"),
			view: "quarterly",
			periods: quarterly.periods,
		});

		const expectedResult = ["Other expenses", "Other income"];

		const result = quarterly.periods.map(
			({ endsOn }) => figureAt("otherPretaxIncome", endsOn)?.label,
		);

		expect(result).toEqual(expectedResult);
	});

	it.each<[string, unknown, Template]>([
		["AAPL", goldCompanyFiles.AAPL, "industrial"],
		["MSFT", goldCompanyFiles.MSFT, "industrial"],
		["META", goldCompanyFiles.META, "industrial"],
		["NVDA", goldCompanyFiles.NVDA, "industrial"],
		["AMZN", goldCompanyFiles.AMZN, "industrial"],
		["JPM", jpmorganCompanyFile, "bank"],
		["TRV", travelersCompanyFile, "insurer"],
	])(
		"should show the value of each row of each bridge when the company is %s",
		(_, json, template) => {
			const file = parseCompanyFile(json);

			const expectedResult = { hasRows: true, mismatches: [] };

			const result = compared(file, template);

			expect(result).toEqual(expectedResult);
		},
	);

	it.each<[string, Lines, Template]>([
		["a company", INCOME, "industrial"],
		["a bank", BANK, "bank"],
		["an insurer", INSURER, "insurer"],
	])(
		"should show the value of each row when %s lacks any of its lines",
		(_, lines, template) => {
			const files = withGaps(lines, Object.keys(lines).slice(1, -1));

			const expectedResult: readonly string[] = [];

			const result = files.flatMap(
				(file) => compared(file, template).mismatches,
			);

			expect(result).toEqual(expectedResult);
		},
	);
});
