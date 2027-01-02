import { afterEach, describe, expect, it, vi } from "vitest";

import { afterTravel, setTraveling } from "./still";

describe("afterTravel", () => {
	afterEach(() => setTraveling(false));

	it("should run the work at once when no travel runs", () => {
		const work = vi.fn();

		const expectedResult = 1;

		afterTravel(work);
		const result = work.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should hold the work back when a travel runs", () => {
		const work = vi.fn();
		setTraveling(true);

		const expectedResult = 0;

		afterTravel(work);
		const result = work.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should run the work once when the travel ended twice", () => {
		const work = vi.fn();
		setTraveling(true);
		afterTravel(work);

		const expectedResult = 1;

		setTraveling(false);
		setTraveling(false);
		const result = work.mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});
