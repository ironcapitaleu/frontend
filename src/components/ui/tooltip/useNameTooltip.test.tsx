import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { unhoverAtOnce } from "../../../test/hover";
import { act, fireEvent, render, screen } from "../../../test/render";
import { useNameTooltip } from "./useNameTooltip";

function SaveButton({ useTooltip = useNameTooltip }) {
	const name = useTooltip<HTMLButtonElement>("Save image");
	return (
		<>
			<button type="button" aria-label="Save image" {...name.props} />
			{name.tooltip}
		</>
	);
}

/** Lets `time` milliseconds pass. */
const pass = (time: number) =>
	act(async () => {
		await vi.advanceTimersByTimeAsync(time);
	});

/** Rests a pointer of `pointerType` on the button for `time` milliseconds. */
async function rest(pointerType: string, time: number) {
	fireEvent.pointerEnter(screen.getByRole("button"), { pointerType });
	await pass(time);
}

describe("useNameTooltip", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		render(<SaveButton />);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it.each([
		["a mouse rests on it", "mouse", 600, 1],
		["a mouse rests on it for half the time", "mouse", 300, 0],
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

	it.each([
		["the mouse", () => fireEvent.pointerDown(screen.getByRole("button"))],
		[
			"the Enter key",
			() => fireEvent.keyDown(screen.getByRole("button"), { key: "Enter" }),
		],
	])(
		"should hide the name when the visitor presses the button with %s",
		async (_, press) => {
			await rest("mouse", 600);

			const expectedResult = 0;

			press();
			await pass(600);
			const result = screen.queryAllByText("Save image").length;

			expect(result).toBe(expectedResult);
		},
	);

	it("should keep the name hidden when the mouse leaves before the rest ends", async () => {
		const expectedResult = 0;

		await rest("mouse", 300);
		unhoverAtOnce(screen.getByRole("button"));
		await pass(600);
		const result = screen.queryAllByText("Save image").length;

		expect(result).toBe(expectedResult);
	});

	it("should keep the name when the mouse moves from the button onto it", async () => {
		await rest("mouse", 600);

		const expectedResult = 1;

		unhoverAtOnce(screen.getByRole("button"));
		await pass(100);
		fireEvent.pointerEnter(screen.getByText("Save image"));
		await pass(600);
		const result = screen.queryAllByText("Save image").length;

		expect(result).toBe(expectedResult);
	});
});

describe("useNameTooltip without its code", () => {
	afterEach(() => {
		vi.useRealTimers();
		vi.doUnmock("./name-tooltip");
	});

	it("should show the name at the next rest when the first load of the tooltip failed", async () => {
		let isOnline = false;
		vi.resetModules();
		vi.doMock("./name-tooltip", () =>
			isOnline
				? vi.importActual("./name-tooltip")
				: Promise.reject(new Error("404")),
		);
		const late = await import("./useNameTooltip");
		vi.useFakeTimers();
		render(<SaveButton useTooltip={late.useNameTooltip} />);

		const expectedResult = "Save image";

		await rest("mouse", 600);
		await act(() => vi.dynamicImportSettled());
		isOnline = true;
		unhoverAtOnce(screen.getByRole("button"));
		await pass(600);
		await rest("mouse", 600);
		vi.useRealTimers();
		const result = (await screen.findByText("Save image")).textContent;

		expect(result).toBe(expectedResult);
	});
});
