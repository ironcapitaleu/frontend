import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ChartPeriod, ChartSeries } from "./ChartCard";
import { gapBand, PeriodLineChart } from "./PeriodLineChart";

/** The size that every element reports, so Recharts draws in jsdom. jsdom lays out nothing. */
let chartWidth = 800;

beforeEach(() => {
	chartWidth = 800;
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe() {}
			unobserve() {}
			disconnect() {}
		},
	);
	vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
		() => new DOMRect(0, 0, chartWidth, 256),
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

describe("gapBand", () => {
	it("should span from the other line to the top line when the top line lies above", () => {
		const expectedResult = [3, 8];

		const result = gapBand([8, 3], 0);

		expect(result).toEqual(expectedResult);
	});

	it("should have no height when the other line lies above", () => {
		const expectedResult = [8, 8];

		const result = gapBand([3, 8], 0);

		expect(result).toEqual(expectedResult);
	});

	it("should give null when a line has no value", () => {
		const expectedResult = null;

		const result = gapBand([null, 8], 1);

		expect(result).toBe(expectedResult);
	});
});
