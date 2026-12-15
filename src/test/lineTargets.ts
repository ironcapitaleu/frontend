import { userEvent } from "storybook/test";

import { HALO } from "@/components/ui/chart";

/** The selector of a drawn line, and not of its halo. */
export const DRAWN_LINE = `.recharts-line:not(.${HALO})`;

/** The selector of the halo of a line. */
export const HALO_LINE = `.recharts-line.${HALO}`;

/**
 * Clicks the plot at the middle of the line of slot `index`, in the first
 * comparison chart inside `canvasElement`. The press replaces the lines, so the
 * click lands on the plot, as with a real pointer.
 */
export async function clickOnLine(canvasElement: HTMLElement, index: number) {
	const chart =
		canvasElement.querySelector('[data-slot="comparison-line-chart"]') ??
		canvasElement;
	const hitLine = chart.querySelectorAll<SVGPathElement>(
		'path[stroke="transparent"]',
	)[index];
	const middle = hitLine.getPointAtLength(hitLine.getTotalLength() / 2);
	const screen = middle.matrixTransform(hitLine.getScreenCTM() ?? undefined);
	await userEvent.pointer({
		keys: "[MouseLeft]",
		coords: { clientX: screen.x, clientY: screen.y },
		target: chart.querySelector(".recharts-surface") as Element,
	});
}
