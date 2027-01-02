import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setTraveling } from "../brand/still";
import { loadPagesAhead } from "./loadPagesAhead";

describe("loadPagesAhead", () => {
	const load = vi.fn(async () => {});
	let stop = () => {};

	beforeEach(() => {
		vi.useFakeTimers();
		load.mockClear();
		stop = loadPagesAhead(load);
	});

	afterEach(() => {
		setTraveling(false);
		stop();
		vi.useRealTimers();
	});

	it("should load nothing when the visitor does not use the page", () => {
		const expectedResult = 0;

		vi.runAllTimers();
		const result = load.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should load nothing when the mark travels", () => {
		setTraveling(true);

		const expectedResult = 0;

		window.dispatchEvent(new Event("pointerdown"));
		vi.runAllTimers();
		const result = load.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should stay silent when the load fails", async () => {
		// Vitest fails the run on an unhandled rejection, so this test also guards the `catch`.
		load.mockRejectedValueOnce(new Error("offline"));

		const expectedResult = 1;

		window.dispatchEvent(new Event("pointerdown"));
		await vi.runAllTimersAsync();
		const result = load.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should load the pages once when the visitor uses the page twice", () => {
		const expectedResult = 1;

		window.dispatchEvent(new Event("pointerdown"));
		window.dispatchEvent(new Event("keydown"));
		vi.runAllTimers();
		const result = load.mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});
