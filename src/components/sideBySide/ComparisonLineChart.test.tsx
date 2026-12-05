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
	].map((row) => row.textContent);
}

describe("ComparisonLineChart", () => {
	it("should name each company in the legend when the chart has two lines", () => {
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);

		const expectedResult = ["NVIDIA", "Amazon"];

		const result = screen
			.getAllByRole("listitem")
			.map((item) => item.textContent);

		expect(result).toEqual(expectedResult);
	});

	it("should show no legend when the chart has one line", () => {
		render(
			<ComparisonLineChart label="Revenue" lines={[NVIDIA]} period="annual" />,
		);

		const expectedResult = null;

		const result = screen.queryByRole("list");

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

	it("should show the first period end when the keyboard focuses the plot", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart
				label="Revenue"
				lines={[NVIDIA, AMAZON]}
				period="annual"
			/>,
		);
		await user.tab();

		const expectedResult = ["NVIDIAended 2016-01-31"];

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
		await user.tab();
		await user.keyboard("{ArrowRight}");

		const expectedResult = ["NVIDIAended 2017-01-29", "Amazonended 2016-12-31"];

		const result = tooltipEnds();

		expect(result).toEqual(expectedResult);
	});

	it("should read no value when the period of a company has no value", async () => {
		const user = userEvent.setup();
		render(
			<ComparisonLineChart label="Revenue" lines={[AMAZON]} period="annual" />,
		);
		await user.tab();
		await user.keyboard("{ArrowRight}");

		const expectedResult = "no value";

		const result = document.querySelector(
			'[data-slot="comparison-tooltip"] dd',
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
		await user.tab();
		await user.keyboard("{ArrowRight}{ArrowLeft}");

		const expectedResult = ["NVIDIAended 2016-01-31"];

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
		await user.tab();
		await user.keyboard("{Escape}");

		const expectedResult: string[] = [];

		const result = tooltipEnds();

		expect(result).toEqual(expectedResult);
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
		await user.tab();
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
		await user.tab();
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
		await user.tab();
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
		await user.tab();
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
});
