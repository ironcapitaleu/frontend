import * as React from "react";

/** The `data-slot` of the remove button of a `FilterChip`. */
export const CHIP_REMOVE_SLOT = "filter-chip-remove";

const CHIP_REMOVE_SELECTOR = `[data-slot="${CHIP_REMOVE_SLOT}"]`;

/** Controls that take focus from the keyboard. `:disabled` also matches a control inside a disabled `fieldset`. */
const FOCUSABLE = [
	"button",
	"[href]",
	"input",
	"select",
	"textarea",
	"[tabindex]",
]
	.map((selector) => `${selector}:not(:disabled):not([tabindex="-1"])`)
	.join(", ");

/**
 * Moves focus after the chip at `index` inside `scope` is gone: to the remove
 * button that now holds its place, else to the last remove button, else to
 * the first visible control of `scope` that is not a remove button.
 */
export function focusAfterRemove(scope: HTMLElement, index: number): void {
	const removes = [
		...scope.querySelectorAll<HTMLElement>(CHIP_REMOVE_SELECTOR),
	];
	const target =
		removes[index] ??
		removes.at(-1) ??
		[...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].find(
			(element) => !element.matches(CHIP_REMOVE_SELECTOR) && isVisible(element),
		);
	target?.focus();
}

/** Whether `element` draws on the page. A browser without `checkVisibility` counts every element as drawn. */
function isVisible(element: HTMLElement): boolean {
	return element.checkVisibility?.() ?? true;
}

/**
 * Keeps keyboard focus on the page when the × of a chip removes the chip.
 * Put `scopeRef` on the element whose first focusable content is the chip
 * row, followed by the controls after it. Call `removing` with the index of
 * the chip in its row before the chip goes, in the same handler that changes
 * the state to remove it. After that render, focus moves as
 * {@link focusAfterRemove} says, but only when focus fell to the page body.
 */
export function useFocusAfterRemove<T extends HTMLElement>() {
	const scopeRef = React.useRef<T>(null);
	const removedAt = React.useRef<number | null>(null);
	React.useLayoutEffect(() => {
		const index = removedAt.current;
		const scope = scopeRef.current;
		if (index === null || scope === null) return;
		removedAt.current = null;
		const active = scope.ownerDocument.activeElement;
		if (active === null || active === scope.ownerDocument.body) {
			focusAfterRemove(scope, index);
		}
	});
	const removing = React.useCallback((index: number) => {
		removedAt.current = index;
	}, []);
	return { scopeRef, removing };
}
