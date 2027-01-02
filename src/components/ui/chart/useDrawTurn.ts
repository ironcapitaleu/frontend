import { type RefObject, useEffect, useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";

import { afterTravel, isStill } from "@/lib/brand/still";
import { afterRecharts } from "./recharts";

/** A chart that waits for its turn. */
interface WaitingChart {
	readonly frame: RefObject<Element | null>;
	readonly draw: () => void;
}

/** The charts that were not on the screen when they mounted, in the order of the page. */
const waiting: WaitingChart[] = [];

/** `true` while charts get their turns. */
let isRunning = false;

/**
 * Says when the chart in `frame` draws. A chart on the screen draws with the page. Every other
 * chart draws right after that, one at a time, so a page with many charts shows early and answers a
 * press between two charts. The turns start when the code of the charts is there. A chart that the
 * visitor scrolls to goes first. No chart gets a turn while the mark travels. `frame` needs a height
 * of its own, so nothing moves.
 */
export function useDrawTurn(frame: RefObject<Element | null>): boolean {
	const [draws, setDraws] = useState(false);

	// Before the browser paints, so a chart on the screen never waits for a turn.
	useLayoutEffect(() => {
		if (isOnScreen(frame)) setDraws(true);
	}, [frame]);

	useEffect(() => {
		if (draws) return;
		return waitForTurn({ frame, draw: () => setDraws(true) });
	}, [draws, frame]);

	return draws;
}

/** Puts `chart` at the end of the line. Returns a function that takes it out again. */
function waitForTurn(chart: WaitingChart): () => void {
	waiting.push(chart);
	if (!isRunning) {
		isRunning = true;
		// Otherwise every chart has its turn before the code is there, and then all of them draw at once.
		afterRecharts(takeTurn);
	}
	return () => {
		const place = waiting.indexOf(chart);
		if (place >= 0) waiting.splice(place, 1);
	};
}

/** Gives the next chart its turn, after the browser answered the visitor and the mark stands still. */
function takeTurn(): void {
	window.setTimeout(() => {
		if (isStill()) drawNext();
		// A new turn, because the travel ends inside an effect, and React draws nothing at once there.
		else afterTravel(takeTurn);
	});
}

/** Draws one waiting chart, then lets the browser answer the visitor before the next one. */
function drawNext(): void {
	const onScreen = waiting.findIndex(({ frame }) => isOnScreen(frame));
	const [next] = waiting.splice(Math.max(onScreen, 0), 1);
	// React otherwise renders in a later task, and the next turn can come before it.
	if (next) flushSync(next.draw);
	isRunning = waiting.length > 0;
	if (isRunning) takeTurn();
}

/** Draws every waiting chart before it returns, because the browser prints right after the event. */
function drawAll(): void {
	flushSync(() => {
		for (const { draw } of waiting.splice(0)) draw();
	});
}

function isOnScreen({ current }: RefObject<Element | null>): boolean {
	if (current === null) return false;
	const { top, bottom } = current.getBoundingClientRect();
	return bottom >= 0 && top <= window.innerHeight;
}

if (typeof window !== "undefined") {
	window.addEventListener("beforeprint", drawAll);
}
