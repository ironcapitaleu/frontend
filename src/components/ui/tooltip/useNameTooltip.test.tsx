import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { act, fireEvent, render, screen } from "../../../test/render";
import { loadEveryPage } from "../../../lib/pages/pageOnDemand";
import { useNameTooltip } from "./useNameTooltip";

function SaveButton() {
	const name = useNameTooltip<HTMLButtonElement>("Save image");
	return (
		<>
			<button type="button" aria-label="Save image" {...name.props} />
			{name.tooltip}
		</>
	);
}

/** Rests a pointer of `pointerType` on the button for `time` milliseconds. */
async function rest(pointerType: string, time: number) {
	fireEvent.pointerEnter(screen.getByRole("button"), { pointerType });
	await act(async () => {
		await vi.advanceTimersByTimeAsync(time);
	});
}

describe("useNameTooltip", () => {
	beforeEach(async () => {
		await loadEveryPage();
		vi.useFakeTimers();
		render(<SaveButton />);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it.each([
		["a mouse rests on it", "mouse", 600, 1],
		["a mouse only passes it", "mouse", 300, 0],
		["a finger touches it", "touch", 600, 0],
	])(
		"should show the name only for a resting mouse when %s",
		async (_, pointerType, time, count) => {
			const expectedResult = count;

			await rest(pointerType, time);
			const result = screen.queryAllByText("Save image").length;

			expect(result).toBe(expectedResult);
		},
	);

	it("should hide the name when the visitor presses the button", async () => {
		await rest("mouse", 600);

		const expectedResult = 0;

		await act(async () => {
			fireEvent.pointerDown(screen.getByRole("button"));
			await vi.advanceTimersByTimeAsync(600);
		});
		const result = screen.queryAllByText("Save image").length;

		expect(result).toBe(expectedResult);
	});
});
