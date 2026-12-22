import { describe, expect, it } from "vitest";

import { makeScreenerRow } from "@/test/fixtures/screener/screener-rows";

import {
	COLUMN_GROUPS,
	COLUMNS,
	LEADING_COLUMNS,
	type NumberColumn,
	cellInk,
	cellText,
	columnGroups,
	companyDetail,
	headerName,
} from "./ScreenerTable.logic";

const numberColumn = (group?: string): NumberColumn => ({
	field: "revenueTtm",
	label: "Revenue",
	short: "Revenue",
	width: 60,
	group,
	format: () => "",
});

describe("columnGroups", () => {
	it("should span every column when groups start at the named columns", () => {
		const columns = [
			numberColumn("A"),
			numberColumn(),
			numberColumn("B"),
			numberColumn(),
		];

		const expectedResult = [
			{ label: "", span: 1 },
			{ label: "A", span: 2 },
			{ label: "B", span: 2 },
		];

		const result = columnGroups(columns);

		expect(result).toEqual(expectedResult);
	});

	it("should name the five groups of DESIGN.md when the table renders the default columns", () => {
		const expectedResult = [
			{ label: "", span: LEADING_COLUMNS },
			{ label: "Size and growth", span: 2 },
			{ label: "Margins", span: 3 },
			{ label: "Cash flow", span: 2 },
			{ label: "Balance sheet", span: 1 },
			{ label: "Common shares", span: 1 },
		];

		const result = COLUMN_GROUPS;

		expect(result).toEqual(expectedResult);
	});
});

describe("companyDetail", () => {
	it("should join the ticker and the latest quarter end when the row has both", () => {
		const row = makeScreenerRow({
			ticker: "AAPL",
			latestQuarterEnd: "2026-09-26",
		});

		const expectedResult = "AAPL · 2026-09-26";

		const result = companyDetail(row);

		expect(result).toBe(expectedResult);
	});

	it("should print the quarter end alone when the row has no ticker", () => {
		const row = makeScreenerRow({ ticker: null });

		const expectedResult = "2026-09-30";

		const result = companyDetail(row);

		expect(result).toBe(expectedResult);
	});

	it("should print the ticker alone when the row has no quarter end", () => {
		const row = makeScreenerRow({ latestQuarterEnd: null });

		const expectedResult = "ACME";

		const result = companyDetail(row);

		expect(result).toBe(expectedResult);
	});

	it("should name the latest filing in place of the quarter end when the row is not active", () => {
		const row = makeScreenerRow({
			active: false,
			latestFiled: "2024-02-02",
			latestQuarterEnd: "2023-12-31",
		});

		const expectedResult = "ACME · Last filed 2024-02-02";

		const result = companyDetail(row);

		expect(result).toBe(expectedResult);
	});

	it("should name the latest filing when the row is not active and has no quarter end", () => {
		const row = makeScreenerRow({
			active: false,
			latestFiled: "2014-05-15",
			latestQuarterEnd: null,
		});

		const expectedResult = "ACME · Last filed 2014-05-15";

		const result = companyDetail(row);

		expect(result).toBe(expectedResult);
	});

	it("should print a dash when the row has neither a ticker nor a quarter end", () => {
		const row = makeScreenerRow({ ticker: null, latestQuarterEnd: null });

		const expectedResult = "—";

		const result = companyDetail(row);

		expect(result).toBe(expectedResult);
	});
});

describe("headerName", () => {
	it("should put the visible header first when the label does not contain it", () => {
		const column = COLUMNS.freeCashFlowTtm;

		const expectedResult = "FCF, Free cash flow";

		const result = headerName(column);

		expect(result).toBe(expectedResult);
	});

	it("should keep the label when it contains the visible header", () => {
		const column = COLUMNS.revenueGrowthTtm;

		const expectedResult = "Revenue growth";

		const result = headerName(column);

		expect(result).toBe(expectedResult);
	});
});

describe("cellText", () => {
	it("should print a dash when the value is missing", () => {
		const row = makeScreenerRow();

		const expectedResult = "—";

		const result = cellText(COLUMNS.revenueTtm, row);

		expect(result).toBe(expectedResult);
	});

	it("should print an amount in short form when the column holds an amount", () => {
		const row = makeScreenerRow({ netDebt: -33_419_000_000 });

		const expectedResult = "−33.4B";

		const result = cellText(COLUMNS.netDebt, row);

		expect(result).toBe(expectedResult);
	});

	it("should print a signed percentage when the column holds a change", () => {
		const row = makeScreenerRow({ sharesChange1y: 0.013883 });

		const expectedResult = "+1.4%";

		const result = cellText(COLUMNS.sharesChange1y, row);

		expect(result).toBe(expectedResult);
	});
});

describe("cellInk", () => {
	it("should dim the cell when the value is missing", () => {
		const row = makeScreenerRow();

		const expectedResult = "text-muted-foreground/60";

		const result = cellInk(COLUMNS.revenueGrowthTtm, row);

		expect(result).toBe(expectedResult);
	});

	it("should take the positive ink when revenue growth is a gain", () => {
		const row = makeScreenerRow({ revenueGrowthTtm: 0.15 });

		const expectedResult = "text-positive";

		const result = cellInk(COLUMNS.revenueGrowthTtm, row);

		expect(result).toBe(expectedResult);
	});

	it("should take the negative ink when revenue growth is a loss", () => {
		const row = makeScreenerRow({ revenueGrowthTtm: -0.08 });

		const expectedResult = "text-negative";

		const result = cellInk(COLUMNS.revenueGrowthTtm, row);

		expect(result).toBe(expectedResult);
	});

	it("should take the neutral ink when revenue growth rounds to 0.0%", () => {
		const row = makeScreenerRow({ revenueGrowthTtm: 0.0004 });

		const expectedResult = "text-muted-foreground";

		const result = cellInk(COLUMNS.revenueGrowthTtm, row);

		expect(result).toBe(expectedResult);
	});

	it("should take the positive ink when free cash flow is above zero", () => {
		const row = makeScreenerRow({ freeCashFlowTtm: 136_056_000_000 });

		const expectedResult = "text-positive";

		const result = cellInk(COLUMNS.freeCashFlowTtm, row);

		expect(result).toBe(expectedResult);
	});

	it("should take the negative ink when free cash flow is below zero", () => {
		const row = makeScreenerRow({ freeCashFlowTtm: -46_892_000_000 });

		const expectedResult = "text-negative";

		const result = cellInk(COLUMNS.freeCashFlowTtm, row);

		expect(result).toBe(expectedResult);
	});

	it("should keep the foreground ink when the shares grow over one year", () => {
		const row = makeScreenerRow({ sharesChange1y: 0.013883 });

		const expectedResult = null;

		const result = cellInk(COLUMNS.sharesChange1y, row);

		expect(result).toBe(expectedResult);
	});

	it("should keep the foreground ink when the shares shrink over one year", () => {
		const row = makeScreenerRow({ sharesChange1y: -0.016313 });

		const expectedResult = null;

		const result = cellInk(COLUMNS.sharesChange1y, row);

		expect(result).toBe(expectedResult);
	});

	it("should keep the foreground ink when net debt is below zero", () => {
		const row = makeScreenerRow({ netDebt: -33_419_000_000 });

		const expectedResult = null;

		const result = cellInk(COLUMNS.netDebt, row);

		expect(result).toBe(expectedResult);
	});

	it("should keep the foreground ink when net debt is above zero", () => {
		const row = makeScreenerRow({ netDebt: 117_342_000_000 });

		const expectedResult = null;

		const result = cellInk(COLUMNS.netDebt, row);

		expect(result).toBe(expectedResult);
	});
});
