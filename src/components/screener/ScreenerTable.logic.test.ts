import { describe, expect, it } from "vitest";

import { makeScreenerRow } from "@/test/fixtures/screener/screener-rows";

import {
	COLUMNS,
	DEFAULT_COLUMNS,
	cellInk,
	cellText,
	columnsOf,
	companyNote,
	headerName,
	showSortedColumn,
	tableWidths,
	toggleColumn,
} from "./ScreenerTable.logic";

describe("columnsOf", () => {
	it("should hold each column once in the order of the table when a field repeats", () => {
		const expectedResult = [COLUMNS.revenueTtm, COLUMNS.netDebt];

		const result = columnsOf(["netDebt", "revenueTtm", "netDebt"]);

		expect(result).toEqual(expectedResult);
	});
});

describe("companyNote", () => {
	it.each([
		{ row: {}, label: "reports in dollars and files now", expected: null },
		{ row: { currency: "EUR" }, label: "reports in euros", expected: "EUR" },
		{
			row: { active: false, latestFiled: "2024-02-02" },
			label: "stopped filing",
			expected: "stopped 2024",
		},
		{
			row: { active: false, latestFiled: null },
			label: "stopped filing on an unknown date",
			expected: "stopped",
		},
		{
			row: { active: false, latestFiled: "2014-05-15", currency: "JPY" },
			label: "stopped filing and reports in yen",
			expected: "JPY · stopped 2014",
		},
	])("should give $expected when the company $label", ({ row, expected }) => {
		const expectedResult = expected;

		const result = companyNote(makeScreenerRow(row));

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

describe("toggleColumn", () => {
	it("should put a column at its place in the table when it joins", () => {
		const withoutMargins = [COLUMNS.revenueTtm, COLUMNS.netDebt];

		const expectedResult = [
			COLUMNS.revenueTtm,
			COLUMNS.grossMarginTtm,
			COLUMNS.netDebt,
		];

		const result = toggleColumn(withoutMargins, "grossMarginTtm");

		expect(result).toEqual(expectedResult);
	});

	it("should leave the column out when it shows", () => {
		const expectedResult = [COLUMNS.netDebt];

		const result = toggleColumn(
			[COLUMNS.revenueTtm, COLUMNS.netDebt],
			"revenueTtm",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should leave no column when the last one goes", () => {
		const expectedResult: unknown[] = [];

		const result = toggleColumn([COLUMNS.equity], "equity");

		expect(result).toEqual(expectedResult);
	});
});

describe("showSortedColumn", () => {
	it.each([
		{
			label: "the list sorts by a hidden column",
			field: "netDebt" as const,
			expected: [COLUMNS.revenueTtm, COLUMNS.netDebt],
		},
		{
			label: "the list sorts by the name",
			field: "name" as const,
			expected: [COLUMNS.revenueTtm],
		},
	])("should show the sorted column when $label", ({ field, expected }) => {
		const expectedResult = expected;

		const result = showSortedColumn([COLUMNS.revenueTtm], field);

		expect(result).toEqual(expectedResult);
	});
});

describe("tableWidths", () => {
	it.each([
		{ count: 12, expected: true },
		{ count: 13, expected: false },
	])(
		"should say $expected for a fit in the page when the table has $count columns",
		({ count, expected }) => {
			const expectedResult = expected;

			const result = tableWidths(count).fitsPage;

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		{
			label: "the default columns",
			count: DEFAULT_COLUMNS.length,
			expected: 1280,
		},
		{
			label: "one more column",
			count: DEFAULT_COLUMNS.length + 1,
			expected: 1385,
		},
		{ label: "no number column", count: 0, expected: 755 },
	])(
		"should fit a screen of $expected px when the table shows $label",
		({ count, expected }) => {
			const expectedResult = expected;

			const result = tableWidths(count).screen;

			expect(result).toBe(expectedResult);
		},
	);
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
