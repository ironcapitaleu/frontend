import { describe, expect, it } from "vitest";

import type { CompanyFile } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import {
	BRIDGE_COLOR,
	type BridgeRow,
	bridgeColor,
	type CashBridge,
	cashBridge,
} from "./cashBridge";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const microsoft = parseCompanyFile(goldCompanyFiles.MSFT);

/** The bridge of the latest fiscal year of `file`. */
function latestYear(file: CompanyFile): CashBridge | null {
	const { annual } = file.financials;
	return cashBridge(annual, "annual", annual.periods.length - 1);
}

/** The labels of every row of `bridge`, top to bottom. */
function labels(bridge: CashBridge | null): string[] {
	if (bridge === null) return [];
	return [
		...bridge.sections.flatMap(({ rows }) => rows),
		...bridge.closing,
	].map(({ label }) => label);
}

/** The amount of the row named `label`, or `null` when the bridge lacks it. */
function amountOf(bridge: CashBridge | null, label: string): number | null {
	const rows = [
		...(bridge?.sections.flatMap(({ rows }) => rows) ?? []),
		...(bridge?.closing ?? []),
	];
	return rows.find((row) => row.label === label)?.value ?? null;
}

/** `file` whose annual line `concept` holds no value in any year. */
function withoutLine(file: CompanyFile, concept: string): CompanyFile {
	const annual = file.financials.annual;
	return {
		...file,
		financials: {
			...file.financials,
			annual: {
				...annual,
				line: (other) =>
					other === concept
						? annual.periods.map(() => null)
						: annual.line(other),
			},
		},
	};
}

describe("cashBridge", () => {
	it("should run from net income to the net change in cash when the file reports every line", () => {
		const expectedResult = [
			"Net income",
			"Depreciation and amortization",
			"Share-based compensation",
			"Working capital and other",
			"Operating cash flow",
			"Capital expenditures",
			"Free cash flow",
			"Other investing",
			"Share repurchases",
			"Dividends paid",
			"Other financing",
			"Net change in cash",
		];

		const result = labels(latestYear(apple));

		expect(result).toEqual(expectedResult);
	});

	it("should end at the net change in cash of the file when the bridge adds every row", () => {
		const expectedResult = 371000000;

		const result = latestYear(apple)?.closing.at(-1)?.to;

		expect(result).toBe(expectedResult);
	});

	it("should start each step where the row before it ends when the rows are not totals", () => {
		const bridge = latestYear(apple);
		const rows = [
			...(bridge?.sections.flatMap(({ rows }) => rows) ?? []),
			...(bridge?.closing ?? []),
		];

		const expectedResult = rows.map(() => true);

		const result = rows.map(
			(row, index) =>
				row.total || index === 0 || row.from === rows[index - 1].to,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should hold the rest of operating cash flow in working capital and other when the parts do not add up to it", () => {
		const expectedResult = -14290000000;

		const result = amountOf(latestYear(apple), "Working capital and other");

		expect(result).toBe(expectedResult);
	});

	it("should equal the free cash flow of the file when it subtracts capital expenditures", () => {
		const expectedResult = apple.financials.annual.metrics.freeCashFlow.at(-1);

		const result = latestYear(apple)?.sections[1].rows[1].to;

		expect(result).toBe(expectedResult);
	});

	it("should hold the rest of financing cash flow in other financing when the file reports repurchases and dividends", () => {
		const expectedResult = -25335000000;

		const result = amountOf(latestYear(apple), "Other financing");

		expect(result).toBe(expectedResult);
	});

	it("should leave out depreciation when the file lacks the line", () => {
		const expectedResult = null;

		const result = amountOf(
			latestYear(microsoft),
			"Depreciation and amortization",
		);

		expect(result).toBe(expectedResult);
	});

	it("should add the exchange rate effect before the net change in cash when it is not zero", () => {
		const expectedResult = ["Exchange rate effect", "Net change in cash"];

		const result = latestYear(microsoft)?.closing.map(({ label }) => label);

		expect(result).toEqual(expectedResult);
	});

	it("should leave out free cash flow when the file lacks capital expenditures in the year", () => {
		const expectedResult = null;

		const result = amountOf(
			cashBridge(apple.financials.annual, "annual", 1),
			"Free cash flow",
		);

		expect(result).toBe(expectedResult);
	});

	it("should return null when the file lacks a roll-up", () => {
		const expectedResult = null;

		const result = latestYear(withoutLine(apple, "InvestingCashFlow"));

		expect(result).toBe(expectedResult);
	});

	it("should span zero and the highest running total when every bar sits above zero", () => {
		const { annual } = apple.financials;
		const at = (concept: string) => annual.line(concept).at(-1) ?? 0;

		const expectedResult = {
			low: 0,
			high:
				at("NetIncome") +
				at("DepreciationAmortization") +
				at("ShareBasedCompensation"),
		};

		const bridge = latestYear(apple);
		const result = { low: bridge?.low, high: bridge?.high };

		expect(result).toEqual(expectedResult);
	});

	it("should mark the bridge as derived when the quarter is a derived quarter", () => {
		const { quarterly } = apple.financials;

		const expectedResult = true;

		const result = cashBridge(
			quarterly,
			"quarterly",
			quarterly.periods.length - 1,
		)?.derived;

		expect(result).toBe(expectedResult);
	});

	it("should not mark the bridge as derived when the quarter is reported", () => {
		const { quarterly } = apple.financials;

		const expectedResult = false;

		const result = cashBridge(
			quarterly,
			"quarterly",
			quarterly.periods.length - 4,
		)?.derived;

		expect(result).toBe(expectedResult);
	});

	it("should mark the bridge as derived when only its capital expenditures are a derived quarter", () => {
		const { quarterly } = apple.financials;
		const block = {
			...quarterly,
			derived: (concept: string) =>
				concept === "CapitalExpenditures"
					? quarterly.derived(concept)
					: quarterly.periods.map(() => false),
		};

		const expectedResult = true;

		const result = cashBridge(
			block,
			"quarterly",
			quarterly.periods.length - 1,
		)?.derived;

		expect(result).toBe(expectedResult);
	});

	it("should never mark the bridge as derived when the view is annual", () => {
		const expectedResult = false;

		const result = latestYear(apple)?.derived;

		expect(result).toBe(expectedResult);
	});
});

describe("bridgeColor", () => {
	const step: BridgeRow = {
		key: "dividendsPaid",
		label: "Dividends paid",
		tone: "financing",
		total: false,
		value: -0,
		from: 10,
		to: 10,
	};

	it("should draw a step in the color of a total when it moves no cash", () => {
		const expectedResult = BRIDGE_COLOR.total;

		const result = bridgeColor(step);

		expect(result).toBe(expectedResult);
	});

	it("should draw a step in the outflow color when it takes cash away", () => {
		const expectedResult = BRIDGE_COLOR.outflow;

		const result = bridgeColor({ ...step, value: -5, to: 5 });

		expect(result).toBe(expectedResult);
	});

	it("should draw a step in the inflow color when it adds cash", () => {
		const expectedResult = BRIDGE_COLOR.inflow;

		const result = bridgeColor({ ...step, value: 5, to: 15 });

		expect(result).toBe(expectedResult);
	});

	it("should draw free cash flow in the primary color when the row is free cash flow", () => {
		const expectedResult = BRIDGE_COLOR.freeCashFlow;

		const result = bridgeColor({
			...step,
			tone: "freeCashFlow",
			total: true,
			value: 5,
			from: 0,
			to: 5,
		});

		expect(result).toBe(expectedResult);
	});
});
