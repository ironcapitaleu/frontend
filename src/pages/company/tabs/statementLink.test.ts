import { describe, expect, it } from "vitest";

import type { ChartSeriesProps } from "../../../components/company/ChartCard";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { statementLayouts } from "../../../test/fixtures/company/gold-statement-layouts";
import { bridgeRows, cashBridge } from "./cashBridge";
import {
	BRIDGE_ROWS,
	DEFAULT_TICKS,
	defaultTicks,
	isChartable,
	pinnedTotals,
	tickedChart,
	tickedRows,
	toggleTick,
	togglePin,
} from "./statementLink";
import {
	allNodes,
	presentNodes,
	statementColumns,
	statementTree,
	TTM,
} from "./statementTree";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const microsoft = parseCompanyFile(goldCompanyFiles.MSFT);
const columns = statementColumns(microsoft, "income", "annual");
const income = statementTree("income", statementLayouts.industrial);
const nodes = presentNodes(income, columns);

const identity = (value: number) => String(value);

/** Two series over three periods, oldest first. */
const DATA: ChartSeriesProps = {
	periods: [
		{ label: "FY2024", end: "2024-06-30" },
		{ label: "FY2025", end: "2025-06-30" },
		{ label: "FY2026", end: "2026-06-30" },
	],
	series: [
		{
			key: "Revenue",
			name: "Total revenue",
			points: [{ value: 10 }, { value: 12 }, { value: 15 }],
			format: identity,
		},
		{
			key: "NetIncome",
			name: "Net income",
			points: [{ value: 3 }, { value: null }, { value: 4 }],
			format: identity,
		},
	],
};

describe("toggleTick", () => {
	const slotsOf = (keys: readonly string[]) =>
		new Map(keys.map((key, slot) => [key, slot]));

	it("should remove the row when the row has a slot", () => {
		const expectedResult = ["Revenue", "NetIncome"];

		const result = toggleTick(
			DEFAULT_TICKS.income,
			"OperatingIncome",
			slotsOf(DEFAULT_TICKS.income),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should add the row when a slot is free", () => {
		const expectedResult = ["Revenue", "GrossProfit"];

		const result = toggleTick(["Revenue"], "GrossProfit", slotsOf(["Revenue"]));

		expect(result).toEqual(expectedResult);
	});

	it("should keep the ticks when every slot is taken", () => {
		const expectedResult = DEFAULT_TICKS.income;

		const result = toggleTick(
			DEFAULT_TICKS.income,
			"GrossProfit",
			slotsOf(DEFAULT_TICKS.income),
		);

		expect(result).toBe(expectedResult);
	});

	it("should keep the ticks when the reader clicks a ticked row that has no slot", () => {
		const ticks = ["Revenue", "GrossProfit", "OperatingIncome", "NetIncome"];
		const expectedResult = ticks;

		const result = toggleTick(
			ticks,
			"NetIncome",
			slotsOf(["Revenue", "GrossProfit", "OperatingIncome"]),
		);

		expect(result).toBe(expectedResult);
	});
});

describe("togglePin", () => {
	it("should pin the period alone when the click is plain", () => {
		const expectedResult = ["2026-06-30"];

		const result = togglePin(["2024-06-30", "2025-06-30"], "2026-06-30", false);

		expect(result).toEqual(expectedResult);
	});

	it("should clear the pin when a plain click hits the only pinned period", () => {
		const expectedResult: string[] = [];

		const result = togglePin(["2026-06-30"], "2026-06-30", false);

		expect(result).toEqual(expectedResult);
	});

	it("should add the period when the click is additive", () => {
		const expectedResult = ["2024-06-30", "2026-06-30"];

		const result = togglePin(["2024-06-30"], "2026-06-30", true);

		expect(result).toEqual(expectedResult);
	});

	it("should remove the period when an additive click hits a pinned period", () => {
		const expectedResult = ["2024-06-30"];

		const result = togglePin(["2024-06-30", "2026-06-30"], "2026-06-30", true);

		expect(result).toEqual(expectedResult);
	});
});

describe("isChartable", () => {
	it("should take a tick when the row is a key total", () => {
		const expectedResult = true;

		const result = isChartable("key");

		expect(result).toBe(expectedResult);
	});

	it("should take no tick when the row is a margin", () => {
		const expectedResult = false;

		const result = isChartable("margin");

		expect(result).toBe(expectedResult);
	});
});

describe("tickedRows", () => {
	it("should give the slots in the order of the table when the rows were ticked in another order", () => {
		const expectedResult = [
			{ key: "Revenue", slot: 0 },
			{ key: "GrossProfit", slot: 1 },
			{ key: "NetIncome", slot: 2 },
		];

		const result = tickedRows(nodes, [
			"NetIncome",
			"GrossProfit",
			"Revenue",
		]).map(({ node, slot }) => ({ key: node.key, slot }));

		expect(result).toEqual(expectedResult);
	});

	it("should give no slot to a ticked key when the table lacks its row", () => {
		const expectedResult = [
			{ key: "Revenue", slot: 0 },
			{ key: "NetIncome", slot: 1 },
		];

		const result = tickedRows(nodes, ["Revenue", "Gone", "NetIncome"]).map(
			({ node, slot }) => ({ key: node.key, slot }),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should chart the first three rows of the table when more rows are ticked", () => {
		const expectedResult = ["Revenue", "GrossProfit", "OperatingIncome"];

		const result = tickedRows(nodes, [
			"NetIncome",
			"OperatingIncome",
			"GrossProfit",
			"Revenue",
		]).map(({ node }) => node.key);

		expect(result).toEqual(expectedResult);
	});

	it("should find a row under a total when the total is closed", () => {
		const expectedResult = ["ResearchDevelopment"];

		const result = tickedRows(nodes, ["ResearchDevelopment"]).map(
			({ node }) => node.key,
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("tickedChart", () => {
	it("should mark a value derived when the table marks its cell derived", () => {
		const quarters = statementColumns(apple, "income", "quarterly");
		const expectedResult = true;

		const result = tickedChart(
			tickedRows(presentNodes(income, quarters), DEFAULT_TICKS.income),
			quarters,
			identity,
		).series[0].points.some(({ derived }) => derived === true);

		expect(result).toBe(expectedResult);
	});

	it("should leave the TTM column off when the table shows one", () => {
		const expectedResult = false;

		const result = tickedChart(
			tickedRows(nodes, DEFAULT_TICKS.income),
			columns,
			identity,
		).periods.some(({ end }) => end === TTM);

		expect(result).toBe(expectedResult);
	});

	it("should name each series by its row when rows are ticked", () => {
		const expectedResult = ["Total revenue", "Operating income", "Net income"];

		const result = tickedChart(
			tickedRows(nodes, DEFAULT_TICKS.income),
			columns,
			identity,
		).series.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});
});

describe("pinnedTotals", () => {
	it("should give no totals when one period is pinned", () => {
		const expectedResult: unknown[] = [];

		const result = pinnedTotals(DATA, ["2026-06-30"], "income");

		expect(result).toEqual(expectedResult);
	});

	it("should subtract the oldest pinned value from the newest when two periods are pinned", () => {
		const expectedResult = 5;

		const result = pinnedTotals(DATA, ["2026-06-30", "2024-06-30"], "income")[0]
			.change;

		expect(result).toBe(expectedResult);
	});

	it("should sum the pinned values when the statement covers a span", () => {
		const expectedResult = 37;

		const result = pinnedTotals(
			DATA,
			["2024-06-30", "2025-06-30", "2026-06-30"],
			"income",
		)[0].sum;

		expect(result).toBe(expectedResult);
	});

	it("should give no change when the newest pinned value is missing", () => {
		const expectedResult = null;

		const result = pinnedTotals(DATA, ["2024-06-30", "2025-06-30"], "income")[1]
			.change;

		expect(result).toBe(expectedResult);
	});

	it("should give no change when the oldest pinned value is missing", () => {
		const expectedResult = null;

		const result = pinnedTotals(DATA, ["2025-06-30", "2026-06-30"], "income")[1]
			.change;

		expect(result).toBe(expectedResult);
	});

	it("should give no sum when the statement is the balance sheet", () => {
		const expectedResult = null;

		const result = pinnedTotals(
			DATA,
			["2024-06-30", "2026-06-30"],
			"balance",
		)[0].sum;

		expect(result).toBe(expectedResult);
	});

	it("should give no sum when a row of the cash flow states a moment", () => {
		const chart = {
			...DATA,
			series: [{ ...DATA.series[0], key: "CashAndRestrictedCash" }],
		};

		const expectedResult = null;

		const result = pinnedTotals(
			chart,
			["2024-06-30", "2025-06-30", "2026-06-30"],
			"cashFlow",
		)[0].sum;

		expect(result).toBe(expectedResult);
	});

	it("should give no sum when a pinned value is missing", () => {
		const expectedResult = null;

		const result = pinnedTotals(
			DATA,
			["2024-06-30", "2025-06-30", "2026-06-30"],
			"income",
		)[1].sum;

		expect(result).toBe(expectedResult);
	});
});

describe("BRIDGE_ROWS", () => {
	it("should name a row of the cash flow table when the bridge lights a row", () => {
		const cashFlow = statementTree("cashFlow", statementLayouts.industrial);
		const keys = new Set(allNodes(cashFlow).map(({ key }) => key));
		const expectedResult: string[] = [];

		const result = Object.values(BRIDGE_ROWS).filter((key) => !keys.has(key));

		expect(result).toEqual(expectedResult);
	});

	it("should name a row for each row of the cash bridge when the company is Microsoft", () => {
		const { annual } = microsoft.financials;
		const bridge = cashBridge(annual, "annual", annual.periods.length - 1);
		if (bridge === null) {
			throw new Error(
				"[MissingData] Microsoft has no cash bridge in the latest fiscal year",
			);
		}
		const expectedResult: string[] = [];

		const result = bridgeRows(bridge)
			.map(({ key }) => key)
			.filter((key) => !(key in BRIDGE_ROWS));

		expect(result).toEqual(expectedResult);
	});
});

describe("defaultTicks", () => {
	it.each([
		["bank", ["Revenue", "PretaxIncome", "NetIncome"]],
		["insurer", ["Revenue", "PretaxIncome", "NetIncome"]],
		["industrial", ["Revenue", "OperatingIncome", "NetIncome"]],
	] as const)(
		"should return the rows that card 2.2 starts with when the template is %s",
		(template, expectedResult) => {
			const result = defaultTicks(statementLayouts[template]).income;

			expect(result).toEqual(expectedResult);
		},
	);
});
