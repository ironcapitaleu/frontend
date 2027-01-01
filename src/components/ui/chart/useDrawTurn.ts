import { type RefObject, useEffect, useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";

/** The charts below or above the screen that wait for their turn, in the order of the page. */
const waiting: (() => void)[] = [];

let timer: number | null = null;

/** Draws one waiting chart, then lets the browser answer the visitor before the next one. */
function drawNext(): void {
	waiting.shift()?.();
	timer = waiting.length > 0 ? window.setTimeout(drawNext) : null;
}

/** Puts `draw` at the end of the line. Returns a function that takes it out again. */
function waitForTurn(draw: () => void): () => void {
	waiting.push(draw);
	if (timer === null) timer = window.setTimeout(drawNext);
	return () => {
		const place = waiting.indexOf(draw);
		if (place >= 0) waiting.splice(place, 1);
	};
}

/** Draws every waiting chart at once, so that a printed page holds each one. */
function drawAll(): void {
	flushSync(() => {
		for (const draw of waiting.splice(0)) draw();
	});
}

if (typeof window !== "undefined") {
	window.addEventListener("beforeprint", drawAll);
}

function isOnScreen(element: Element): boolean {
	const { top, bottom } = element.getBoundingClientRect();
	return bottom >= 0 && top <= window.innerHeight;
}

/**
 * Says when the chart in `frame` draws. A chart on the screen draws before the page shows. Every
 * other chart draws right after that, one at a time, so a page with many charts shows early and
 * answers a press between two charts. `frame` needs a height of its own, so nothing moves.
 */
export function useDrawTurn(frame: RefObject<Element | null>): boolean {
	const [draws, setDraws] = useState(false);

	// Before the browser paints, so the visitor never sees an empty chart on the screen.
	useLayoutEffect(() => {
		if (frame.current !== null && isOnScreen(frame.current)) setDraws(true);
	}, [frame]);

	useEffect(() => {
		if (draws) return;
		return waitForTurn(() => setDraws(true));
	}, [draws]);

	return draws;
}
