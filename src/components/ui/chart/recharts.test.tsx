import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { act, render, screen } from "../../../test/render";

/** Makes a page with a chart that loads `library` in place of Recharts. The chart is new for each `company`. */
async function pageWithLibrary(library: () => Promise<object>) {
	vi.resetModules();
	vi.doMock("./rechartsParts", library);
	const { ChartContainer } = await import("./chart");
	const { BarChart } = await import("./recharts");
	return (company: string, title = company) => (
		<>
			<h1>{title}</h1>
			<ChartContainer key={company} config={{}}>
				<BarChart data={[]} />
			</ChartContainer>
		</>
	);
}

/** What the reader sees of a chart: the text in its place, the chart, or nothing yet. */
function chartState() {
	const failure = document.querySelector("[data-chart-failed]");
	if (failure !== null) return failure.textContent;
	return document.querySelector(".recharts-responsive-container")
		? "chart"
		: "empty";
}

describe("recharts", () => {
	beforeEach(() => {
		// React and the log write the failures of these tests to the console.
		vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.doUnmock("./rechartsParts");
		vi.restoreAllMocks();
	});

	it("should say how to get the chart when the code of Recharts does not load", async () => {
		const page = await pageWithLibrary(() => Promise.reject(new Error("404")));

		const expectedResult = "The chart did not load. Reload the page.";

		await act(async () => {
			render(page("AAPL"));
		});
		const result = chartState();

		expect(result).toBe(expectedResult);
	});

	it("should draw the chart of the next page when only the first load of Recharts failed", async () => {
		let isOnline = false;
		const page = await pageWithLibrary(() =>
			isOnline
				? vi.importActual("./rechartsParts")
				: Promise.reject(new Error("404")),
		);
		const { forgetFailedPages } = await import(
			"../../../lib/pages/pageOnDemand"
		);
		const { rerender } = render(page("AAPL"));
		await act(async () => {});

		const expectedResult = "chart";

		isOnline = true;
		// The route does this on each change of page.
		forgetFailedPages();
		await act(async () => rerender(page("MSFT")));
		await act(async () => {
			await vi.dynamicImportSettled();
		});
		const result = chartState();

		expect(result).toBe(expectedResult);
	});

	it("should draw no chart when the code of Recharts arrives during a travel", async () => {
		const page = await pageWithLibrary(() =>
			vi.importActual("./rechartsParts"),
		);
		// The modules are new for each test, so the travel belongs to the new ones.
		const { setTraveling } = await import("../../../lib/brand/still");
		setTraveling(true);

		const expectedResult = "empty";

		await act(async () => {
			render(page("AAPL"));
		});
		await act(async () => {
			await vi.dynamicImportSettled();
		});
		const result = chartState();

		expect(result).toBe(expectedResult);
	});

	it("should update the page around a chart when the code of Recharts is not there yet", async () => {
		const page = await pageWithLibrary(() => new Promise(() => {}));
		const { rerender } = render(page("AAPL", "Annual"));

		const expectedResult = "Quarterly";

		await act(async () => rerender(page("AAPL", "Quarterly")));
		const result = screen.getByRole("heading");

		expect(result).toHaveTextContent(expectedResult);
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
