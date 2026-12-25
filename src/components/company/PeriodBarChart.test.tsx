import { fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PeriodBarChart } from "./PeriodBarChart";
import type { PickedBar } from "./periodChart";

const CHART_WIDTH = 800;
const CHART_HEIGHT = 256;

beforeEach(() => {
	// jsdom lays out nothing, so every element reports one size and Recharts draws.
	vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
		() => new DOMRect(0, 0, CHART_WIDTH, CHART_HEIGHT),
	);
	vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(
		CHART_WIDTH,
	);
	vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(
		CHART_HEIGHT,
	);
});

afterEach(() => {
	vi.restoreAllMocks();
});

/** A chart of three share counts that end on `ends`. The first two periods share a label. */
function chartOf(ends: readonly string[]) {
	const labels = ["Q4 FY2019", "Q4 FY2019", "Q1 FY2020"];
	return (
		<PeriodBarChart
			label="Shares"
			periods={ends.map((end, index) => ({ label: labels[index], end }))}
			series={[
				{
					key: "shares",
					name: "Shares",
					points: [{ value: 100 }, { value: 110 }, { value: 120 }],
					format: String,
				},
			]}
			pinned={["2020-03-31"]}
		/>
	);
}

const DISTINCT_ENDS = ["2019-10-25", "2019-12-31", "2020-03-31"];
const REPEATED_END = ["2019-12-31", "2019-12-31", "2020-03-31"];

/** A chart of a segment with no value between two segments with values. */
function chartWithEmptySeries(onBarClick?: (bar: PickedBar) => void) {
	const seriesOf = (name: string, values: (number | null)[]) => ({
		key: name,
		name,
		points: values.map((value) => ({ value })),
		format: String,
	});
	return (
		<PeriodBarChart
			label="Operating income"
			periods={[
				{ label: "FY2024", end: "2024-12-31" },
				{ label: "FY2025", end: "2025-12-31" },
			]}
			series={[
				seriesOf("Insurance", [100, 110]),
				seriesOf("Pilot", [null, null]),
				seriesOf("Railroad", [50, 60]),
			]}
			onBarClick={onBarClick}
		/>
	);
}

/** Lists the legend entries as their name and the color of their swatch. */
function legendOf(container: HTMLElement): string[] {
	return [...container.querySelectorAll('[data-slot="series-legend"] li')].map(
		(entry) =>
			`${entry.textContent} ${entry.querySelector("span")?.style.backgroundColor}`,
	);
}

describe("PeriodBarChart", () => {
	it("should leave a series out of the legend and keep the other colors when it has no value", () => {
		const expectedResult = [
			"Insurance var(--chart-1)",
			"Railroad var(--chart-3)",
		];

		const { container } = render(chartWithEmptySeries());
		const result = legendOf(container);

		expect(result).toEqual(expectedResult);
	});

	it("should name the only drawn series in the legend when the other series have no value", () => {
		const points = [{ value: 100 }];
		const series = [
			{ key: "a", name: "Insurance", points, format: String },
			{ key: "b", name: "Pilot", points: [{ value: null }], format: String },
		];

		const expectedResult = ["Insurance var(--chart-1)"];

		const { container } = render(
			<PeriodBarChart
				label="Operating income"
				periods={[{ label: "FY2025", end: "2025-12-31" }]}
				series={series}
			/>,
		);
		const result = legendOf(container);

		expect(result).toEqual(expectedResult);
	});

	it("should give the place among all series when the reader clicks a bar after an empty series", () => {
		// jsdom lays out nothing, so each mark gets a box of its own: 20 px wide, 100 px apart in a period.
		vi.spyOn(SVGElement.prototype, "getBoundingClientRect").mockImplementation(
			function (this: SVGElement) {
				const { period, series } = this.dataset;
				return period === undefined
					? new DOMRect(0, 0, CHART_WIDTH, CHART_HEIGHT)
					: new DOMRect(
							100 + Number(period) * 400 + Number(series) * 100,
							100,
							20,
							100,
						);
			},
		);
		const onBarClick = vi.fn();
		const { container } = render(chartWithEmptySeries(onBarClick));
		const plot = container.querySelector(".recharts-wrapper") as HTMLElement;
		const expectedResult = { period: 1, series: 2 };

		fireEvent.click(plot, { clientX: 610, clientY: 150 });
		const result = onBarClick.mock.calls[0]?.[0];

		expect(result).toEqual(expectedResult);
	});

	it("should draw every bar when two periods share an end date", () => {
		const expectedResult = 3;

		const { container } = render(chartOf(REPEATED_END));
		const result = container.querySelectorAll("[data-period]").length;

		expect(result).toBe(expectedResult);
	});

	it("should drop the band of a pinned period when new data repeats an end date", () => {
		const bandsIn = (container: HTMLElement) =>
			container.querySelectorAll('[data-part="pinned"]').length;

		const expectedResult = { before: 1, after: 0 };

		const { container, rerender } = render(chartOf(DISTINCT_ENDS));
		const before = bandsIn(container);
		rerender(chartOf(REPEATED_END));
		const result = { before, after: bandsIn(container) };

		expect(result).toEqual(expectedResult);
	});
});
