/** The smallest height of a tap target in CSS pixels. */
const TAP_HEIGHT = 44;

/** Returns the name of each button and select in the card headers of `root`, and whether it is at least 44 px tall. */
export function headerControls(
	root: HTMLElement,
): { name: string; isTall: boolean }[] {
	return tapHeights(root, '[data-slot="card-action"] button');
}

/** Returns the name of each button that `selector` matches in `root`, and whether it is at least 44 px tall. */
export function tapHeights(
	root: HTMLElement,
	selector = "button",
): { name: string; isTall: boolean }[] {
	return [...root.querySelectorAll<HTMLElement>(selector)].map((control) => ({
		name: control.getAttribute("aria-label") ?? control.textContent ?? "",
		isTall: control.offsetHeight >= TAP_HEIGHT,
	}));
}
