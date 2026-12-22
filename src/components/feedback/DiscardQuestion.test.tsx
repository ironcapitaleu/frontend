import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DiscardQuestion } from "./DiscardQuestion";

describe("DiscardQuestion", () => {
	it("should discard when the visitor presses Enter", async () => {
		const onDiscard = vi.fn();
		render(<DiscardQuestion onKeep={vi.fn()} onDiscard={onDiscard} />);

		const expectedResult = 1;

		await userEvent.setup().keyboard("{Enter}");
		const result = onDiscard.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should keep the report when Enter is pressed on Keep feedback", async () => {
		const onKeep = vi.fn();
		render(<DiscardQuestion onKeep={onKeep} onDiscard={vi.fn()} />);
		screen.getByRole("button", { name: "Keep feedback" }).focus();

		const expectedResult = 1;

		await userEvent.setup().keyboard("{Enter}");
		const result = onKeep.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should discard nothing when Enter is pressed on a chart of the page", async () => {
		const onDiscard = vi.fn();
		render(
			<>
				{/* biome-ignore lint/a11y/noNoninteractiveTabindex: a chart takes the focus like this. */}
				<div role="img" aria-label="Revenue" tabIndex={0} />
				<DiscardQuestion onKeep={vi.fn()} onDiscard={onDiscard} />
			</>,
		);
		screen.getByRole("img", { name: "Revenue" }).focus();

		const expectedResult = 0;

		await userEvent.setup().keyboard("{Enter}");
		const result = onDiscard.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["held", { repeat: true }],
		["pressed with Ctrl", { ctrlKey: true }],
		["pressed with ⌘", { metaKey: true }],
	])("should not press Discard when Enter is %s", (_, keys) => {
		render(<DiscardQuestion onKeep={vi.fn()} onDiscard={vi.fn()} />);
		const discard = screen.getByRole("button", { name: "Discard" });

		const expectedResult = false;

		// The browser presses a focused button on Enter, unless a handler stops the event.
		const result = fireEvent.keyDown(discard, { key: "Enter", ...keys });

		expect(result).toBe(expectedResult);
	});
});
