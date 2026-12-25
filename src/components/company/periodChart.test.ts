import { describe, expect, it } from "vitest";

import type { ChartSeries } from "./ChartCard";
import {
	axisEnds,
	axisEndText,
	axisLabelText,
	endLabelsFit,
	flooredValues,
	hasDerived,
	lineRuns,
	markSpan,
	nearestLine,
	offScale,
	oldestFirst,
	type PickInput,
	periodMonths,
	pickBar,
	restingMarkers,
	seriesColor,
	stackParts,
	tooltipRows,
	valueAxisWidth,
	valueExtent,
	valueTicks,
	withinBounds,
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

	it("should carry the detail of the point when the point has one", () => {
		const changes = {
			...REVENUE,
			points: [{ value: -0.024, detail: "−553M shares" }],
		};
		const expectedResult = "−553M shares";

		const [result] = tooltipRows([changes], 0);

		expect(result?.detail).toBe(expectedResult);
	});
});

describe("axisLabelText", () => {
	it("should write the fiscal year with two digits when the label is a fiscal year", () => {
		const expectedResult = "FY25";

		const result = axisLabelText("FY2025");

		expect(result).toBe(expectedResult);
	});

	it("should write the fiscal year alone when the label is a quarter", () => {
		const expectedResult = "FY22";

		const result = axisLabelText("Q4 FY2022");

		expect(result).toBe(expectedResult);
	});

	it("should keep the label when it names no fiscal year", () => {
		const expectedResult = "2025";

		const result = axisLabelText("2025");

		expect(result).toBe(expectedResult);
	});
});

describe("axisEnds", () => {
	it("should return every end date when the periods are fiscal years", () => {
		const periods = [
			{ label: "FY2024", end: "2024-09-28" },
			{ label: "FY2025", end: "2025-09-27" },
		];

		const expectedResult = ["2024-09-28", "2025-09-27"];

		const result = axisEnds(periods);

		expect(result).toEqual(expectedResult);
	});

	it("should return the latest quarter of each fiscal year when the periods are quarters", () => {
		const periods = [
			{ label: "Q3 FY2024", end: "2024-06-29" },
			{ label: "Q4 FY2024", end: "2024-09-28" },
			{ label: "Q1 FY2025", end: "2024-12-28" },
			{ label: "Q2 FY2025", end: "2025-03-29" },
		];

		const expectedResult = ["2024-09-28", "2025-03-29"];

		const result = axisEnds(periods);

		expect(result).toEqual(expectedResult);
	});

	it("should return the later date when two periods share the label of a quarter", () => {
		const periods = [
			{ label: "Q3 FY2019", end: "2019-09-30" },
			{ label: "Q4 FY2019", end: "2019-10-25" },
			{ label: "Q4 FY2019", end: "2019-12-31" },
		];

		const expectedResult = ["2019-12-31"];

		const result = axisEnds(periods);

		expect(result).toEqual(expectedResult);
	});
});

describe("axisEndText", () => {
	const periods = [
		{ label: "Q4 FY2019", end: "2019-12-31" },
		{ label: "Q1 FY2020", end: "2020-03-31" },
	];

	it("should print the fiscal year of the period when a period has the end date", () => {
		const expectedResult = "FY20";

		const result = axisEndText(periods, "2020-03-31");

		expect(result).toBe(expectedResult);
	});

	it("should print nothing when no period has the end date", () => {
		const expectedResult = "";

		const result = axisEndText(periods, "2021-03-31");

		expect(result).toBe(expectedResult);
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

	it("should span the values alone when the ticks need not hold zero", () => {
		const expectedResult = [21e9, 22e9, 23e9, 24e9, 25e9, 26e9];

		const result = valueTicks(21.56e9, 25.064e9, 4, false);

		expect(result).toEqual(expectedResult);
	});

	it("should hold zero when the ticks need not hold zero and every value is the same", () => {
		const expectedResult = [0, 0.1, 0.2, 0.3];

		const result = valueTicks(0.3, 0.3, 4, false);

		expect(result).toEqual(expectedResult);
	});

	it("should span zero to one when the chart has no value", () => {
		const expectedResult = [0, 1];

		const result = valueTicks(0, 0);

		expect(result).toEqual(expectedResult);
	});
});

describe("valueAxisWidth", () => {
	it("should take 48 px when every tick has at most five characters", () => {
		const expectedResult = 48;

		const result = valueAxisWidth(["−200%", "0%", "200%"]);

		expect(result).toBe(expectedResult);
	});

	it("should take the room of the longest tick when a tick does not fit in 48 px", () => {
		const expectedResult = 66;

		const result = valueAxisWidth(["0%", "500000%", "1000000%"]);

		expect(result).toBe(expectedResult);
	});

	it("should take 48 px when the axis has no tick", () => {
		const expectedResult = 48;

		const result = valueAxisWidth([]);

		expect(result).toBe(expectedResult);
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

/** Two periods of 100 px from x = 50. The bars of two series center at 40 px and 60 px in each slot. */
const GROUPED: PickInput = {
	x: 0,
	y: 0,
	firstSlot: 50,
	slotWidth: 100,
	periodCount: 2,
	stacked: false,
	seriesCenters: [40, 60],
	boxOf: () => null,
};

/** One stack of two parts: the first from y = 100 to 150, the second from 160 to 200. */
const STACKED: PickInput = {
	...GROUPED,
	periodCount: 1,
	stacked: true,
	seriesCenters: [50, 50],
	boxOf: (_, series) =>
		series === 0
			? { left: 90, right: 110, top: 100, bottom: 150 }
			: { left: 90, right: 110, top: 160, bottom: 200 },
};

describe("pickBar", () => {
	it("should pick the second series when the pointer is right of the middle of the second slot", () => {
		const expectedResult = { period: 1, series: 1 };

		const result = pickBar({ ...GROUPED, x: 205, y: 10 });

		expect(result).toEqual(expectedResult);
	});

	it("should pick the column of a short bar when the pointer is high above it", () => {
		const expectedResult = { period: 0, series: 0 };

		const result = pickBar({ ...GROUPED, x: 60, y: 0 });

		expect(result).toEqual(expectedResult);
	});

	it("should pick nothing when the pointer is left of the first slot", () => {
		const expectedResult = null;

		const result = pickBar({ ...GROUPED, x: 40 });

		expect(result).toBe(expectedResult);
	});

	it("should skip a series that draws no bar when the pointer is on its column", () => {
		const expectedResult = { period: 0, series: 0 };

		const result = pickBar({ ...GROUPED, x: 115, seriesCenters: [40, null] });

		expect(result).toEqual(expectedResult);
	});

	it("should pick the part under the pointer when the chart is stacked", () => {
		const expectedResult = { period: 0, series: 1 };

		const result = pickBar({ ...STACKED, x: 100, y: 180 });

		expect(result).toEqual(expectedResult);
	});

	it("should pick the nearest part when the pointer is above the stack", () => {
		const expectedResult = { period: 0, series: 0 };

		const result = pickBar({ ...STACKED, x: 100, y: 20 });

		expect(result).toEqual(expectedResult);
	});
});

describe("periodMonths", () => {
	it("should span three months when the label names a quarter", () => {
		const expectedResult = "Jan – Mar 2025";

		const result = periodMonths({ label: "Q2 FY2025", end: "2025-03-29" });

		expect(result).toBe(expectedResult);
	});

	it("should span twelve months when the label names a fiscal year", () => {
		const expectedResult = "Oct 2024 – Sep 2025";

		const result = periodMonths({ label: "FY2025", end: "2025-09-27" });

		expect(result).toBe(expectedResult);
	});

	it("should keep the months of the period when the period names them", () => {
		const expectedResult = "After Sep 2031";

		const result = periodMonths({
			label: "Later",
			end: "9999-12-31",
			months: "After Sep 2031",
		});

		expect(result).toBe(expectedResult);
	});
});

describe("markSpan", () => {
	const base = { gap: 0, zeroMark: 1, zeroLine: 1 };

	it("should draw a positive bar from its data end to its base when it has no gap", () => {
		const expectedResult = { kind: "positive", top: 50, height: 50 };

		const result = markSpan({ ...base, y: 50, height: 50, value: 10 });

		expect(result).toEqual(expectedResult);
	});

	it("should leave the gap at the base of a positive part when it sits on another part", () => {
		const expectedResult = { kind: "positive", top: 50, height: 49 };

		const result = markSpan({ ...base, y: 50, height: 50, value: 10, gap: 1 });

		expect(result).toEqual(expectedResult);
	});

	it("should leave the gap at the top of a negative part when it hangs under another part", () => {
		const expectedResult = { kind: "negative", top: 101, height: 19 };

		const result = markSpan({ ...base, y: 100, height: 20, value: -4, gap: 1 });

		expect(result).toEqual(expectedResult);
	});

	it("should read a negative height when Recharts gives one for a negative bar", () => {
		const expectedResult = { kind: "negative", top: 100, height: 20 };

		const result = markSpan({ ...base, y: 120, height: -20, value: -4 });

		expect(result).toEqual(expectedResult);
	});

	it("should keep a part smaller than its gap at its data end when the part is positive", () => {
		const expectedResult = { kind: "positive", top: 80, height: 1 };

		const result = markSpan({
			...base,
			y: 80,
			height: 0.5,
			value: 1,
			gap: 1,
		});

		expect(result).toEqual(expectedResult);
	});

	it("should keep a part smaller than its gap at its data end when the part is negative", () => {
		const expectedResult = { kind: "negative", top: 99.5, height: 1 };

		const result = markSpan({
			...base,
			y: 100,
			height: 0.5,
			value: -1,
			gap: 1,
		});

		expect(result).toEqual(expectedResult);
	});

	it("should draw a reported zero just above the zero rule when the value is zero", () => {
		const expectedResult = { kind: "zero", top: 98.5, height: 1 };

		const result = markSpan({ ...base, y: 100, height: 0, value: 0 });

		expect(result).toEqual(expectedResult);
	});
});

describe("lineRuns", () => {
	it("should break the line when a value is missing", () => {
		const points = [{ value: 1 }, { value: 2 }, { value: null }, { value: 4 }];

		const expectedResult = [
			{ first: 0, last: 1 },
			{ first: 3, last: 3 },
		];

		const result = lineRuns(points);

		expect(result).toEqual(expectedResult);
	});

	it("should keep one run when a reported zero sits between two values", () => {
		const points = [{ value: 1 }, { value: 0 }, { value: 2 }];

		const expectedResult = [{ first: 0, last: 2 }];

		const result = lineRuns(points);

		expect(result).toEqual(expectedResult);
	});
});

describe("restingMarkers", () => {
	it("should mark only the latest value when every value is reported", () => {
		const points = [{ value: 1 }, { value: 2 }, { value: 3 }];

		const expectedResult = [2];

		const result = restingMarkers(points);

		expect(result).toEqual(expectedResult);
	});

	it("should mark the latest value when the latest period is missing", () => {
		const points = [{ value: 1 }, { value: 2 }, { value: null }];

		const expectedResult = [1];

		const result = restingMarkers(points);

		expect(result).toEqual(expectedResult);
	});

	it("should mark each value when no value lies next to it", () => {
		const points = [
			{ value: 1 },
			{ value: null },
			{ value: 3 },
			{ value: null },
			{ value: 5 },
			{ value: 6 },
		];

		const expectedResult = [0, 2, 5];

		const result = restingMarkers(points);

		expect(result).toEqual(expectedResult);
	});

	it("should mark a derived value when it lies inside the line", () => {
		const points = [{ value: 1 }, { value: 2, derived: true }, { value: 3 }];

		const expectedResult = [1, 2];

		const result = restingMarkers(points);

		expect(result).toEqual(expectedResult);
	});

	it("should mark nothing when the line has no value", () => {
		const points = [{ value: null }, { value: null }];

		const expectedResult: number[] = [];

		const result = restingMarkers(points);

		expect(result).toEqual(expectedResult);
	});
});

/** Labels 16 px tall and 150 px wide, on a chart 800 px wide. */
const LABELS = { labelHeight: 16, labelWidth: 150, chartWidth: 800 };

describe("endLabelsFit", () => {
	it("should fit the labels when the ends lie at least one label apart", () => {
		const ends = [10, 70, 90];

		const expectedResult = true;

		const result = endLabelsFit({ ...LABELS, ends });

		expect(result).toBe(expectedResult);
	});

	it("should drop the labels when two ends collide", () => {
		const ends = [10, 80, 90];

		const expectedResult = false;

		const result = endLabelsFit({ ...LABELS, ends });

		expect(result).toBe(expectedResult);
	});

	it("should drop the labels when the chart has more than five lines", () => {
		const ends = [0, 20, 40, 60, 80, 100];

		const expectedResult = false;

		const result = endLabelsFit({ ...LABELS, ends });

		expect(result).toBe(expectedResult);
	});

	it("should fit the labels when they take at most a third of a card 540 px wide", () => {
		const ends = [10, 70, 90];

		const expectedResult = true;

		const result = endLabelsFit({
			...LABELS,
			labelWidth: 162,
			chartWidth: 540,
			ends,
		});

		expect(result).toBe(expectedResult);
	});

	it("should drop the labels when they take more than a third of the chart width", () => {
		const ends = [10, 70, 90];

		const expectedResult = false;

		const result = endLabelsFit({ ...LABELS, chartWidth: 320, ends });

		expect(result).toBe(expectedResult);
	});

	it("should fit the labels when the line that collides has no value", () => {
		const ends = [10, null, 90];

		const expectedResult = true;

		const result = endLabelsFit({ ...LABELS, ends });

		expect(result).toBe(expectedResult);
	});
});

describe("nearestLine", () => {
	const PLACES = {
		xs: [0, 100, 200],
		ys: [
			[50, 50, 50],
			[80, 60, 40],
		],
		within: 12,
	};

	it("should find the line whose segment lies nearest the pointer", () => {
		const expectedResult = 1;

		const result = nearestLine({ ...PLACES, x: 180, y: 44 });

		expect(result).toBe(expectedResult);
	});

	it("should find no line when every line lies farther than the reach", () => {
		const expectedResult = null;

		const result = nearestLine({ ...PLACES, x: 50, y: 100 });

		expect(result).toBe(expectedResult);
	});

	it("should skip a line with a gap under the pointer", () => {
		const expectedResult = 1;

		const result = nearestLine({
			...PLACES,
			ys: [
				[50, null, 50],
				[80, 60, 40],
			],
			x: 50,
			y: 60,
		});

		expect(result).toBe(expectedResult);
	});

	it("should find no line when the pointer lies left of every period", () => {
		const expectedResult = null;

		const result = nearestLine({ ...PLACES, x: -5, y: 50 });

		expect(result).toBe(expectedResult);
	});

	it("should read the value of the period when the pointer lies on it", () => {
		const expectedResult = 1;

		const result = nearestLine({ ...PLACES, x: 0, y: 75 });

		expect(result).toBe(expectedResult);
	});
});

describe("offScale", () => {
	const bounds = { low: -1, high: 1 };

	it("should return below when the value passes the lower bound", () => {
		const expectedResult = "below";

		const result = offScale(-8.7, bounds);

		expect(result).toBe(expectedResult);
	});

	it("should return above when the value passes the upper bound", () => {
		const expectedResult = "above";

		const result = offScale(1.2, bounds);

		expect(result).toBe(expectedResult);
	});

	it("should return null when the value sits on a bound", () => {
		const expectedResult = null;

		const result = offScale(-1, bounds);

		expect(result).toBe(expectedResult);
	});

	it("should return null when the chart has no bounds", () => {
		const expectedResult = null;

		const result = offScale(-8.7, null);

		expect(result).toBe(expectedResult);
	});

	it("should return null when the value is missing", () => {
		const expectedResult = null;

		const result = offScale(null, bounds);

		expect(result).toBe(expectedResult);
	});
});

describe("withinBounds", () => {
	it("should draw a value past the lower bound on the bound when the chart has bounds", () => {
		const expectedResult = -1;

		const result = withinBounds(-8.7, { low: -1, high: 1 });

		expect(result).toBe(expectedResult);
	});

	it("should keep a value within the bounds when the chart has bounds", () => {
		const expectedResult = 0.4;

		const result = withinBounds(0.4, { low: -1, high: 1 });

		expect(result).toBe(expectedResult);
	});

	it("should keep every value when the chart has no bounds", () => {
		const expectedResult = -8.7;

		const result = withinBounds(-8.7, null);

		expect(result).toBe(expectedResult);
	});
});

describe("flooredValues", () => {
	const room = { low: 0, high: 1000 };

	it("should raise a small part and take the room from the larger part when the chart is stacked", () => {
		const values = [1, 999];
		const expectedResult = { values: [20, 980], raised: true };

		const result = flooredValues(values, 20, true, room);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the values when every part is above the floor", () => {
		const values = [400, 600];
		const expectedResult = { values: [400, 600], raised: false };

		const result = flooredValues(values, 20, true, room);

		expect(result).toEqual(expectedResult);
	});

	it("should raise the parts together to a floor each when the stack lacks the room for every floor", () => {
		const values = [1, 2, 3];
		const expectedResult = { values: [20, 20, 20], raised: true };

		const result = flooredValues(values, 20, true, room);

		expect(result).toEqual(expectedResult);
	});

	it("should raise a lone part below the zero line to the floor when the chart is stacked", () => {
		const values = [1000, -1];
		const expectedResult = { values: [1000, -20], raised: true };

		const result = flooredValues(values, 20, true, { low: 500, high: 1000 });

		expect(result).toEqual(expectedResult);
	});

	it("should draw the larger side of small parts no shorter than a lone part when the stack lacks the room", () => {
		const values = [1000, -1, -1];
		const expectedResult = { values: [1000, -20, -20], raised: true };

		const result = flooredValues(values, 20, true, { low: 500, high: 1000 });

		expect(result).toEqual(expectedResult);
	});

	it("should cap the raised parts at the room on their side when the room is under the floors", () => {
		const values = [1000, -1, -1];
		const expectedResult = { values: [1000, -15, -15], raised: true };

		const result = flooredValues(values, 20, true, { low: 30, high: 1000 });

		expect(result).toEqual(expectedResult);
	});

	it("should raise the only part of a stack to the floor when the other parts are missing", () => {
		const values = [null, 1];
		const expectedResult = { values: [null, 20], raised: true };

		const result = flooredValues(values, 20, true, room);

		expect(result).toEqual(expectedResult);
	});

	it("should floor the parts below the zero line from the room below the line", () => {
		const values = [100, -1, -99];
		const expectedResult = { values: [100, -20, -80], raised: true };

		const result = flooredValues(values, 20, true, room);

		expect(result).toEqual(expectedResult);
	});

	it("should keep a missing value and a zero when the chart is stacked", () => {
		const values = [null, 0, 1000];
		const expectedResult = { values: [null, 0, 1000], raised: false };

		const result = flooredValues(values, 20, true, room);

		expect(result).toEqual(expectedResult);
	});

	it("should raise a small bar to the floor when the bars sit side by side", () => {
		const values = [1, 500];
		const expectedResult = { values: [20, 500], raised: true };

		const result = flooredValues(values, 20, false, room);

		expect(result).toEqual(expectedResult);
	});

	it("should raise a small bar only to the room on its side when that room is under the floor", () => {
		const values = [1, -1000];
		const expectedResult = { values: [10, -1000], raised: true };

		const result = flooredValues(values, 20, false, { low: 1000, high: 10 });

		expect(result).toEqual(expectedResult);
	});
});
