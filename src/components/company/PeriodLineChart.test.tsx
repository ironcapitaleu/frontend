import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FADED_OPACITY } from "@/components/ui/chart";

import type { ChartPeriod, ChartSeries } from "./ChartCard";
import { type GapPiece, gapPieces, PeriodLineChart } from "./PeriodLineChart";

/** The size that every element reports, so Recharts draws in jsdom. jsdom lays out nothing. */
let chartWidth = 800;
const CHART_HEIGHT = 256;

beforeEach(() => {
	chartWidth = 800;
	vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
		() => new DOMRect(0, 0, chartWidth, CHART_HEIGHT),
	);
	// Recharts sizes its chart from the layout size, which it reads from clientWidth and clientHeight.
	vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(
		() => chartWidth,
	);
	vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(
		() => CHART_HEIGHT,
	);
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

const percent = (value: number) => `${(value * 100).toFixed(1)}%`;

const FIVE_YEARS: ChartPeriod[] = [2021, 2022, 2023, 2024, 2025].map(
	(year) => ({ label: `FY${year}`, end: `${year}-12-31` }),
);

/** One percent series over {@link FIVE_YEARS}. */
function seriesOf(name: string, points: ChartSeries["points"]): ChartSeries {
	return { key: name, name, points, format: percent };
}

const GROSS = seriesOf(
	"Gross margin",
	[0.4, 0.42, 0.44, 0.46, 0.48].map((value) => ({ value })),
);
const NET = seriesOf(
	"Net margin",
	[0.2, 0.21, 0.22, 0.23, 0.24].map((value) => ({ value })),
);

/** Renders the chart and lets Recharts measure its container. */
function renderChart(series: ChartSeries[], holdsZero = true) {
	const view = render(
		<PeriodLineChart
			label="Margins"
			periods={FIVE_YEARS}
			series={series}
			holdsZero={holdsZero}
		/>,
	);
	return view.container;
}

/** Lists each drawn marker as its period and its kind, such as `4 solid`. */
function markers(container: HTMLElement): string[] {
	return [...container.querySelectorAll("[data-marker]")].map(
		(marker) =>
			`${marker.getAttribute("data-period")} ${marker.getAttribute("data-marker")}`,
	);
}

describe("PeriodLineChart", () => {
	it("should say the file holds no values when no series has a value", () => {
		const series = [
			seriesOf(
				"R&D share",
				FIVE_YEARS.map(() => ({ value: null })),
			),
		];

		const expectedResult = "The company file holds no values for this chart.";

		const result = renderChart(series).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should break the line when a value is missing", () => {
		const series = [
			seriesOf("Margin", [
				{ value: 0.1 },
				{ value: 0.2 },
				{ value: null },
				{ value: 0.3 },
				{ value: 0.4 },
			]),
		];

		const expectedResult = 2;

		const path = renderChart(series)
			.querySelector(".recharts-line-curve")
			?.getAttribute("d");
		const result = path?.match(/M/g)?.length;

		expect(result).toBe(expectedResult);
	});

	it("should tint the gap from marker to marker when two periods share a label", () => {
		const labels = ["Q3 FY2019", "Q4 FY2019", "Q4 FY2019", "Q1 FY2020"];
		const ends = ["2019-09-30", "2019-10-25", "2019-12-31", "2020-03-31"];
		const periods = labels.map((label, index) => ({ label, end: ends[index] }));
		// A derived value keeps its marker, so every period shows its place.
		const flat = (name: string, value: number) =>
			seriesOf(
				name,
				periods.map(() => ({ value, derived: true })),
			);

		const { container } = render(
			<PeriodLineChart
				label="Margins"
				periods={periods}
				series={[flat("Gross margin", 0.4), flat("Net margin", 0.2)]}
				tintsGap
			/>,
		);
		const expectedResult = {
			pieces: 3,
			starts: [...container.querySelectorAll('[data-marker][data-series="0"]')]
				.slice(0, -1)
				.map((marker) => Number(marker.getAttribute("cx"))),
		};

		const starts = [
			...container.querySelectorAll('[data-slot="gap-tint"] path'),
		].map((path) => Number.parseFloat(path.getAttribute("d")?.slice(1) ?? ""));
		const result = { pieces: starts.length, starts };

		expect(result).toEqual(expectedResult);
	});

	it("should mark the latest value, each derived value, and each value alone when no pointer rests", () => {
		const series = [
			seriesOf("Margin", [
				{ value: 0.1 },
				{ value: null },
				{ value: 0.3 },
				{ value: 0.4, derived: true },
				{ value: 0.5 },
			]),
		];

		const expectedResult = ["0 solid", "3 hollow", "4 solid"];

		const result = markers(renderChart(series));

		expect(result).toEqual(expectedResult);
	});

	it("should label the end of each line when the ends lie apart", async () => {
		const series = [GROSS, NET];

		const expectedResult = ["Gross margin 48.0%", "Net margin 24.0%"];

		const container = renderChart(series);
		await act(async () => {});
		const result = [
			...container.querySelectorAll('[data-slot="end-labels"] text'),
		].map((label) => label.textContent);

		expect(result).toEqual(expectedResult);
	});

	it("should draw no end label for a line when its latest period has no value", async () => {
		const series = [
			GROSS,
			{ ...NET, points: [...NET.points.slice(0, 4), { value: null }] },
		];

		const expectedResult = ["Gross margin 48.0%"];

		const container = renderChart(series);
		await act(async () => {});
		const result = [
			...container.querySelectorAll('[data-slot="end-labels"] text'),
		].map((label) => label.textContent);

		expect(result).toEqual(expectedResult);
	});

	it("should decide against end labels when the labels take more than a third of the chart width", async () => {
		chartWidth = 320;
		const series = [GROSS, NET];

		const expectedResult = "false";

		const container = renderChart(series);
		await act(async () => {});
		const result = container
			.querySelector('[data-slot="end-labels"]')
			?.getAttribute("data-fits");

		expect(result).toBe(expectedResult);
	});

	it("should name each series and the derived quarter in the legend when two series hold a derived value", () => {
		const series = [
			GROSS,
			{
				...NET,
				points: [...NET.points.slice(0, 4), { value: 0.24, derived: true }],
			},
		];

		const expectedResult = ["Gross margin", "Net margin", "Derived quarter"];

		const result = [...renderChart(series).querySelectorAll("li")].map(
			(entry) => entry.textContent,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should leave a line out of the legend when it has no value", () => {
		const empty = seriesOf(
			"Operating margin",
			FIVE_YEARS.map(() => ({ value: null })),
		);

		const expectedResult = ["Gross margin", "Net margin"];

		const result = [
			...renderChart([GROSS, empty, NET]).querySelectorAll("li"),
		].map((entry) => entry.textContent);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the color of a line when a line before it has no value", () => {
		const empty = seriesOf(
			"Operating margin",
			FIVE_YEARS.map(() => ({ value: null })),
		);

		const expectedResult = ["var(--chart-1)", "var(--chart-3)"];

		const result = [
			...renderChart([GROSS, empty, NET]).querySelectorAll<HTMLElement>(
				"li span",
			),
		].map((swatch) => swatch.style.backgroundColor);

		expect(result).toEqual(expectedResult);
	});

	it("should start the value axis near the values when the axis need not hold zero", () => {
		const series = [
			seriesOf(
				"Shares",
				[24.9e9, 25e9, 24.7e9, 24.6e9, 24.5e9].map((value) => ({ value })),
			),
		];

		const expectedResult = "24.4B";

		const result = renderChart(series, false).querySelector(
			".recharts-yAxis-tick-labels text",
		)?.textContent;

		expect(result).toBe(expectedResult);
	});
});

describe("PeriodLineChart with a tinted gap and a readout", () => {
	/** Renders the two margins with the tint, the readout, and their own colors. */
	function renderTinted(series: ChartSeries[]) {
		return render(
			<PeriodLineChart
				label="Margins"
				periods={FIVE_YEARS}
				series={series}
				colors={["var(--positive)", "var(--negative)"]}
				tintsGap
				readout
			/>,
		).container;
	}

	it("should draw one tint piece per segment when the lines do not cross", () => {
		const expectedResult = 4;

		const result = renderTinted([GROSS, NET]).querySelectorAll(
			'[data-slot="gap-tint"] path',
		).length;

		expect(result).toBe(expectedResult);
	});

	it("should draw two tint pieces for a segment when the lines cross in it", () => {
		const crossing = seriesOf(
			"Crossing",
			[0.1, 0.5, 0.5, 0.5, 0.5].map((value) => ({ value })),
		);

		const expectedResult = 5;

		const result = renderTinted([crossing, NET]).querySelectorAll(
			'[data-slot="gap-tint"] path',
		).length;

		expect(result).toBe(expectedResult);
	});

	it("should fade only the tint pieces under the faded line when the lines cross", async () => {
		const crossing = seriesOf(
			"Crossing",
			[0.1, 0.5, 0.5, 0.5, 0.5].map((value) => ({ value })),
		);
		const container = renderTinted([crossing, NET]);
		const net = [...container.querySelectorAll("button")].find((button) =>
			button.textContent?.startsWith("Net margin"),
		);
		await act(async () => net?.click());

		const expectedResult = ["1", ...Array(4).fill(String(FADED_OPACITY))];

		const result = [
			...container.querySelectorAll('[data-slot="gap-tint"] path'),
		].map((path) => path.getAttribute("opacity"));

		expect(result).toEqual(expectedResult);
	});

	it("should state the latest value of each line in the legend when the chart has a readout", () => {
		const expectedResult = "Gross margin, 48.0%Net margin, 24.0%";

		const result = renderTinted([GROSS, NET]).querySelector(
			'[data-slot="series-legend"]',
		)?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should state a dash in the legend when the latest period has no value", () => {
		const open = seriesOf(
			"Open",
			[0.1, 0.2, 0.3, 0.4, null].map((value) => ({ value })),
		);

		const expectedResult = "Gross margin, 48.0%Open, —";

		const result = renderTinted([GROSS, open]).querySelector(
			'[data-slot="series-legend"]',
		)?.textContent;

		expect(result).toBe(expectedResult);
	});
});

describe("gapPieces", () => {
	it("should give one piece under the top line when the lines do not cross", () => {
		const expectedResult = [
			{
				top: 0,
				points: [
					[0, 8],
					[1, 9],
					[1, 4],
					[0, 3],
				],
			},
		];

		const result = gapPieces([8, 9], [3, 4]);

		expect(result).toEqual(expectedResult);
	});

	it("should split the segment into two triangles at the crossing when the lines cross", () => {
		const expectedResult = [
			{
				top: 0,
				points: [
					[0, 8],
					[0.5, 5.5],
					[0, 3],
				],
			},
			{
				top: 1,
				points: [
					[0.5, 5.5],
					[1, 3],
					[1, 8],
				],
			},
		];

		const result = gapPieces([8, 3], [3, 8]);

		expect(result).toEqual(expectedResult);
	});

	it("should give no piece when a line has no value at one end of the segment", () => {
		const expectedResult: GapPiece[] = [];

		const result = gapPieces([null, 8], [3, 4]);

		expect(result).toEqual(expectedResult);
	});
});
