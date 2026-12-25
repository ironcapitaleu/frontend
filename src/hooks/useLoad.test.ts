import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useLoad } from "./useLoad";

type Load = () => Promise<string>;

interface Props {
	readonly load: Load;
	readonly whenReady?: () => Promise<void>;
}

const pears: Load = async () => "pears";

/** Runs the hook and waits for the answers that are there at once. */
async function renderLoad(initialProps: Props) {
	const hook = renderHook(
		({ load, whenReady }: Props) => useLoad(load, whenReady),
		{ initialProps },
	);
	await act(async () => {});
	return hook;
}

/** A load whose calls answer when the test says so. */
function answeringLater() {
	const answers: ((state: string) => void)[] = [];
	const load: Load = () => new Promise((resolve) => answers.push(resolve));
	return { load, answers };
}

describe("useLoad", () => {
	it("should hold no state when the load runs", async () => {
		const expectedResult = null;

		const { result: hook } = await renderLoad({ load: answeringLater().load });
		const result = hook.current.state;

		expect(result).toBe(expectedResult);
	});

	it("should hold the state when the load ends", async () => {
		const expectedResult = "pears";

		const { result: hook } = await renderLoad({ load: pears });
		const result = hook.current.state;

		expect(result).toBe(expectedResult);
	});

	it("should drop the state when a retry starts", async () => {
		const { load, answers } = answeringLater();
		const { result: hook } = await renderLoad({ load });
		await act(async () => answers[0]("apples"));
		const expectedResult = null;

		act(() => hook.current.retry());
		const result = hook.current.state;

		expect(result).toBe(expectedResult);
	});

	it("should keep the answer of the retry when the first load answers last", async () => {
		const { load, answers } = answeringLater();
		const { result: hook } = await renderLoad({ load });
		act(() => hook.current.retry());
		const expectedResult = "second";

		await act(async () => answers[1]("second"));
		await act(async () => answers[0]("first"));
		const result = hook.current.state;

		expect(result).toBe(expectedResult);
	});

	it("should drop the state when the load function changes", async () => {
		const { result: hook, rerender } = await renderLoad({ load: pears });
		const expectedResult = null;

		rerender({ load: answeringLater().load });
		const result = hook.current.state;

		expect(result).toBe(expectedResult);
	});

	it("should hold no state when the wait has not ended", async () => {
		const expectedResult = null;

		const { result: hook } = await renderLoad({
			load: pears,
			whenReady: () => new Promise(() => {}),
		});
		const result = hook.current.state;

		expect(result).toBe(expectedResult);
	});

	it("should hold the state when the wait ends", async () => {
		let endWait = () => {};
		const wait = new Promise<void>((resolve) => {
			endWait = resolve;
		});
		const { result: hook } = await renderLoad({
			load: pears,
			whenReady: () => wait,
		});
		const expectedResult = "pears";

		await act(async () => endWait());
		const result = hook.current.state;

		expect(result).toBe(expectedResult);
	});

	it("should load once when only the wait changes", async () => {
		const load = vi.fn(pears);
		const { rerender } = await renderLoad({ load, whenReady: async () => {} });
		const expectedResult = 1;

		rerender({ load, whenReady: async () => {} });
		const result = load.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should change the state when an update comes after the load", async () => {
		const { result: hook } = await renderLoad({ load: pears });
		const expectedResult = "two pears";

		act(() => hook.current.update((state) => `two ${state}`));
		const result = hook.current.state;

		expect(result).toBe(expectedResult);
	});

	it("should keep the state when an update comes from an old load function", async () => {
		const { result: hook, rerender } = await renderLoad({ load: pears });
		const { update } = hook.current;
		await act(async () => rerender({ load: async () => "apples" }));
		const expectedResult = "apples";

		act(() => update((state) => `two ${state}`));
		const result = hook.current.state;

		expect(result).toBe(expectedResult);
	});
});
