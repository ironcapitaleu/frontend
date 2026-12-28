import { describe, expect, it } from "vitest";

import type { CompanyFile } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import {
	BRIDGE_BOUND,
	BRIDGE_COLOR,
	type BridgeRow,
	barSpan,
	bridgeAxis,
	bridgeColor,
	bridgeRows,
	type Bridge,
	cashBridge,
	cutEnds,
	placeOnAxis,
	withRoom,
} from "./cashBridge";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const microsoft = parseCompanyFile(goldCompanyFiles.MSFT);
const meta = parseCompanyFile(goldCompanyFiles.META);
const nvidia = parseCompanyFile(goldCompanyFiles.NVDA);
const amazon = parseCompanyFile(goldCompanyFiles.AMZN);

/** The bridge of the fiscal year of `file` that ends on `endsOn`. */
function yearEnding(file: CompanyFile, endsOn: string): Bridge | null {
	const { annual } = file.financials;
	const index = annual.periods.findIndex((period) => period.endsOn === endsOn);
	return cashBridge(annual, "annual", index);
}

/** The bridge of the fiscal quarter of `file` that ends on `endsOn`. */
function quarterEnding(file: CompanyFile, endsOn: string): Bridge | null {
	const { quarterly } = file.financials;
	const index = quarterly.periods.findIndex(
		(period) => period.endsOn === endsOn,
	);
	return cashBridge(quarterly, "quarterly", index);
}

/** The row of `bridge` named `label`. Throws when the bridge lacks it. */
function rowOf(bridge: Bridge | null, label: string): BridgeRow {
	const row = bridge && bridgeRows(bridge).find((one) => one.label === label);
	if (!row) throw new Error(`The bridge has no row ${label}`);
	return row;
}

/** `bridge`, which must exist. Throws when the file lacks a line of it. */
function present(bridge: Bridge | null): Bridge {
	if (bridge === null) throw new Error("The bridge is null");
	return bridge;
}

/** The bridge of the latest fiscal year of `file`. */
function latestYear(file: CompanyFile): Bridge | null {
	const { annual } = file.financials;
	return cashBridge(annual, "annual", annual.periods.length - 1);
}

/** The labels of every row of `bridge`, top to bottom. */
function labels(bridge: Bridge | null): string[] {
	if (bridge === null) return [];
	return [
		...bridge.sections.flatMap(({ rows }) => rows),
		...bridge.closing,
	].map(({ label }) => label);
}

/** The amount of the row named `label`, or `null` when the bridge lacks it. */
function amountOf(bridge: Bridge | null, label: string): number | null {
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
			"All other investing",
			"Share repurchases",
			"Dividends paid",
			"All other financing",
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

		const result = amountOf(latestYear(apple), "All other financing");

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
		fromZero: false,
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
			fromZero: true,
			value: 5,
			from: 0,
			to: 5,
		});

		expect(result).toBe(expectedResult);
	});
});

describe("bridgeAxis", () => {
	it("should keep the span of the bars when no bar passes the bound", () => {
		const bridge = present(latestYear(apple));
		const expectedResult = { low: bridge.low, high: bridge.high };

		const result = bridgeAxis(bridge);

		expect(result).toEqual(expectedResult);
	});

	it("should reach to the lowest running total of −$17.8B when Meta's FY2025 bridge falls below zero", () => {
		const bridge = present(yearEnding(meta, "2025-12-31"));
		const expectedResult = -17_775_000_000;

		const result = bridgeAxis(bridge).low;

		expect(result).toBe(expectedResult);
	});

	it("should end at twice the operating cash flow when a step passes the high bound", () => {
		const bridge = present(yearEnding(nvidia, "2023-01-29"));
		const expectedResult = 2 * 5_641_000_000;

		const result = bridgeAxis(bridge).high;

		expect(result).toBe(expectedResult);
	});

	it("should end at minus twice the operating cash flow when a step passes the low bound", () => {
		const bridge = present(quarterEnding(amazon, "2017-09-30"));
		const expectedResult = -2 * 3_777_000_000;

		const result = bridgeAxis(bridge).low;

		expect(result).toBe(expectedResult);
	});

	it("should not count a step as a bar from zero when the step starts at zero", () => {
		const start: BridgeRow = {
			key: "netIncome",
			label: "Net income",
			tone: "operating",
			total: false,
			fromZero: true,
			value: 5,
			from: 0,
			to: 5,
		};
		const step: BridgeRow = {
			...start,
			key: "workingCapital",
			label: "Working capital",
			fromZero: false,
			value: 40,
			from: 0,
			to: 40,
		};
		const bridge: Bridge = {
			period: apple.financials.annual.periods[0],
			derived: false,
			sections: [],
			closing: [start, step],
			low: 0,
			high: 40,
		};
		const expectedResult = 5 * BRIDGE_BOUND;

		const result = bridgeAxis(bridge).high;

		expect(result).toBe(expectedResult);
	});

	it("should keep the span of the bars when every bar from zero is zero", () => {
		const zero: BridgeRow = {
			key: "netChange",
			label: "Net change in cash",
			tone: "netChange",
			total: true,
			fromZero: true,
			value: 0,
			from: 0,
			to: 0,
		};
		const step: BridgeRow = {
			...zero,
			key: "step",
			total: false,
			fromZero: false,
			from: 0,
			to: 0,
		};
		const bridge: Bridge = {
			period: apple.financials.annual.periods[0],
			derived: false,
			sections: [],
			closing: [step, zero],
			low: -3,
			high: 5,
		};
		const expectedResult = { low: -3, high: 5 };

		const result = bridgeAxis(bridge);

		expect(result).toEqual(expectedResult);
	});
});

describe("barSpan", () => {
	it("should keep the bar inside its cell when both ends lie past the high bound", () => {
		const row = rowOf(latestYear(apple), "Depreciation and amortization");
		const expectedResult = { left: 99.5, width: 0.5 };

		const result = barSpan(row, { low: 0, high: row.from - 1 });

		expect(result).toEqual(expectedResult);
	});

	it("should start the bar at its lower end when the bar lies inside the axis", () => {
		const row = rowOf(latestYear(apple), "Net income");
		const expectedResult = 0;

		const result = barSpan(row, { low: 0, high: row.to * 2 }).left;

		expect(result).toBe(expectedResult);
	});
});

describe("a small bar below zero", () => {
	it("should end at the zero line when it is narrower than the least width", () => {
		const axis = { low: -100, high: 100 };
		const expectedResult = { left: 49.5, width: 0.5 };

		const result = barSpan({ from: 0, to: -0.01 }, axis);

		expect(result).toEqual(expectedResult);
	});

	it("should end at the zero line when it is the only value below zero", () => {
		const axis = withRoom({ low: -1, high: 1_000_000 });
		const expectedResult = placeOnAxis(0, axis);

		const { left, width } = barSpan({ from: 0, to: -1 }, axis);
		const result = left + width;

		expect(result).toBeCloseTo(expectedResult);
	});
});

describe("a small step near zero", () => {
	it("should start at the zero line when it falls toward zero from above", () => {
		const expectedResult = { left: 50, width: 0.5 };

		const result = barSpan({ from: 0.4, to: 0.2 }, { low: -100, high: 100 });

		expect(result).toEqual(expectedResult);
	});

	it("should end at the zero line when it rises toward zero from below", () => {
		const expectedResult = { left: 49.5, width: 0.5 };

		const result = barSpan({ from: -0.4, to: -0.2 }, { low: -100, high: 100 });

		expect(result).toEqual(expectedResult);
	});
});

describe("withRoom", () => {
	it("should keep the axis when each side has the room", () => {
		const expectedResult = { low: -10, high: 100 };

		const result = withRoom({ low: -10, high: 100 });

		expect(result).toEqual(expectedResult);
	});

	it("should add no room below zero when no value is below zero", () => {
		const expectedResult = { low: 0, high: 100 };

		const result = withRoom({ low: 0, high: 100 });

		expect(result).toEqual(expectedResult);
	});
});

describe("cutEnds", () => {
	it("should cut the high end of a step when it passes the bound", () => {
		const bridge = present(yearEnding(nvidia, "2023-01-29"));
		const expectedResult = { low: false, high: true };

		const result = cutEnds(
			rowOf(bridge, "All other investing"),
			bridgeAxis(bridge),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should cut the low end of a step when it passes the low bound", () => {
		const row = rowOf(latestYear(apple), "Share repurchases");
		const expectedResult = { low: true, high: false };

		const result = cutEnds(row, { low: row.to + 1, high: row.from });

		expect(result).toEqual(expectedResult);
	});

	it("should cut only the high end when both ends of a step lie past the high bound", () => {
		const row = rowOf(latestYear(apple), "Depreciation and amortization");
		const expectedResult = { low: false, high: true };

		const result = cutEnds(row, { low: 0, high: row.from - 1 });

		expect(result).toEqual(expectedResult);
	});

	it("should cut no end of a bar when the bar lies inside the axis", () => {
		const bridge = present(latestYear(apple));
		const expectedResult = { low: false, high: false };

		const result = cutEnds(rowOf(bridge, "Net income"), bridgeAxis(bridge));

		expect(result).toEqual(expectedResult);
	});
});
