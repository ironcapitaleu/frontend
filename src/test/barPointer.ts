/**
 * Sends a pointer event of `type` to the middle of `bar`, from a mouse unless
 * `pointerType` names another pointer, such as `touch`.
 */
export function pointerOnBar(
	bar: Element,
	type = "pointermove",
	pointerType = "mouse",
): void {
	const { left, top, width, height } = bar.getBoundingClientRect();
	bar.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			// A move presses no button, and a press uses the main one.
			button: type === "pointermove" ? -1 : 0,
			clientX: left + width / 2,
			clientY: top + height / 2,
			pointerType,
		}),
	);
}
