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

/** Compares each row of each bridge of `file` with its view. */
function compared(file: CompanyFile) {
	const views: readonly PeriodView[] = ["annual", "quarterly"];
	const rows = views.flatMap((view) => {
		const block = file.financials[view];
		const { figureAt } = incomeBridgeFigures({
			block,
			rows: ROWS,
			view,
			periods: block.periods,
		});
		return block.periods.flatMap(({ endsOn }, index) => {
			const bridge = incomeBridge(block, view, index);
			return (bridge === null ? [] : bridgeRows(bridge)).map(
				({ key, value }) => {
					const figure = figureAt(key, endsOn);
					const facts = figure && valueFacts(file, [], view, figure, endsOn);
					const shown = Number(
						facts?.value.replace("−", "-").replace(/[$,]/g, "") ?? Number.NaN,
					);
					return {
						name: `${key}, ${view} ${endsOn}`,
						matches: Math.abs(shown - value) < 0.01,
					};
				},
			);
		});
	});
	return {
		hasRows: rows.length > 0,
		mismatches: rows.filter(({ matches }) => !matches).map(({ name }) => name),
	};
}

/** Each file that lacks some of the lines of `lines`, but has the revenue and the net income. */
function withGaps(lines: Lines): CompanyFile[] {
	const optional = Object.keys(lines).filter(
		(line) => line !== "Revenue" && line !== "NetIncome",
	);
	return Array.from({ length: 2 ** optional.length }, (_, mask) =>
		quarterOf(
			Object.fromEntries(
				Object.entries(lines).filter(
					([line]) =>
						!optional.includes(line) ||
						Math.floor(mask / 2 ** optional.indexOf(line)) % 2 === 1,
				),
			),
		),
	);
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
	it("should subtract the lines from the gross profit when a row holds the other operating expenses", () => {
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

	it("should name the R&D as a gap when the other operating expenses can hold it", () => {
		const { ResearchDevelopment: _, ...lines } = INCOME;

		const expectedResult = [
			'Our data lacks a value for these lines, so the result can still hold them or a part of them: "Research and development".',
		];

		const result = rowFacts(lines, "SellingGeneralAdmin")?.notes;

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["AAPL", goldCompanyFiles.AAPL],
		["MSFT", goldCompanyFiles.MSFT],
		["META", goldCompanyFiles.META],
		["NVDA", goldCompanyFiles.NVDA],
		["AMZN", goldCompanyFiles.AMZN],
	])(
		"should show the value of each row of each bridge when the company is %s",
		(_, json) => {
			const file = parseCompanyFile(json);

			const expectedResult = { hasRows: true, mismatches: [] };

			const result = compared(file);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should show the value of each row when a company lacks any of its lines", () => {
		const files = withGaps(INCOME);

		const expectedResult: readonly string[] = [];

		const result = files.flatMap((file) => compared(file).mismatches);

		expect(result).toEqual(expectedResult);
	});
});
