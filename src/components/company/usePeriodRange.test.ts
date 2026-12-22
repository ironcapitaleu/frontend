import type * as React from "react";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PeriodRange } from "./periodRange";
import { usePeriodRange } from "./usePeriodRange";

const PERIODS = ["2025-03-31", "2025-06-30", "2025-09-30", "2025-12-31"].map(
	(end, index) => ({ label: `Q${index + 1}`, end }),
);

/** Slots 10 px wide from the left edge of the plot, so a point at `x` lies in slot `x / 10`. */
const SLOTS = { firstSlot: 0, slotWidth: 10 };

/** Builds a plot that holds a Recharts surface at the left edge of the page. */
function plotRef(): React.RefObject<HTMLElement> {
	const plot = document.createElement("div");
	const surface = document.createElement("div");
	surface.className = "recharts-surface";
	plot.append(surface);
	document.body.append(plot);
	return { current: plot };
}

/** A pointer event in the middle of slot `slot`. Its target cannot capture the pointer, as in a test. */
function pointer(slot: number, pointerType = "mouse", button = 0) {
	return {
		clientX: slot * 10 + 5,
		pointerType,
		button,
		pointerId: 1,
		currentTarget: {
			hasPointerCapture: () => false,
			setPointerCapture: () => {
				throw new Error("No active pointer");
			},
		},
	} as unknown as React.PointerEvent;
}

function key(name: string, shiftKey = true) {
	return { key: name, shiftKey } as React.KeyboardEvent;
}

/** Renders the hook with `range` and returns it with its plot, a card that keeps the range, and the spy that gets each picked range. */
function picking(range: PeriodRange | null = null) {
	const onRange = vi.fn<(range: PeriodRange | null) => void>();
	const plot = plotRef();
	const keeper = plotRef();
	const { result, unmount } = renderHook(() =>
		usePeriodRange({
			plot,
			periods: PERIODS,
			range,
			onRange,
			keepOn: [keeper],
		}),
	);
	return { result, unmount, onRange, plot, keeper };
}

/** Sends a click from inside `element`. */
function clickIn(element: HTMLElement | null) {
	element?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("usePeriodRange", () => {
	it("should clear the range when the chart leaves the page", () => {
		const { unmount, onRange } = picking({
			from: "2025-03-31",
			to: "2025-09-30",
		});

		const expectedResult = null;

		unmount();
		const result = onRange.mock.lastCall?.[0];

		expect(result).toBe(expectedResult);
	});

	it("should clear the range when the chart leaves the page after the reader picks a range", () => {
		const onRange = vi.fn<(range: PeriodRange | null) => void>();
		const plot = plotRef();
		const { rerender, unmount } = renderHook(
			({ range }: { range: PeriodRange | null }) =>
				usePeriodRange({ plot, periods: PERIODS, range, onRange }),
			{ initialProps: { range: null as PeriodRange | null } },
		);
		rerender({ range: { from: "2025-03-31", to: "2025-09-30" } });

		const expectedResult = null;

		unmount();
		const result = onRange.mock.lastCall?.[0];

		expect(result).toBe(expectedResult);
	});

	it("should not call back when the chart leaves the page after the reader clears the range", () => {
		const onRange = vi.fn<(range: PeriodRange | null) => void>();
		const plot = plotRef();
		const { rerender, unmount } = renderHook(
			({ range }: { range: PeriodRange | null }) =>
				usePeriodRange({ plot, periods: PERIODS, range, onRange }),
			{
				initialProps: {
					range: { from: "2025-03-31", to: "2025-09-30" } as PeriodRange | null,
				},
			},
		);
		rerender({ range: null });

		const expectedResult = 0;

		unmount();
		const result = onRange.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should not call back when the chart leaves the page without a range", () => {
		const { unmount, onRange } = picking();

		const expectedResult = 0;

		unmount();
		const result = onRange.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should pick the periods from the press to the release when the mouse drags", () => {
		const { result, onRange } = picking();

		const expectedResult = { from: "2025-06-30", to: "2025-12-31" };

		act(() => {
			result.current.start(pointer(1), SLOTS);
			result.current.move(pointer(2), SLOTS);
			result.current.move(pointer(3), SLOTS);
			result.current.end(pointer(3), SLOTS);
		});

		expect(onRange).toHaveBeenLastCalledWith(expectedResult);
	});

	it("should clear the range when the mouse presses and releases on one period", () => {
		const { result, onRange } = picking();

		act(() => {
			result.current.start(pointer(2), SLOTS);
			result.current.end(pointer(2), SLOTS);
		});

		expect(onRange).toHaveBeenLastCalledWith(null);
	});

	it("should report a drag before the next render when the mouse presses", () => {
		const { result: hook } = picking();

		let result = false;
		act(() => {
			hook.current.start(pointer(1), SLOTS);
			result = hook.current.isDragging();
		});

		expect(result).toBe(true);
	});

	it("should end the drag when the browser cancels the pointer", () => {
		const { result } = picking();

		act(() => {
			result.current.start(pointer(1), SLOTS);
			result.current.cancel();
		});

		expect(result.current.dragging).toBe(false);
	});

	it("should start no drag when a touch presses", () => {
		const { result: hook } = picking();

		const result = hook.current.start(pointer(1, "touch"), SLOTS);

		expect(result).toBe(false);
	});

	it("should start no drag when a button other than the main one presses", () => {
		const { result: hook } = picking();

		const result = hook.current.start(pointer(1, "mouse", 2), SLOTS);

		expect(result).toBe(false);
	});

	it("should pick nothing when the pointer moves without a drag", () => {
		const { result, onRange } = picking();

		act(() => result.current.move(pointer(2), SLOTS));

		expect(onRange).not.toHaveBeenCalled();
	});

	it("should pick the periods between two taps when a touch taps twice", () => {
		const { result, onRange } = picking();

		const expectedResult = { from: "2025-03-31", to: "2025-09-30" };

		act(() => {
			result.current.end(pointer(2, "touch"), SLOTS);
			result.current.end(pointer(0, "touch"), SLOTS);
		});

		expect(onRange).toHaveBeenLastCalledWith(expectedResult);
	});

	it("should hold the period of the first tap when a touch taps once", () => {
		const { result } = picking();

		act(() => result.current.end(pointer(2, "touch"), SLOTS));

		expect(result.current.tapAnchor).toBe(2);
	});

	it("should reach one period further on each press when Shift and the right arrow are held", () => {
		const { result, onRange } = picking();

		const expectedResult = { from: "2025-06-30", to: "2025-12-31" };

		act(() => {
			result.current.key(key("ArrowRight"), 1);
			result.current.key(key("ArrowRight"), 2);
		});

		expect(onRange).toHaveBeenLastCalledWith(expectedResult);
	});

	it("should start from the period that the keyboard reaches when Shift was let go", () => {
		const { result, onRange } = picking();

		const expectedResult = { from: "2025-03-31", to: "2025-06-30" };

		act(() => {
			result.current.key(key("ArrowRight"), 2);
			result.current.releaseKeys();
			result.current.key(key("ArrowLeft"), 1);
		});

		expect(onRange).toHaveBeenLastCalledWith(expectedResult);
	});

	it("should pick nothing when an arrow key comes without Shift", () => {
		const { result, onRange } = picking();

		act(() => result.current.key(key("ArrowRight", false), 1));

		expect(onRange).not.toHaveBeenCalled();
	});

	it("should clear the range when Escape is pressed", () => {
		const { onRange } = picking({ from: "2025-03-31", to: "2025-06-30" });

		act(() => {
			document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
		});

		expect(onRange).toHaveBeenLastCalledWith(null);
	});

	it("should claim Escape when it clears the range", () => {
		picking({ from: "2025-03-31", to: "2025-06-30" });
		const press = new KeyboardEvent("keydown", {
			key: "Escape",
			cancelable: true,
		});

		const expectedResult = true;

		act(() => {
			document.dispatchEvent(press);
		});
		const result = press.defaultPrevented;

		expect(result).toBe(expectedResult);
	});

	it("should keep the range when a click lands inside the plot", () => {
		const { onRange, plot } = picking({ from: "2025-03-31", to: "2025-06-30" });

		act(() => clickIn(plot.current));

		expect(onRange).not.toHaveBeenCalled();
	});

	it("should keep the range when a click lands inside an element that keeps it", () => {
		const { onRange, keeper } = picking({
			from: "2025-03-31",
			to: "2025-06-30",
		});

		act(() => clickIn(keeper.current));

		expect(onRange).not.toHaveBeenCalled();
	});

	it("should start the keyboard from the period it reaches when Escape cleared the range", () => {
		const { result, onRange } = picking({
			from: "2025-03-31",
			to: "2025-06-30",
		});

		const expectedResult = { from: "2025-09-30", to: "2025-12-31" };

		act(() => {
			result.current.key(key("ArrowRight"), 0);
			document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
			result.current.key(key("ArrowRight"), 2);
		});

		expect(onRange).toHaveBeenLastCalledWith(expectedResult);
	});

	it("should clear the range when a click lands outside the plot", () => {
		const { onRange } = picking({ from: "2025-03-31", to: "2025-06-30" });

		act(() => {
			document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		});

		expect(onRange).toHaveBeenLastCalledWith(null);
	});
});
