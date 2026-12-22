import { type RefObject, useEffect } from "react";

/**
 * Claims an Escape that hides the tooltip of the plot, so the key does not also leave a paused
 * feedback mode. An Escape with no tooltip on the screen stays with the page.
 */
export function useTooltipEscape(plot: RefObject<HTMLElement | null>) {
	useEffect(() => {
		const claim = (event: KeyboardEvent) => {
			const tooltip = plot.current?.querySelector(
				'[data-slot="period-tooltip"]',
			);
			// Recharts keeps a closed tooltip in the page and hides it.
			if (
				event.key === "Escape" &&
				tooltip &&
				getComputedStyle(tooltip).visibility !== "hidden"
			) {
				event.preventDefault();
			}
		};
		// The capture phase runs before the listener of Recharts, which hides the tooltip.
		document.addEventListener("keydown", claim, true);
		return () => document.removeEventListener("keydown", claim, true);
	}, [plot]);
}
