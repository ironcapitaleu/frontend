import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { minimalMetrics } from "../../../test/fixtures/company/minimal-company-file";
import { provenanceCompanyFile } from "../../../test/fixtures/company/provenance-company-file";
import { bridgeRows, cashBridge } from "./cashBridge";
import { cashBridgeFigures } from "./cashBridgeFacts";
import { valueFacts } from "./valueFacts";

const END = "2026-07-31";

/** A company file whose only quarter holds `lines`, each with a made-up amount. */
function quarterOf(lines: Readonly<Record<string, number>>) {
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

/** The rows of the bridge of `lines`, as `cashBridgeFigures` returns them. */
function choicesOf(lines: Readonly<Record<string, number>>) {
	const { quarterly } = quarterOf(lines).financials;
	return cashBridgeFigures(quarterly, "quarterly", quarterly.periods);
}

/** The view of the row `key` in the bridge of `lines`. */
function rowFacts(lines: Readonly<Record<string, number>>, key: string) {
	const figure = choicesOf(lines).figures.find((one) => one.key === key);
	if (figure === undefined) throw new Error(`The bridge has no row ${key}`);
	const facts = valueFacts(quarterOf(lines), [], "quarterly", figure, END);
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

const ROLL_UPS = {
	NetIncome: 50,
	OperatingCashFlow: 100,
	InvestingCashFlow: -40,
	FinancingCashFlow: -30,
};

describe("cashBridgeFigures", () => {
	it("should name only the rows that the bridge draws", () => {
		const expectedResult = [
			"Net income",
			"Working capital and other",
			"Operating cash flow",
			"All other investing",
			"All other financing",
			"Net change in cash",
		];

		const result = choicesOf(ROLL_UPS).names.map(({ label }) => label);

		expect(result).toEqual(expectedResult);
	});

	it("should leave a period out when the bridge lacks a line that it needs", () => {
		const lines = { NetIncome: 50, OperatingCashFlow: 100 };

		const expectedResult = { figures: [], names: [], periods: [] };

		const result = choicesOf(lines);

		expect(result).toEqual(expectedResult);
	});

	it("should add back the lines that the bridge draws when a row holds the rest of a total", () => {
		const lines = { ...ROLL_UPS, ShareRepurchases: 20, DividendsPaid: 5 };

		const expectedResult = {
			value: "−$5",
			lines: [
				["+", "Financing cash flow", "−$30"],
				["+", "Share repurchases", "$20"],
				["+", "Dividends paid", "$5"],
			],
			notes: undefined,
		};

		const result = rowFacts(lines, "otherFinancing");

		expect(result).toEqual(expectedResult);
	});

	it("should say that the rest can still hold a line when the line has no value", () => {
		const lines = { ...ROLL_UPS, DepreciationAmortization: 15 };

		const expectedResult = {
			value: "$35",
			lines: [
				["+", "Operating cash flow", "$100"],
				["−", "Net income", "$50"],
				["−", "Depreciation and amortization", "$15"],
			],
			notes: [
				'Our data lacks a value for these lines, so the result can still hold them or a part of them: "Share-based compensation".',
			],
		};

		const result = rowFacts(lines, "workingCapital");

		expect(result).toEqual(expectedResult);
	});

	it("should say that the net change leaves out the exchange rate effect when it has no value", () => {
		const expectedResult = {
			value: "$30",
			lines: [
				["+", "Operating cash flow", "$100"],
				["+", "Investing cash flow", "−$40"],
				["+", "Financing cash flow", "−$30"],
			],
			notes: [
				'Our data lacks a value for these lines, so the result leaves them out: "Exchange rate effect".',
			],
		};

		const result = rowFacts(ROLL_UPS, "netChange");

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
			const views: readonly PeriodView[] = ["annual", "quarterly"];
			const bridges = views.flatMap((view) => {
				const block = file.financials[view];
				const { figures } = cashBridgeFigures(block, view, block.periods);
				return block.periods.flatMap(({ endsOn }, index) => {
					const bridge = cashBridge(block, view, index);
					return bridge === null ? [] : [{ view, figures, endsOn, bridge }];
				});
			});

			const expectedResult = { hasRows: true, mismatches: [] };

			const rows = bridges.flatMap(({ view, figures, endsOn, bridge }) =>
				bridgeRows(bridge).map(({ key, value }) => {
					const figure = figures.find((one) => one.key === key);
					const facts =
						figure && valueFacts(file, [], view, figure, endsOn)?.value;
					const shown = Number(
						facts?.replace("−", "-").replace(/[$,]/g, "") ?? Number.NaN,
					);
					return {
						name: `${key}, ${view} ${endsOn}`,
						matches: Math.abs(shown - value) < 0.01,
					};
				}),
			);
			const result = {
				hasRows: rows.length > 0,
				mismatches: rows
					.filter(({ matches }) => !matches)
					.map(({ name }) => name),
			};

			expect(result).toEqual(expectedResult);
		},
	);
});
