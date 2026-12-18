import { userEvent, waitFor } from "storybook/test";

import { HIT_LINE_SELECTOR } from "@/components/sideBySide/comparisonChart";
import { HALO } from "@/components/ui/chart";

/** The selector of a drawn line. It matches neither the halo nor the hit area of a line. */
export const DRAWN_LINE = `.recharts-line:not(.${HALO}):not(${HIT_LINE_SELECTOR})`;

/** The selector of the halo of a line. */
export const HALO_LINE = `.recharts-line.${HALO}`;

/** Thrown when a comparison chart has no line at slot `index`. */
class MissingLine extends Error {
	constructor(index: number) {
		super(`[MissingLine] The chart has no line at slot ${index}`);
		this.name = "MissingLine";
	}
}

/** Returns the hit areas of the lines of the first comparison chart inside `canvasElement`. */
function hitLinesOf(canvasElement: HTMLElement) {
	const chart =
		canvasElement.querySelector('[data-slot="comparison-line-chart"]') ??
		canvasElement;
	return chart.querySelectorAll<SVGPathElement>(`${HIT_LINE_SELECTOR} path`);
}

/**
 * Returns the hit area of the line of slot `index`, in the first comparison
 * chart inside `canvasElement`. Throws when the chart has no such line.
 */
function hitLineAt(canvasElement: HTMLElement, index: number): SVGPathElement {
	const hitLine = hitLinesOf(canvasElement)[index];
	if (!hitLine) {
		throw new MissingLine(index);
	}
	return hitLine;
}

/** Waits until the first comparison chart inside `canvasElement` draws its lines. */
export function waitForLines(canvasElement: HTMLElement) {
	return waitFor(() => {
		const [first] = hitLinesOf(canvasElement);
		if (!first || first.getTotalLength() === 0) throw new Error("waiting");
	});
}

/** Moves the mouse onto the hit area of the line of slot `index`, in the first comparison chart inside `canvasElement`. */
export async function hoverOnLine(canvasElement: HTMLElement, index: number) {
	await userEvent.hover(hitLineAt(canvasElement, index));
}

/** Moves the mouse off the hit area of the line of slot `index`, in the first comparison chart inside `canvasElement`. */
export async function unhoverLine(canvasElement: HTMLElement, index: number) {
	await userEvent.unhover(hitLineAt(canvasElement, index));
}

/**
 * Clicks the plot at the middle of the line of slot `index`, in the first
 * comparison chart inside `canvasElement`. The press replaces the lines, so the
 * click lands on the plot, as with a real pointer.
 */
export async function clickOnLine(canvasElement: HTMLElement, index: number) {
	const hitLine = hitLineAt(canvasElement, index);
	const screen = middleOf(hitLine);
	await userEvent.pointer({
		keys: "[MouseLeft]",
		coords: { clientX: screen.x, clientY: screen.y },
		target: hitLine.ownerSVGElement as Element,
	});
}

/**
 * Presses the mouse button on the middle of the line of slot `index`, in the
 * first comparison chart inside `canvasElement`, and holds it down.
 */
export async function pressOnLine(canvasElement: HTMLElement, index: number) {
	const hitLine = hitLineAt(canvasElement, index);
	const screen = middleOf(hitLine);
	await userEvent.pointer({
		keys: "[MouseLeft>]",
		coords: { clientX: screen.x, clientY: screen.y },
		target: hitLine,
	});
}

/** Returns the middle of a line on the screen, in px. */
function middleOf(hitLine: SVGPathElement): DOMPoint {
	const middle = hitLine.getPointAtLength(hitLine.getTotalLength() / 2);
	return middle.matrixTransform(hitLine.getScreenCTM() ?? undefined);
}
