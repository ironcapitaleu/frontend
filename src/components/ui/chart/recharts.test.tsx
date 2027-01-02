import { afterEach, describe, expect, it, vi } from "vitest";

import { act, render, screen } from "../../../test/render";

/** Loads the chart again, with a library whose code is missing. */
async function chartWithoutLibrary() {
	vi.resetModules();
	vi.doMock("./rechartsParts", () => {
		throw new Error("404");
	});
	const { ChartContainer } = await import("./chart");
	const { BarChart } = await import("./recharts");
	return (
		<ChartContainer config={{}}>
			<BarChart data={[]} />
		</ChartContainer>
	);
}

describe("recharts", () => {
	afterEach(() => {
		vi.doUnmock("./rechartsParts");
	});

	it("should say how to get the chart when the code of Recharts does not load", async () => {
		const chart = await chartWithoutLibrary();

		const expectedResult = "The chart did not load. Reload the page.";

		await act(async () => {
			render(chart);
		});
		const result = screen.getByText(expectedResult);

		expect(result).toBeInTheDocument();
	});

	it("should name the part when it renders before the code of Recharts is there", async () => {
		vi.resetModules();
		const { useChartWidth } = await import("./recharts");

		const expectedResult =
			"[MissingChartCode] A part of a chart rendered outside ResponsiveContainer, Reason: 'useChartWidth'";

		const result = () => useChartWidth();

		expect(result).toThrow(expectedResult);
	});
});
