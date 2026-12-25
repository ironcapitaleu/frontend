import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PeriodBarChart } from "./PeriodBarChart";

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

describe("PeriodBarChart", () => {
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
