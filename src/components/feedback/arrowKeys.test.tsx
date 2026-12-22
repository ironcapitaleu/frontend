import { describe, expect, it } from "vitest";

import { fireEvent, render, screen } from "../../test/render";

import { moveFocusByArrow } from "./arrowKeys";

/** Draws a row of three buttons and a field, with the second button disabled. */
function renderRow() {
	render(
		// biome-ignore lint/a11y/noStaticElementInteractions: the row only moves the focus of its buttons.
		<div onKeyDown={moveFocusByArrow}>
			<input aria-label="Note" />
			<button type="button">Discard</button>
			<button type="button" disabled>
				Pause
			</button>
			<button type="button">Back</button>
		</div>,
	);
}

/** Presses a key on a focused element, and returns the element that holds the focus then. */
function focusAfter(element: HTMLElement, init: KeyboardEventInit) {
	element.focus();
	fireEvent.keyDown(element, init);
	return document.activeElement;
}

describe("moveFocusByArrow", () => {
	it("should skip a disabled button when the right arrow is pressed", () => {
		renderRow();
		const expectedResult = screen.getByText("Back");

		const result = focusAfter(screen.getByText("Discard"), {
			key: "ArrowRight",
		});

		expect(result).toBe(expectedResult);
	});

	it("should go to the last button when the left arrow is pressed on the first", () => {
		renderRow();
		const expectedResult = screen.getByText("Back");

		const result = focusAfter(screen.getByText("Discard"), {
			key: "ArrowLeft",
		});

		expect(result).toBe(expectedResult);
	});

	it("should leave the focus in a field when an arrow is pressed there", () => {
		renderRow();
		const expectedResult = screen.getByLabelText("Note");

		const result = focusAfter(screen.getByLabelText("Note"), {
			key: "ArrowRight",
		});

		expect(result).toBe(expectedResult);
	});

	it("should leave the focus when an arrow is pressed with a modifier", () => {
		renderRow();
		const expectedResult = screen.getByText("Discard");

		const result = focusAfter(screen.getByText("Discard"), {
			key: "ArrowRight",
			altKey: true,
		});

		expect(result).toBe(expectedResult);
	});
});
