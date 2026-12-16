/**
 * Sends a mouse pointer event of `type` to the middle of `bar`, as a pointer
 * on the bar would.
 */
export function pointerOnBar(bar: Element, type = "pointermove"): void {
	const { left, top, width, height } = bar.getBoundingClientRect();
	bar.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			// A move presses no button, and a press uses the main one.
			button: type === "pointermove" ? -1 : 0,
			clientX: left + width / 2,
			clientY: top + height / 2,
			pointerType: "mouse",
		}),
	);
}
