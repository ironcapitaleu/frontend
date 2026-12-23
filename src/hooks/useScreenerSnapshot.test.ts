import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode, useLayoutEffect } from "react";
import { describe, expect, it } from "vitest";

import { PageTravelContext } from "../contexts/PageTravelContext";
import { ScreenerSourceProvider } from "../contexts/ScreenerSourceContext";
import { FailedScreenerRequest } from "../lib/screener/errors";
import type {
	LoadOptions,
	ScreenerSnapshot,
	ScreenerSource,
} from "../lib/screener/source";
import { alwaysFailingScreenerSource } from "../test/fixtures/screener/always-failing";
import { alwaysLoadedScreenerSource } from "../test/fixtures/screener/always-loaded";
import { useScreenerSnapshot } from "./useScreenerSnapshot";

/** Renders `useScreenerSnapshot` inside a `ScreenerSourceProvider` that holds `source`. */
function renderSnapshot(source: ScreenerSource) {
	const wrapper = ({ children }: { children: ReactNode }) =>
		createElement(ScreenerSourceProvider, { source, children });
	return renderHook(() => useScreenerSnapshot(), { wrapper });
}

async function settled(hook: { current: { state: { status: string } } }) {
	await waitFor(() => {
		if (hook.current.state.status === "loading") throw new Error("loading");
	});
}

/** A source whose loads wait until the test answers them, by the order of the calls. */
function answeredByTest(): {
	source: ScreenerSource;
	answer: (index: number, outcome: "loaded" | "failed") => void;
} {
	const answers: ((outcome: "loaded" | "failed") => void)[] = [];
	const loaded = alwaysLoadedScreenerSource();
	const failing = alwaysFailingScreenerSource();
	return {
		source: {
			load: () =>
				new Promise((resolve) =>
					answers.push((outcome) =>
						resolve(outcome === "loaded" ? loaded.load() : failing.load()),
					),
				),
		},
		answer: (index, outcome) => answers[index]?.(outcome),
	};
}

/** Lets every pending promise settle, inside `act`. */
async function flushPromises() {
	await act(async () => {
		await new Promise((resolve) => setTimeout(resolve, 0));
	});
}

describe("useScreenerSnapshot", () => {
	it("should return the loading state when the source has not answered yet", () => {
		const source: ScreenerSource = { load: () => new Promise<never>(() => {}) };
		const { result: hook } = renderSnapshot(source);

		const expectedResult = { status: "loading" };

		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should return the loaded state with the date and the rows of the file when the source answers", async () => {
		const { result: hook } = renderSnapshot(alwaysLoadedScreenerSource());

		const expectedResult = { status: "loaded", asOf: "2026-12-04", rows: 6 };

		await settled(hook);
		const state = hook.current.state;
		const result = {
			status: state.status,
			asOf: state.status === "loaded" ? state.snapshot.asOf : null,
			rows: state.status === "loaded" ? state.snapshot.rows.length : null,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should return the failed state with the error of the source when the source rejects", async () => {
		const { result: hook } = renderSnapshot(alwaysFailingScreenerSource());

		const expectedResult = {
			status: "failed",
			error: new FailedScreenerRequest(),
		};

		await settled(hook);
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should return the failed state when the source throws instead of rejecting", async () => {
		const error = new Error("adapter defect");
		const source: ScreenerSource = {
			load: () => {
				throw error;
			},
		};
		const { result: hook } = renderSnapshot(source);

		const expectedResult = { status: "failed", error };

		await settled(hook);
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should return the loading state when retry is called after a failure", async () => {
		const { result: hook } = renderSnapshot(alwaysFailingScreenerSource());

		const expectedResult = { status: "loading" };

		await settled(hook);
		act(() => hook.current.retry());
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the answer of the latest attempt when an earlier attempt fails after it", async () => {
		const { source, answer } = answeredByTest();
		const { result: hook } = renderSnapshot(source);

		const expectedResult = "loaded";

		act(() => hook.current.retry());
		answer(1, "loaded");
		await settled(hook);
		answer(0, "failed");
		await flushPromises();
		const result = hook.current.state.status;

		expect(result).toBe(expectedResult);
	});

	it("should return the loaded state on the first render when the source loaded before", async () => {
		const source = alwaysLoadedScreenerSource();
		const { result: firstVisit, unmount } = renderSnapshot(source);

		const expectedResult = "loaded";

		await settled(firstVisit);
		unmount();
		const result = renderSnapshot(source).result.current.state.status;

		expect(result).toBe(expectedResult);
	});

	it("should load the file once when the hook mounts again with the same source", async () => {
		let loads = 0;
		const source: ScreenerSource = {
			load: () => {
				loads += 1;
				return alwaysLoadedScreenerSource().load();
			},
		};
		const { result: firstVisit, unmount } = renderSnapshot(source);

		const expectedResult = 1;

		await settled(firstVisit);
		unmount();
		renderSnapshot(source);
		await flushPromises();
		const result = loads;

		expect(result).toBe(expectedResult);
	});

	it("should load again when the first load failed and the hook mounts again", async () => {
		const { source, answer } = answeredByTest();
		const { result: firstVisit, unmount } = renderSnapshot(source);

		const expectedResult = "loaded";

		answer(0, "failed");
		await settled(firstVisit);
		unmount();
		const { result: secondVisit } = renderSnapshot(source);
		answer(1, "loaded");
		await settled(secondVisit);
		const result = secondVisit.current.state.status;

		expect(result).toBe(expectedResult);
	});

	it("should return the loaded state on the next mount when the file arrives after the unmount", async () => {
		const { source, answer } = answeredByTest();
		const { unmount } = renderSnapshot(source);

		const expectedResult = "loaded";

		unmount();
		answer(0, "loaded");
		await flushPromises();
		const result = renderSnapshot(source).result.current.state.status;

		expect(result).toBe(expectedResult);
	});

	it("should return the loaded state when the file of an earlier mount arrives between the render and the effect", async () => {
		const snapshot = await alwaysLoadedScreenerSource().load();
		let arrive = () => {};
		// Calls its handler at once. A real promise waits for a microtask.
		const synchronousLoad = {
			// biome-ignore lint/suspicious/noThenProperty: a promise cannot settle between a render and its effects.
			then: (onLoaded: (value: ScreenerSnapshot) => void) => {
				arrive = () => onLoaded(snapshot);
			},
		} as unknown as Promise<ScreenerSnapshot>;
		const source: ScreenerSource = { load: () => synchronousLoad };
		const wrapper = ({ children }: { children: ReactNode }) =>
			createElement(ScreenerSourceProvider, { source, children });
		renderSnapshot(source).unmount();

		const expectedResult = "loaded";

		const { result: hook } = renderHook(
			() => {
				// A layout effect runs after the render and before the effect of the hook.
				useLayoutEffect(() => arrive(), []);
				return useScreenerSnapshot();
			},
			{ wrapper },
		);
		const result = hook.current.state.status;

		expect(result).toBe(expectedResult);
	});

	it("should throw when used outside a ScreenerSourceProvider", () => {
		const expectedResult =
			"useScreenerSource must be used within a ScreenerSourceProvider";

		const result = () => renderHook(() => useScreenerSnapshot());

		expect(result).toThrow(expectedResult);
	});

	it("should give the source the wait for the end of the travel when it loads", () => {
		const whenStill = () => Promise.resolve();
		let given: LoadOptions | undefined;
		const source: ScreenerSource = {
			load: (options) => {
				given = options;
				return new Promise<never>(() => {});
			},
		};
		renderHook(() => useScreenerSnapshot(), {
			wrapper: ({ children }: { children: ReactNode }) =>
				createElement(
					PageTravelContext,
					{ value: { isTraveling: true, whenStill } },
					createElement(ScreenerSourceProvider, { source, children }),
				),
		});

		const expectedResult = { beforeRead: whenStill };

		const result = given;

		expect(result).toEqual(expectedResult);
	});

	it("should not load again when the wait changes", () => {
		let loads = 0;
		const source: ScreenerSource = {
			load: () => {
				loads += 1;
				return new Promise<never>(() => {});
			},
		};
		const { rerender } = renderHook(() => useScreenerSnapshot(), {
			wrapper: ({ children }: { children: ReactNode }) =>
				createElement(
					PageTravelContext,
					{ value: { isTraveling: true, whenStill: () => Promise.resolve() } },
					createElement(ScreenerSourceProvider, { source, children }),
				),
		});

		const expectedResult = 1;

		rerender();
		const result = loads;

		expect(result).toBe(expectedResult);
	});
});
