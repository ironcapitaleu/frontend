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

describe("PeriodBarChart", () => {
	it("should draw every bar when the file repeats an end date", () => {
		const periods = [
			{ label: "Q4 FY2019", end: "2019-12-31" },
			{ label: "Q4 FY2019", end: "2019-12-31" },
			{ label: "Q1 FY2020", end: "2020-03-31" },
		];
		const series = [
			{
				key: "shares",
				name: "Shares",
				points: [{ value: 100 }, { value: 110 }, { value: 120 }],
				format: String,
			},
		];

		const expectedResult = 3;

		const { container } = render(
			<PeriodBarChart label="Shares" periods={periods} series={series} />,
		);
		const result = container.querySelectorAll("[data-period]").length;

		expect(result).toBe(expectedResult);
	});
});
