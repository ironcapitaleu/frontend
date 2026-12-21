import { act, fireEvent } from "@testing-library/react";

/**
 * Moves a mouse onto `element` with no wait. `userEvent.hover` waits on real
 * timers, so a test on fake timers sends the events itself.
 */
export function hoverAtOnce(element: HTMLElement): void {
	act(() => {
		fireEvent.pointerOver(element, { pointerType: "mouse" });
		fireEvent.pointerEnter(element, { pointerType: "mouse" });
		fireEvent.mouseOver(element);
		fireEvent.mouseEnter(element);
		fireEvent.pointerMove(element, { pointerType: "mouse" });
		fireEvent.mouseMove(element);
	});
}

/** Moves a mouse off `element` with no wait. */
export function unhoverAtOnce(element: HTMLElement): void {
	act(() => {
		fireEvent.pointerOut(element, { pointerType: "mouse" });
		fireEvent.pointerLeave(element, { pointerType: "mouse" });
		fireEvent.mouseOut(element);
		fireEvent.mouseLeave(element);
	});
}
