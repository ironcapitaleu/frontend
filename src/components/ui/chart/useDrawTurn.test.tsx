import { act, render, renderHook } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setTraveling } from "@/lib/brand/still";
import { useDrawTurn } from "./useDrawTurn";

/** The charts that drew, in their order. */
let drawn: string[] = [];

/** A chart whose frame starts at `top` in the window. */
function Chart({ name, top }: { name: string; top: number }) {
	const frame = useRef<HTMLDivElement>(null);
	const draws = useDrawTurn(frame);
	if (draws && !drawn.includes(name)) drawn.push(name);
	return <div ref={frame} data-top={top} />;
}

/** One chart on the screen between two charts below it. */
function renderCharts() {
	return render(
		<>
			<Chart name="second" top={2000} />
			<Chart name="first" top={100} />
			<Chart name="third" top={3000} />
		</>,
	);
}

describe("useDrawTurn", () => {
	beforeEach(() => {
		drawn = [];
		vi.useFakeTimers();
		vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
			function (this: Element) {
				const top = Number((this as HTMLElement).dataset.top);
				return { top, bottom: top + 256 } as DOMRect;
			},
		);
	});

	afterEach(() => {
		// The line of waiting charts belongs to the module, so each test leaves it empty.
		act(() => vi.runAllTimers());
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	it("should draw only the chart on the screen when the page first shows", () => {
		const expectedResult = ["first"];

		renderCharts();
		const result = drawn;

		expect(result).toEqual(expectedResult);
	});

	it("should draw one more chart when the browser had a turn", () => {
		renderCharts();

		const expectedResult = ["first", "second"];

		act(() => vi.advanceTimersToNextTimer());
		const result = drawn;

		expect(result).toEqual(expectedResult);
	});

	it("should draw every chart when nothing interrupts", () => {
		renderCharts();

		const expectedResult = ["first", "second", "third"];

		act(() => vi.runAllTimers());
		const result = drawn;

		expect(result).toEqual(expectedResult);
	});

	it("should draw no waiting chart when the mark travels", () => {
		renderCharts();
		setTraveling(true);

		const expectedResult = ["first"];

		act(() => vi.runAllTimers());
		const result = [...drawn];
		act(() => setTraveling(false));

		expect(result).toEqual(expectedResult);
	});

	it("should draw the waiting charts when the travel ended", () => {
		renderCharts();
		setTraveling(true);
		act(() => vi.runAllTimers());

		const expectedResult = ["first", "second", "third"];

		act(() => setTraveling(false));
		act(() => vi.runAllTimers());
		const result = drawn;

		expect(result).toEqual(expectedResult);
	});

	it("should draw the chart that the visitor scrolled to when another one waits before it", () => {
		const { container } = renderCharts();
		container.querySelector("[data-top='3000']")?.setAttribute("data-top", "0");

		const expectedResult = ["first", "third"];

		act(() => vi.advanceTimersToNextTimer());
		const result = drawn;

		expect(result).toEqual(expectedResult);
	});

	it("should give the next chart no turn when the code of the charts is not there yet", async () => {
		vi.resetModules();
		vi.doMock("./rechartsParts", () => new Promise(() => {}));
		const { useDrawTurn: useTurn } = await import("./useDrawTurn");
		const below = { current: document.createElement("div") };
		below.current.dataset.top = "2000";
		const { result: draws } = renderHook(() => useTurn(below));

		const expectedResult = false;

		act(() => vi.runAllTimers());
		const result = draws.current;
		vi.doUnmock("./rechartsParts");

		expect(result).toBe(expectedResult);
	});

	it("should draw a chart of the next page first when the old charts left the page", () => {
		const { unmount } = renderCharts();
		unmount();
		render(<Chart name="next" top={2000} />);

		const expectedResult = ["first", "next"];

		act(() => vi.advanceTimersToNextTimer());
		const result = drawn;

		expect(result).toEqual(expectedResult);
	});
});
