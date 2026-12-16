/**
 * Sends a pointer event of `type` to the middle of `element`. `init` adds
 * fields to the event, such as `ctrlKey`, or a `pointerType` other than `mouse`.
 */
export function pointerAtMiddle(
	element: Element,
	type = "pointermove",
	init: PointerEventInit = {},
): void {
	const { left, top, width, height } = element.getBoundingClientRect();
	element.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			// A move presses no button, and a press uses the main one.
			button: type === "pointermove" ? -1 : 0,
			clientX: left + width / 2,
			clientY: top + height / 2,
			pointerType: "mouse",
			...init,
		}),
	);
}
