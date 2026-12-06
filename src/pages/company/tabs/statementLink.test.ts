import { describe, expect, it } from "vitest";

import type { ChartSeriesProps } from "../../../components/company/ChartCard";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import {
	BRIDGE_ROWS,
	DEFAULT_TICKS,
	isChartable,
	pinnedTotals,
	tickedChart,
	tickedRows,
	type Ticks,
	toggleTick,
	togglePin,
} from "./statementLink";
import {
	presentNodes,
	STATEMENT_TREES,
	statementColumns,
} from "./statementTree";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const microsoft = parseCompanyFile(goldCompanyFiles.MSFT);
const columns = statementColumns(microsoft, "income", "annual");
const nodes = presentNodes(STATEMENT_TREES.income, columns);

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
	it("should move the rows after an unticked row up a slot when the row is unticked", () => {
		const expectedResult = ["Revenue", "NetIncome", null];

		const result = toggleTick(DEFAULT_TICKS.income, "OperatingIncome", nodes);

		expect(result).toEqual(expectedResult);
	});

	it("should put a new tick in the order of the table when a row is ticked", () => {
		const expectedResult = ["Revenue", "GrossProfit", "NetIncome"];

		const result = toggleTick(
			["Revenue", "NetIncome", null],
			"GrossProfit",
			nodes,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give the same slots when the same rows are ticked in another order", () => {
		const tickAll = (keys: readonly string[]) =>
			keys.reduce<Ticks>(
				(ticks, key) => toggleTick(ticks, key, nodes),
				[null, null, null],
			);
		const expectedResult = tickAll(["Revenue", "OperatingIncome", "NetIncome"]);

		const result = tickAll(["NetIncome", "Revenue", "OperatingIncome"]);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the ticks when every slot is taken", () => {
		const expectedResult = DEFAULT_TICKS.income;

		const result = toggleTick(DEFAULT_TICKS.income, "GrossProfit", nodes);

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
	it("should keep the slot of each row when a slot before it is free", () => {
		const expectedResult = [
			{ key: "Revenue", slot: 0 },
			{ key: "NetIncome", slot: 2 },
		];

		const result = tickedRows(nodes, ["Revenue", null, "NetIncome"]).map(
			({ node, slot }) => ({ key: node.key, slot }),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should find a row under a total when the total is closed", () => {
		const expectedResult = ["ResearchDevelopment"];

		const result = tickedRows(nodes, [null, "ResearchDevelopment", null]).map(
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
			tickedRows(
				presentNodes(STATEMENT_TREES.income, quarters),
				DEFAULT_TICKS.income,
			),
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
		).periods.some(({ end }) => end === "ttm");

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
		const walk = (list: typeof STATEMENT_TREES.cashFlow): string[] =>
			list.flatMap((one) => [one.key, ...walk(one.children)]);
		const keys = new Set(walk(STATEMENT_TREES.cashFlow));
		const expectedResult: string[] = [];

		const result = Object.values(BRIDGE_ROWS).filter((key) => !keys.has(key));

		expect(result).toEqual(expectedResult);
	});
});
