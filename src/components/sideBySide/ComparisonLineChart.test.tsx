import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import type { IsoDate } from "@/lib/company/types";
import { ComparisonLineChart } from "./ComparisonLineChart";
import type { ComparisonLine } from "./comparisonChart";

/** A line with one point per `[end, value]` pair, in `slot`. */
function lineOf(
	name: string,
	slot: number,
	points: readonly [string, number | null][],
): ComparisonLine {
	return {
		ticker: name.toUpperCase(),
		name,
		slot,
		fiscalYearEndMonth: null,
		points: points.map(([periodEnd, value]) => ({
			periodEnd: periodEnd as IsoDate,
			value,
			isCalculated: false,
		})),
		format: (value) => `$${value}B`,
	};
}

const NVIDIA = lineOf("NVIDIA", 1, [
	["2016-01-31", 5],
	["2017-01-29", 7],
]);
const AMAZON = lineOf("Amazon", 2, [
	["2016-12-31", 136],
	["2017-12-31", null],
]);

/** Returns the name and the end date of each row of the tooltip. */
function tooltipEnds() {
	return [
		...document.querySelectorAll('[data-slot="comparison-tooltip"] dt'),
	].map(
		(name) => `${name.textContent} ${name.nextElementSibling?.textContent}`,
	);
}

/** Presses Tab until the plot holds the keyboard focus. The entries of the strip come first. */
async function tabToPlot(user: ReturnType<typeof userEvent.setup>) {
	while (document.activeElement?.getAttribute("role") !== "group") {
		await user.tab();
	}
}

describe("ComparisonLineChart", () => {
	it("should show each company with its latest value in the strip when the chart has two lines", () => {
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);

		const expectedResult = [
			"NVIDIA$7Bended 2017-01-29",
			"Amazon$136Bended 2016-12-31",
		];

		const result = screen
			.getAllByRole("listitem")
			.map((item) => item.textContent);

		expect(result).toEqual(expectedResult);
	});

	it("should read no value in the strip when a company has no value", () => {
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, lineOf("Amazon", 2, [["2016-12-31", null]])]}
				period="annual"
			/>,
		);

		const expectedResult = "Amazonno value";

		const result = screen.getAllByRole("listitem")[1].textContent;

		expect(result).toBe(expectedResult);
	});

	it("should name the left-out points under the plot when the log scale leaves out a loss", () => {
		render(
			<ComparisonLineChart
				label="Net income"
				lines={[lineOf("Amazon", 1, [["2022-12-31", -2.7]])]}
				period="annual"
				scale="log"
			/>,
		);

		const expectedResult =
			"The log scale leaves out values of 0 or less: Amazon, ended 2022-12-31.";

		const result = screen.getByText(/The log scale/).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should name each gap under the plot when a line misses quarters between two values", () => {
		render(
			<ComparisonLineChart
				label="Free cash flow"
				lines={[
					lineOf("NVIDIA", 1, [
						["2022-05-01", 1],
						["2022-07-31", null],
						["2022-10-30", null],
						["2023-01-29", 2],
					]),
				]}
				period="quarterly"
			/>,
		);

		const expectedResult =
			"The company files hold no value for NVIDIA, Q3 2022 to Q4 2022.";

		const result = screen.getByText(/hold no value for/).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should name no gap when a small chart misses a value between two values", () => {
		render(
			<ComparisonLineChart
				label="Free cash flow"
				lines={[
					lineOf("NVIDIA", 1, [
						["2021-01-31", 1],
						["2022-01-30", null],
						["2023-01-29", 2],
					]),
				]}
				period="annual"
				size="small"
			/>,
		);

		const expectedResult = null;

		const result = screen.queryByText(/hold no value for/);

		expect(result).toBe(expectedResult);
	});

	it("should show the first period end when the keyboard focuses the plot", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);
		await tabToPlot(user);

		const expectedResult = ["NVIDIA 2016-01-31"];

		const result = tooltipEnds();

		expect(result).toEqual(expectedResult);
	});

	it("should move to the next period end when the right arrow is pressed", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);
		await tabToPlot(user);
		await user.keyboard("{ArrowRight}");

		const expectedResult = ["NVIDIA 2017-01-29", "Amazon 2016-12-31"];

		const result = tooltipEnds();

		expect(result).toEqual(expectedResult);
	});

	it("should read no value when the period of a company has no value", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart label="Revenue" lines={[AMAZON]} period="annual" />,
		);
		await tabToPlot(user);
		await user.keyboard("{ArrowRight}");

		const expectedResult = "no value";

		const result = document.querySelector(
			'[data-slot="comparison-tooltip"] dd:last-of-type',
		)?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should move back when the left arrow is pressed", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);
		await tabToPlot(user);
		await user.keyboard("{ArrowRight}{ArrowLeft}");

		const expectedResult = ["NVIDIA 2016-01-31"];

		const result = tooltipEnds();

		expect(result).toEqual(expectedResult);
	});

	it("should hide the tooltip when Escape is pressed", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);
		await tabToPlot(user);
		await user.keyboard("{Escape}");

		const expectedResult: string[] = [];

		const result = tooltipEnds();

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["claim Escape when it clears the focus", 1, true],
		["leave Escape to the page when no company has the focus", 0, false],
	])("should %s", async (_name, clicks, expectedResult) => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);
		const amazon = screen.getByRole("button", { name: /^Amazon/ });
		for (let click = 0; click < clicks; click++) await user.click(amazon);

		const result = !fireEvent.keyDown(amazon, { key: "Escape" });

		expect(result).toBe(expectedResult);
	});

	it.each([
		["claim Escape when it hides the tooltip", [], true],
		["leave Escape to the page when no tooltip shows", ["{Escape}"], false],
	])("should %s", async (_name, keys, expectedResult) => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);
		await tabToPlot(user);
		for (const key of keys) await user.keyboard(key);
		const plot = document.activeElement ?? document.body;

		const result = !fireEvent.keyDown(plot, { key: "Escape" });

		expect(result).toBe(expectedResult);
	});

	it("should hide the tooltip when the focus leaves the plot", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);
		await tabToPlot(user);
		await user.tab();

		const expectedResult: string[] = [];

		const result = tooltipEnds();

		expect(result).toEqual(expectedResult);
	});

	it("should announce the period ends when the right arrow moves the tooltip", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);
		await tabToPlot(user);
		await user.keyboard("{ArrowRight}");

		const expectedResult =
			"2016-12-31. NVIDIA, ended 2017-01-29, $7B. Amazon, ended 2016-12-31, $136B";

		const result = document.querySelector("[aria-live]")?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should announce nothing when the pointer moves over the plot after a keyboard stop", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);
		await tabToPlot(user);
		fireEvent.pointerMove(screen.getByRole("group", { name: "Revenue" }));

		const expectedResult = "";

		const result = document.querySelector("[aria-live]")?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should change the announcement when the right arrow moves to a stop with the same periods", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);
		await tabToPlot(user);
		await user.keyboard("{ArrowRight}");
		const before = document.querySelector("[aria-live]")?.textContent;
		await user.keyboard("{ArrowRight}");

		const expectedResult = false;

		const result =
			document.querySelector("[aria-live]")?.textContent === before;

		expect(result).toBe(expectedResult);
	});

	it("should say the files hold no values when no line has a value", () => {
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[lineOf("Apple", 1, [["2024-12-31", null]])]}
				period="annual"
			/>,
		);

		const expectedResult = "The company files hold no values for this chart.";

		const result = document.querySelector(
			'[data-slot="comparison-line-chart"]',
		)?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should name the month of the stop in the tooltip title when the keyboard focuses the plot", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);
		await tabToPlot(user);

		const expectedResult = "Nearest fiscal year ends to January 2016";

		const result = document.querySelector(
			'[data-slot="comparison-tooltip"] p',
		)?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should show the strip when the chart has one line", () => {
		render(
			<ComparisonLineChart label="Revenue" lines={[NVIDIA]} period="annual" />,
		);

		const expectedResult = 1;

		const result = screen.getAllByRole("listitem").length;

		expect(result).toBe(expectedResult);
	});

	it("should invite a tap on a quarter when the periods are quarters", () => {
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA]}
				period="quarterly"
			/>,
		);

		const expectedResult = "Tap the chart to read a quarter";

		const result = document.querySelector(
			'[data-slot="comparison-tooltip-hint"]',
		)?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should head the strip with the latest quarter when the periods are quarters", () => {
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA]}
				period="quarterly"
			/>,
		);

		const expectedResult = "Latest quarter";

		const result = screen
			.getByRole("region", { name: "Legend" })
			.querySelector("p")?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should name the quarter ends in the tooltip title when the periods are quarters", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA]}
				period="quarterly"
			/>,
		);
		await tabToPlot(user);

		const expectedResult = "Nearest quarter ends to January 2016";

		const result = document.querySelector(
			'[data-slot="comparison-tooltip"] p',
		)?.textContent;

		expect(result).toBe(expectedResult);
	});
	it("should press the strip entry of a company when it is clicked", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);
		await user.click(screen.getByRole("button", { name: /^Amazon/ }));

		const expectedResult = "true";

		const result = screen
			.getByRole("button", { name: /^Amazon/ })
			.getAttribute("aria-pressed");

		expect(result).toBe(expectedResult);
	});

	it("should fade the other strip entries when a company is focused", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);
		await user.click(screen.getByRole("button", { name: /^Amazon/ }));

		const expectedResult = true;

		const result = screen
			.getByRole("button", { name: /^NVIDIA/ })
			.classList.contains("opacity-25");

		expect(result).toBe(expectedResult);
	});

	it("should clear the focus when Show all is pressed", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);
		await user.click(screen.getByRole("button", { name: /^Amazon/ }));
		await user.click(screen.getByRole("button", { name: "Show all" }));

		const expectedResult = 0;

		const result = screen.queryAllByRole("button", { pressed: true }).length;

		expect(result).toBe(expectedResult);
	});
});
