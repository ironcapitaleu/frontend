import type { KeyboardEvent } from "react";

import { isField } from "@/lib/feedback/keys";

/**
 * Moves the focus between the buttons of a row with the left and right arrow keys, and from the
 * last button back to the first. It is the `onKeyDown` handler of the row. A button that
 * cannot take the focus is skipped. An arrow key in a field moves the text cursor as usual.
 */
export function moveFocusByArrow(event: KeyboardEvent<HTMLElement>): void {
	const step =
		event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
	if (
		step === 0 ||
		event.metaKey ||
		event.ctrlKey ||
		event.altKey ||
		event.shiftKey ||
		isField(event.target)
	) {
		return;
	}
	const buttons = [
		...event.currentTarget.querySelectorAll<HTMLButtonElement>(
			"button:not(:disabled)",
		),
	];
	const current = buttons.indexOf(event.target as HTMLButtonElement);
	if (current === -1) {
		return;
	}
	event.preventDefault();
	buttons[(current + step + buttons.length) % buttons.length]?.focus();
}
