import { describe, expect, it } from "vitest";

import type { CompanyFile } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { statementLayouts } from "../../../test/fixtures/company/gold-statement-layouts";
import { minimalMetrics } from "../../../test/fixtures/company/minimal-company-file";
import { provenanceCompanyFile } from "../../../test/fixtures/company/provenance-company-file";
import { bridgeRows } from "./cashBridge";
import { incomeBridgeFigures } from "./incomeBridgeFacts";
import { incomeBridge } from "./incomeCards";
import { valueFacts } from "./valueFacts";

const END = "2026-07-31";
const ROWS = statementLayouts.industrial.income;

type Lines = Readonly<Record<string, number>>;

/** A company file whose only quarter holds `lines`, each with a made-up amount. */
function quarterOf(lines: Lines): CompanyFile {
	const file = provenanceCompanyFile();
	const quarterly = {
		period_ends: [END],
		lines: Object.fromEntries(
			Object.entries(lines).map(([line, value]) => [line, [value]]),
		),
		derived: {},
		metrics: minimalMetrics(1),
	};
	return parseCompanyFile({
		...file,
		financials: { ...file.financials, quarterly },
	});
}

/** The view of the row `key` in the bridge of `lines`. */
function rowFacts(lines: Lines, key: string) {
	const file = quarterOf(lines);
	const { quarterly } = file.financials;
	const { figureAt } = incomeBridgeFigures({
		block: quarterly,
		rows: ROWS,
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
function compared(file: CompanyFile) {
	const views: readonly PeriodView[] = ["annual", "quarterly"];
	const rows = views.flatMap((view) => {
		const block = file.financials[view];
		const { periods } = block;
		const choices = { block, rows: ROWS, view, periods };
		const { figureAt } = incomeBridgeFigures(choices);
		return periods.flatMap(({ endsOn }, index) => {
			const bridge = incomeBridge(block, view, index);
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
		.map(quarterOf);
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

	it("should give no other items when the bridge computes the pretax income from the net income", () => {
		const { PretaxIncome: _, ...lines } = INCOME;

		const expectedResult = null;

		const result = rowFacts(lines, "otherNetIncome");

		expect(result).toBe(expectedResult);
	});

	it.each(["AAPL", "MSFT", "META", "NVDA", "AMZN"] as const)(
		"should show the value of each row of each bridge when the company is %s",
		(ticker) => {
			const file = parseCompanyFile(goldCompanyFiles[ticker]);

			const expectedResult = { hasRows: true, mismatches: [] };

			const result = compared(file);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should show the value of each row when a company lacks any of its lines", () => {
		const files = withGaps(INCOME, Object.keys(INCOME).slice(1, -1));

		const expectedResult: readonly string[] = [];

		const result = files.flatMap((file) => compared(file).mismatches);

		expect(result).toEqual(expectedResult);
	});
});
