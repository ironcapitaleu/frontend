import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { ScreenerSourceProvider } from "../contexts/ScreenerSourceContext";
import { FailedScreenerRequest } from "../lib/screener/errors";
import type { ScreenerSource } from "../lib/screener/source";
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

/** A source whose loads wait until the test answers them, in order. */
function answeredByTest(): {
	source: ScreenerSource;
	answer: (index: number) => void;
} {
	const answers: (() => void)[] = [];
	const loaded = alwaysLoadedScreenerSource();
	return {
		source: {
			load: () =>
				new Promise((resolve) => answers.push(() => resolve(loaded.load()))),
		},
		answer: (index) => answers[index]?.(),
	};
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

	it("should keep the loading state when the answer of an earlier attempt arrives after a retry", async () => {
		const { source, answer } = answeredByTest();
		const { result: hook } = renderSnapshot(source);

		const expectedResult = { status: "loading" };

		act(() => hook.current.retry());
		await act(async () => answer(0));
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should throw when used outside a ScreenerSourceProvider", () => {
		const expectedResult =
			"useScreenerSource must be used within a ScreenerSourceProvider";

		const result = () => renderHook(() => useScreenerSnapshot());

		expect(result).toThrow(expectedResult);
	});
});
