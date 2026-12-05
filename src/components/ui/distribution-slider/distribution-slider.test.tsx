import { fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { render, screen } from "@/test/render";

import {
	DistributionSlider,
	type DistributionSliderProps,
	binValues,
	describeRange,
	selectBins,
} from ".";

const oneDecimal = (value: number) => value.toFixed(1);

describe("binValues", () => {
	it("should count each value into its equal-width bin when all values are inside the range", () => {
		const expectedResult = [2, 1, 0, 1];

		const result = binValues([1, 9, 12, 35], 0, 40, 4);

		expect(result).toEqual(expectedResult);
	});

	it("should skip null entries when some values are missing", () => {
		const expectedResult = [1, 0];

		const result = binValues([null, 3, null], 0, 10, 2);

		expect(result).toEqual(expectedResult);
	});

	it("should put outliers into the edge bins when values fall outside the range", () => {
		const expectedResult = [1, 0, 2];

		const result = binValues([-5, 30, 99], 0, 30, 3);

		expect(result).toEqual(expectedResult);
	});

	it("should return empty bins when the list is empty", () => {
		const expectedResult = [0, 0, 0];

		const result = binValues([], 0, 10, 3);

		expect(result).toEqual(expectedResult);
	});

	it("should return no bins when the count is negative", () => {
		const expectedResult: number[] = [];

		const result = binValues([1, 2], 0, 10, -1);

		expect(result).toEqual(expectedResult);
	});

	it("should return no bins when the count is fractional", () => {
		const expectedResult: number[] = [];

		const result = binValues([1, 2], 0, 10, 2.5);

		expect(result).toEqual(expectedResult);
	});

	it("should return no bins when the count is zero", () => {
		const expectedResult: number[] = [];

		const result = binValues([1, 2], 0, 10, 0);

		expect(result).toEqual(expectedResult);
	});

	it("should skip NaN and infinite entries when a metric is not a number", () => {
		const expectedResult = [1, 0];

		const result = binValues(
			[Number.NaN, 3, Number.POSITIVE_INFINITY],
			0,
			10,
			2,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should return empty bins when the range is empty", () => {
		const expectedResult = [0, 0];

		const result = binValues([5, 5], 5, 5, 2);

		expect(result).toEqual(expectedResult);
	});
});

describe("selectBins", () => {
	it("should mark only the bins inside the range when the upper thumb has moved", () => {
		const expectedResult = [true, true, false, false];

		const result = selectBins(4, [0, 20], 0, 40);

		expect(result).toEqual(expectedResult);
	});

	it("should leave a bin unmarked when the thumb stops inside it", () => {
		const expectedResult = [true, false, false, false];

		const result = selectBins(4, [0, 19], 0, 40);

		expect(result).toEqual(expectedResult);
	});

	it("should mark nine of eighteen bins when the upper thumb sits halfway on an inexact bin width", () => {
		const expectedResult = 9;

		const result = selectBins(18, [0, 20], 0, 40).filter(Boolean).length;

		expect(result).toBe(expectedResult);
	});

	it("should mark the bin that ends on the thumb when its edge sums a hair past it", () => {
		const expectedResult = 12;

		const result = selectBins(24, [0, 20], 0, 40).filter(Boolean).length;

		expect(result).toBe(expectedResult);
	});

	it("should mark no bin when the range covers the whole track", () => {
		const expectedResult = 0;

		const result = selectBins(18, [0, 40], 0, 40).filter(Boolean).length;

		expect(result).toBe(expectedResult);
	});
});

describe("describeRange", () => {
	it("should read Any when both thumbs rest at the ends", () => {
		const expectedResult = "Any";

		const result = describeRange([0, 40], 0, 40, oneDecimal);

		expect(result).toBe(expectedResult);
	});

	it("should state an upper bound when only the upper thumb moved", () => {
		const expectedResult = "≤ 20.0";

		const result = describeRange([0, 20], 0, 40, oneDecimal);

		expect(result).toBe(expectedResult);
	});

	it("should state a lower bound when only the lower thumb moved", () => {
		const expectedResult = "≥ 2.0";

		const result = describeRange([2, 8], 0, 8, oneDecimal);

		expect(result).toBe(expectedResult);
	});

	it("should state both bounds when both thumbs moved", () => {
		const expectedResult = "5.0 – 15.0";

		const result = describeRange([5, 15], 0, 40, oneDecimal);

		expect(result).toBe(expectedResult);
	});
});

/** Renders a P/E slider over 0 to 40 with `overrides` on top, and returns its change handler. */
function renderSlider(overrides: Partial<DistributionSliderProps> = {}) {
	const onValueChange = vi.fn();
	render(
		<DistributionSlider
			label="P/E"
			values={[4, 12, 18, 25, 33, null]}
			min={0}
			max={40}
			value={[0, 40]}
			onValueChange={onValueChange}
			{...overrides}
		/>,
	);
	return onValueChange;
}

/** The accessible names of the thumbs, left to right. */
function thumbNames(): string[] {
	return screen
		.getAllByRole("slider")
		.map((thumb) => thumb.getAttribute("aria-label") ?? "");
}

describe("DistributionSlider", () => {
	it("should name a minimum and a maximum thumb when the reader sets both bounds", () => {
		renderSlider();

		const expectedResult = ["P/E minimum", "P/E maximum"];

		const result = thumbNames();

		expect(result).toEqual(expectedResult);
	});

	it("should name one maximum thumb when the reader sets the upper bound only", () => {
		renderSlider({ bounds: "upper" });

		const expectedResult = ["P/E maximum"];

		const result = thumbNames();

		expect(result).toEqual(expectedResult);
	});

	it("should name one minimum thumb when the reader sets the lower bound only", () => {
		renderSlider({ bounds: "lower" });

		const expectedResult = ["P/E minimum"];

		const result = thumbNames();

		expect(result).toEqual(expectedResult);
	});

	it("should keep the upper end at the maximum when the single lower thumb moves", () => {
		const onValueChange = renderSlider({ bounds: "lower" });

		const expectedResult = [1, 40];

		fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
		const result = onValueChange.mock.lastCall?.[0];

		expect(result).toEqual(expectedResult);
	});

	it("should keep the lower end at the minimum when the single upper thumb moves", () => {
		const onValueChange = renderSlider({ bounds: "upper" });

		const expectedResult = [0, 39];

		fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowLeft" });
		const result = onValueChange.mock.lastCall?.[0];

		expect(result).toEqual(expectedResult);
	});

	it("should report both ends when the minimum thumb of a two-thumb slider moves", () => {
		const onValueChange = renderSlider();

		const expectedResult = [1, 40];

		fireEvent.keyDown(screen.getByRole("slider", { name: "P/E minimum" }), {
			key: "ArrowRight",
		});
		const result = onValueChange.mock.lastCall?.[0];

		expect(result).toEqual(expectedResult);
	});

	it("should state the bound in the readout when the range is narrowed", () => {
		renderSlider({ value: [0, 20] });

		const expectedResult = "≤ 20.0";

		const result = document.querySelector("output")?.textContent;

		expect(result).toBe(expectedResult);
	});
});
