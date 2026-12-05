import { describe, expect, it } from "vitest";

import type { ChartSeries } from "./ChartCard";
import {
	axisLabels,
	hasDerived,
	oldestFirst,
	seriesColor,
	stackParts,
	tooltipRows,
	valueExtent,
	valueTicks,
} from "./periodChart";

const billions = (value: number) => `$${(value / 1e9).toFixed(1)}B`;

/** Revenue with a missing first quarter and a derived fourth quarter. */
const REVENUE: ChartSeries = {
	key: "revenue",
	name: "Revenue",
	points: [{ value: null }, { value: 95e9 }, { value: 90e9, derived: true }],
	format: billions,
};

describe("seriesColor", () => {
	it("should take chart-1 when the series is first in the legend", () => {
		const expectedResult = "var(--chart-1)";

		const result = seriesColor(0);

		expect(result).toBe(expectedResult);
	});

	it("should take chart-5 when the series is sixth or later", () => {
		const expectedResult = "var(--chart-5)";

		const result = seriesColor(7);

		expect(result).toBe(expectedResult);
	});
});

describe("oldestFirst", () => {
	it("should order the periods and the points by end date when the periods come newest first", () => {
		const data = {
			periods: [
				{ label: "FY2025", end: "2025-09-27" },
				{ label: "FY2024", end: "2024-09-28" },
			],
			series: [{ ...REVENUE, points: [{ value: 2 }, { value: 1 }] }],
		};

		const expectedResult = {
			labels: ["FY2024", "FY2025"],
			values: [1, 2],
		};

		const ordered = oldestFirst(data);
		const result = {
			labels: ordered.periods.map(({ label }) => label),
			values: ordered.series[0].points.map(({ value }) => value),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should give a missing point when a series has fewer points than periods", () => {
		const data = {
			periods: [
				{ label: "FY2024", end: "2024-09-28" },
				{ label: "FY2025", end: "2025-09-27" },
			],
			series: [{ ...REVENUE, points: [{ value: 1 }] }],
		};

		const expectedResult = [{ value: 1 }, { value: null }];

		const result = oldestFirst(data).series[0].points;

		expect(result).toEqual(expectedResult);
	});
});

describe("hasDerived", () => {
	it("should return true when a series holds a derived value", () => {
		const expectedResult = true;

		const result = hasDerived([REVENUE]);

		expect(result).toBe(expectedResult);
	});

	it("should return false when the only derived point has no value", () => {
		const series = { ...REVENUE, points: [{ value: null, derived: true }] };

		const expectedResult = false;

		const result = hasDerived([series]);

		expect(result).toBe(expectedResult);
	});
});

describe("stackParts", () => {
	it("should stack a negative part down from the zero line when it follows a positive part", () => {
		const expectedResult = [
			{ base: 0, top: 30, onZeroLine: true },
			{ base: 0, top: -5, onZeroLine: true },
		];

		const result = stackParts([30, -5]);

		expect(result).toEqual(expectedResult);
	});

	it("should stack a second negative part below the first when two parts are losses", () => {
		const expectedResult = [
			{ base: 0, top: 10, onZeroLine: true },
			{ base: 0, top: -4, onZeroLine: true },
			{ base: -4, top: -7, onZeroLine: false },
			{ base: 10, top: 12, onZeroLine: false },
		];

		const result = stackParts([10, -4, -3, 2]);

		expect(result).toEqual(expectedResult);
	});

	it("should give no part when a value is missing", () => {
		const expectedResult = [null, { base: 0, top: 8, onZeroLine: true }];

		const result = stackParts([null, 8]);

		expect(result).toEqual(expectedResult);
	});
});

describe("tooltipRows", () => {
	it("should give no text when the value of the period is missing", () => {
		const expectedResult = {
			key: "revenue",
			name: "Revenue",
			color: "var(--chart-1)",
			text: null,
			derived: false,
		};

		const [result] = tooltipRows([REVENUE], 0);

		expect(result).toEqual(expectedResult);
	});

	it("should mark the row derived when the value of the period is derived", () => {
		const expectedResult = {
			key: "revenue",
			name: "Revenue",
			color: "var(--chart-1)",
			text: "$90.0B",
			derived: true,
		};

		const [result] = tooltipRows([REVENUE], 2);

		expect(result).toEqual(expectedResult);
	});

	it("should give one row per series in the order of the legend when a chart has two series", () => {
		const netIncome = { ...REVENUE, key: "netIncome", name: "Net income" };

		const expectedResult = ["revenue", "netIncome"];

		const result = tooltipRows([REVENUE, netIncome], 1).map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});
});

describe("axisLabels", () => {
	it("should print every label when the periods are fiscal years", () => {
		const periods = [
			{ label: "FY2024", end: "2024-09-28" },
			{ label: "FY2025", end: "2025-09-27" },
		];

		const expectedResult = ["FY2024", "FY2025"];

		const result = axisLabels(periods);

		expect(result).toEqual(expectedResult);
	});

	it("should print the latest quarter of each fiscal year when the periods are quarters", () => {
		const periods = [
			{ label: "Q3 FY2024", end: "2024-06-29" },
			{ label: "Q4 FY2024", end: "2024-09-28" },
			{ label: "Q1 FY2025", end: "2024-12-28" },
			{ label: "Q2 FY2025", end: "2025-03-29" },
		];

		const expectedResult = ["Q4 FY2024", "Q2 FY2025"];

		const result = axisLabels(periods);

		expect(result).toEqual(expectedResult);
	});
});

describe("valueTicks", () => {
	it("should step by a round number when the values span zero to 6 billion", () => {
		const expectedResult = [0, 2e9, 4e9, 6e9];

		const result = valueTicks(0, 6e9);

		expect(result).toEqual(expectedResult);
	});

	it("should hold zero and reach below it when a value is negative", () => {
		const expectedResult = [-50, 0, 50, 100, 150];

		const result = valueTicks(-19, 102);

		expect(result).toEqual(expectedResult);
	});

	it("should hold zero when every value is negative", () => {
		const expectedResult = [-0.1, -0.05, 0];

		const result = valueTicks(-0.09, -0.02);

		expect(result).toEqual(expectedResult);
	});

	it("should span zero to one when the chart has no value", () => {
		const expectedResult = [0, 1];

		const result = valueTicks(0, 0);

		expect(result).toEqual(expectedResult);
	});
});

describe("valueExtent", () => {
	it("should read the ends of the stacks when the chart is stacked", () => {
		const expectedResult = { low: -7, high: 12 };

		const result = valueExtent([[10, -4, -3, 2]], true);

		expect(result).toEqual(expectedResult);
	});

	it("should read the single values when the bars sit side by side", () => {
		const expectedResult = { low: -4, high: 10 };

		const result = valueExtent([[10, -4, null, 2]], false);

		expect(result).toEqual(expectedResult);
	});
});
