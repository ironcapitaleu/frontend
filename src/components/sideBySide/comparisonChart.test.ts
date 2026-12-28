import { describe, expect, it } from "vitest";

import type { IsoDate } from "@/lib/company/types";
import {
	HIT_LINE,
	type ComparisonLine,
	comparisonTable,
	dayOf,
	drawnPoints,
	gapsInLines,
	leftOutOnLog,
	logTicks,
	lonePoints,
	nearestHitLine,
	nearestPeriod,
	periodStops,
	pickPeriods,
	shortestDistance,
	slotColor,
	stepStop,
	valueAxisTicks,
	yearTicks,
} from "./comparisonChart";

/** A line with one point per `[end, value]` pair. */
function lineOf(
	name: string,
	fiscalYearEndMonth: number | null,
	points: readonly [string, number | null][],
): ComparisonLine {
	return {
		ticker: name.toUpperCase(),
		name,
		slot: 1,
		fiscalYearEndMonth,
		points: points.map(([periodEnd, value]) => ({
			periodEnd: periodEnd as IsoDate,
			value,
			isCalculated: false,
		})),
		format: String,
	};
}

describe("slotColor", () => {
	it("should take chart-3 when the line holds slot 3", () => {
		const expectedResult = "var(--chart-3)";

		const result = slotColor(3);

		expect(result).toBe(expectedResult);
	});
});

describe("nearestPeriod", () => {
	const ends = ["2024-09-28", "2025-09-27"];

	it("should pick the period whose end lies nearest when the pointer lies between two ends", () => {
		const expectedResult = 1;

		const result = nearestPeriod(ends, dayOf("2025-06-30"), "annual");

		expect(result).toBe(expectedResult);
	});

	it("should pick the earlier period when the pointer lies as far from both ends", () => {
		const expectedResult = 0;

		const result = nearestPeriod(
			["2024-12-31", "2025-01-02"],
			dayOf("2025-01-01"),
			"annual",
		);

		expect(result).toBe(expectedResult);
	});

	it("should pick a year end when it lies 185 days from the pointer", () => {
		const expectedResult = 1;

		const result = nearestPeriod(
			ends,
			dayOf("2025-09-27") + 185 * 86_400_000,
			"annual",
		);

		expect(result).toBe(expectedResult);
	});

	it("should pick a year end when it lies exactly half a 53-week year from the pointer", () => {
		const expectedResult = 1;

		const result = nearestPeriod(
			ends,
			dayOf("2025-09-27") + 185.5 * 86_400_000,
			"annual",
		);

		expect(result).toBe(expectedResult);
	});

	it("should pick no period when every year end lies more than half a year away", () => {
		const expectedResult = null;

		const result = nearestPeriod(ends, dayOf("2026-04-01"), "annual");

		expect(result).toBe(expectedResult);
	});

	it("should pick no period when every quarter end lies more than half a quarter away", () => {
		const expectedResult = null;

		const result = nearestPeriod(
			["2025-03-31"],
			dayOf("2025-05-20"),
			"quarterly",
		);

		expect(result).toBe(expectedResult);
	});

	it("should pick no period when the line has no periods", () => {
		const expectedResult = null;

		const result = nearestPeriod([], dayOf("2025-05-20"), "annual");

		expect(result).toBe(expectedResult);
	});
});

describe("yearTicks", () => {
	it("should name each 1 January inside the range when the range spans years", () => {
		const expectedResult = ["2017-01-01", "2018-01-01"];

		const result = yearTicks(dayOf("2016-01-31"), dayOf("2018-01-01")).map(
			(tick) => new Date(tick).toISOString().slice(0, 10),
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("logTicks", () => {
	it("should give 1, 2, and 5 times a power of ten when the range spans few ticks", () => {
		const expectedResult = [2e9, 5e9, 1e10, 2e10, 5e10, 1e11];

		const result = logTicks(2.4e9, 7.4e10);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the powers of ten alone when 1, 2, and 5 make more than seven ticks", () => {
		const expectedResult = [1e9, 1e10, 1e11, 1e12];

		const result = logTicks(5e9, 7.2e11);

		expect(result).toEqual(expectedResult);
	});

	it("should give two ticks when the lowest and the highest value sit on one tick", () => {
		const expectedResult = [2e9, 5e9];

		const result = logTicks(2e9, 2e9);

		expect(result).toEqual(expectedResult);
	});
});

describe("leftOutOnLog", () => {
	it("should name each value of 0 or less when a line holds a loss and a zero", () => {
		const expectedResult = [
			{ name: "Amazon", periodEnd: "2022-12-31" },
			{ name: "Amazon", periodEnd: "2023-12-31" },
		];

		const result = leftOutOnLog([
			lineOf("Amazon", 12, [
				["2021-12-31", 33e9],
				["2022-12-31", -2.7e9],
				["2023-12-31", 0],
				["2024-12-31", null],
			]),
		]);

		expect(result).toEqual(expectedResult);
	});
});

describe("comparisonTable", () => {
	const lines = [
		lineOf("NVIDIA", 1, [
			["2025-01-26", 130],
			["2026-01-25", 216],
		]),
		lineOf("Apple", 9, [["2025-09-27", 416]]),
	];

	it("should give one column per calendar year when the periods are fiscal years", () => {
		const expectedResult = ["2025", "2026"];

		const result = comparisonTable(lines, "annual").periods.map(
			({ label }) => label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should place each value in the year its period ends when the fiscal years end in different months", () => {
		const expectedResult = [
			[130, 216],
			[416, null],
		];

		const result = comparisonTable(lines, "annual").series.map(({ points }) =>
			points.map(({ value }) => value),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should name the month the fiscal year ends when the row names the company", () => {
		const expectedResult = ["NVIDIA, ends January", "Apple, ends September"];

		const result = comparisonTable(lines, "annual").series.map(
			({ name }) => name,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should name the company alone when the fiscal year end is unknown", () => {
		const expectedResult = "Apple";

		const result = comparisonTable([lineOf("Apple", null, [])], "annual")
			.series[0].name;

		expect(result).toBe(expectedResult);
	});

	it("should give each quarter its own column when a 52/53-week calendar ends two quarters in one calendar quarter", () => {
		const expectedResult = [117, 95, 82, 90];

		const result = comparisonTable(
			[
				lineOf("Apple", 9, [
					["2022-12-31", 117],
					["2023-04-01", 95],
					["2023-07-01", 82],
					["2023-09-30", 90],
				]),
			],
			"quarterly",
		).series[0].points.map(({ value }) => value);

		expect(result).toEqual(expectedResult);
	});

	it("should give one column per calendar quarter when the periods are quarters", () => {
		const expectedResult = ["Q4 2025", "Q1 2026"];

		const result = comparisonTable(
			[
				lineOf("NVIDIA", 1, [
					["2025-10-26", 57],
					["2026-01-25", 68],
				]),
			],
			"quarterly",
		).periods.map(({ label }) => label);

		expect(result).toEqual(expectedResult);
	});
});

describe("drawnPoints", () => {
	const amazon = lineOf("Amazon", 12, [
		["2021-12-31", 33e9],
		["2022-12-31", -2.7e9],
		["2023-12-31", null],
	]);

	it("should break the line at a value of 0 or less when the scale is log", () => {
		const expectedResult = [33e9, null, null];

		const result = drawnPoints([amazon], "log")[0].map(({ value }) => value);

		expect(result).toEqual(expectedResult);
	});

	it("should keep a loss when the scale is linear", () => {
		const expectedResult = [33e9, -2.7e9, null];

		const result = drawnPoints([amazon], "linear")[0].map(({ value }) => value);

		expect(result).toEqual(expectedResult);
	});

	it("should keep a zero as a value when the scale is linear", () => {
		const expectedResult = [0];

		const result = drawnPoints(
			[lineOf("Apple", 9, [["2025-09-27", 0]])],
			"linear",
		)[0].map(({ value }) => value);

		expect(result).toEqual(expectedResult);
	});
});

describe("gapsInLines", () => {
	it("should name a run of quarters by its first and last quarter when a line misses them between two values", () => {
		const expectedResult = [{ name: "NVIDIA", from: "Q3 2022", to: "Q1 2023" }];

		const result = gapsInLines(
			[
				lineOf("NVIDIA", 1, [
					["2022-05-01", 1.4],
					["2022-07-31", null],
					["2022-10-30", null],
					["2023-01-29", null],
					["2023-04-30", 2.6],
				]),
			],
			"quarterly",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should name one year twice when a line misses one fiscal year", () => {
		const expectedResult = [{ name: "Apple", from: "2023", to: "2023" }];

		const result = gapsInLines(
			[
				lineOf("Apple", 9, [
					["2022-09-24", 1],
					["2023-09-30", null],
					["2024-09-28", 2],
				]),
			],
			"annual",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should name no gap when the missing values come before the first value and after the last one", () => {
		const expectedResult: unknown[] = [];

		const result = gapsInLines(
			[
				lineOf("Meta", 12, [
					["2021-12-31", null],
					["2022-12-31", 1],
					["2023-12-31", null],
				]),
			],
			"annual",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should name no gap when a line holds a zero and a loss", () => {
		const expectedResult: unknown[] = [];

		const result = gapsInLines(
			[
				lineOf("Amazon", 12, [
					["2021-12-31", 33e9],
					["2022-12-31", -2.7e9],
					["2023-12-31", 0],
					["2024-12-31", 38e9],
				]),
			],
			"annual",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should name no gap when a line has no value", () => {
		const expectedResult: unknown[] = [];

		const result = gapsInLines(
			[lineOf("Meta", 12, [["2021-12-31", null]])],
			"annual",
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("periodStops", () => {
	it("should list each period end once, oldest first, when two lines share an end", () => {
		const expectedResult = [
			dayOf("2016-01-31"),
			dayOf("2016-12-31"),
			dayOf("2017-01-29"),
		];

		const result = periodStops(
			drawnPoints(
				[
					lineOf("NVIDIA", 1, [
						["2016-01-31", 5],
						["2017-01-29", 7],
					]),
					lineOf("Amazon", 12, [["2016-12-31", 136]]),
					lineOf("Alphabet", 12, [["2016-12-31", 90]]),
				],
				"linear",
			),
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("stepStop", () => {
	const stops = [10, 20, 30];

	it("should give the first stop when no stop is shown yet", () => {
		const expectedResult = 10;

		const result = stepStop(stops, null, 1);

		expect(result).toBe(expectedResult);
	});

	it("should move from the stop nearest the pointer when the pointer lies between stops", () => {
		const expectedResult = 30;

		const result = stepStop(stops, 22, 1);

		expect(result).toBe(expectedResult);
	});

	it("should hold the first stop when the step goes back past it", () => {
		const expectedResult = 10;

		const result = stepStop(stops, 10, -1);

		expect(result).toBe(expectedResult);
	});

	it("should hold the last stop when the step goes past it", () => {
		const expectedResult = 30;

		const result = stepStop(stops, 30, 1);

		expect(result).toBe(expectedResult);
	});

	it("should give null when the chart has no stops", () => {
		const expectedResult = null;

		const result = stepStop([], null, 1);

		expect(result).toBe(expectedResult);
	});
});

describe("pickPeriods", () => {
	it("should leave out a line when it has no period near the pointer", () => {
		const expectedResult = [{ line: 1, index: 0 }];

		const result = pickPeriods(
			[
				lineOf("Apple", 9, [["2016-09-24", 216]]),
				lineOf("NVIDIA", 1, [["2016-01-31", 5]]),
			],
			dayOf("2016-03-15"),
			"annual",
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("valueAxisTicks", () => {
	const drawn = [
		[
			{ time: 0, value: 3e9 },
			{ time: 1, value: null },
			{ time: 2, value: 40e9 },
		],
	];

	it("should hold zero when the scale is linear", () => {
		const expectedResult = 0;

		const result = valueAxisTicks(drawn, "linear")[0];

		expect(result).toBe(expectedResult);
	});

	it("should span the values on 1, 2, and 5 times a power of ten when the scale is log", () => {
		const expectedResult = [2e9, 5e9, 1e10, 2e10, 5e10];

		const result = valueAxisTicks(drawn, "log");

		expect(result).toEqual(expectedResult);
	});

	it("should span 1 to 10 when the log scale has no value to draw", () => {
		const expectedResult = [1, 10];

		const result = valueAxisTicks([[{ time: 0, value: null }]], "log");

		expect(result).toEqual(expectedResult);
	});
});

describe("lonePoints", () => {
	it("should give each value with no value next to it when gaps split the line", () => {
		const expectedResult = [0, 2, 4];

		const result = lonePoints(
			[100, null, 50, null, 70].map((value, time) => ({ time, value })),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give the first value when the line starts with one value before a gap", () => {
		const expectedResult = [0];

		const result = lonePoints(
			[5, null, 6, 7].map((value, time) => ({ time, value })),
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("nearestHitLine", () => {
	it("should give the nearest hit line when two hit lines lie under the click", () => {
		const expectedResult = 0;

		const result = nearestHitLine([
			{ className: `recharts-line ${HIT_LINE}-1`, distance: 5 },
			{ className: `recharts-line ${HIT_LINE}-0`, distance: 1 },
		]);

		expect(result).toBe(expectedResult);
	});

	it("should skip an element that names no hit line when it lies nearer", () => {
		const expectedResult = 3;

		const result = nearestHitLine([
			{ className: null, distance: 0 },
			{ className: `recharts-line ${HIT_LINE}-3`, distance: 4 },
		]);

		expect(result).toBe(expectedResult);
	});

	it("should give no line when a class only ends in a hit line name", () => {
		const expectedResult = null;

		const result = nearestHitLine([
			{ className: `my-${HIT_LINE}-3`, distance: 0 },
		]);

		expect(result).toBe(expectedResult);
	});

	it("should give no line when no element names a hit line", () => {
		const expectedResult = null;

		const result = nearestHitLine([
			{ className: "recharts-grid", distance: 0 },
		]);

		expect(result).toBe(expectedResult);
	});
});

describe("shortestDistance", () => {
	it("should give the distance to the nearest point when there are several", () => {
		const expectedResult = 5;

		const result = shortestDistance(
			[
				{ x: 3, y: 4 },
				{ x: 30, y: 40 },
			],
			0,
			0,
		);

		expect(result).toBe(expectedResult);
	});

	it("should give infinity when there are no points", () => {
		const expectedResult = Number.POSITIVE_INFINITY;

		const result = shortestDistance([], 0, 0);

		expect(result).toBe(expectedResult);
	});
});
