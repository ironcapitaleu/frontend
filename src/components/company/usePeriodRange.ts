import * as React from "react";

import type { ChartPeriod } from "./ChartCard";
import { type PeriodRange, rangeBetween, slotAt } from "./periodRange";

/** No element outside the plot keeps the range. One array, so the effect stays put. */
const NO_KEEPERS: readonly React.RefObject<HTMLElement | null>[] = [];

/** Where the slots of the periods sit on the plot, in px. */
interface Slots {
	readonly firstSlot: number;
	readonly slotWidth: number;
}

/** What a chart needs to let the reader pick a range of periods. */
interface PeriodRangeOptions {
	/** The element that holds the plot of the chart. */
	readonly plot: React.RefObject<HTMLElement | null>;
	/** The periods of the chart, oldest first. */
	readonly periods: readonly ChartPeriod[];
	readonly range: PeriodRange | null;
	/** Gets the picked range, or `null` when the reader clears it. Leave it out for a chart without a range. */
	readonly onRange: ((range: PeriodRange | null) => void) | undefined;
	/** Elements outside the plot where a click keeps the range, such as a card that shows it. */
	readonly keepOn?: readonly React.RefObject<HTMLElement | null>[];
}

/** The handlers and the state of a range that the reader picks. */
export interface PeriodRangePicking {
	/** `true` while the mouse drags a range. The chart hides its tooltip. */
	readonly dragging: boolean;
	/** Reads whether the mouse drags a range now, before the next render. */
	readonly isDragging: () => boolean;
	/** The period of the first tap of a touch, or `null`. */
	readonly tapAnchor: number | null;
	/** Starts a drag on a press of the mouse or a pen. Returns `true` when a drag starts. */
	readonly start: (event: React.PointerEvent, slots: Slots | null) => boolean;
	readonly move: (event: React.PointerEvent, slots: Slots | null) => void;
	/** Ends a drag, or takes a tap of a touch. */
	readonly end: (event: React.PointerEvent, slots: Slots | null) => void;
	readonly cancel: () => void;
	/** Takes Shift and an arrow key from the period that the keyboard reaches. */
	readonly key: (event: React.KeyboardEvent, period: number | null) => void;
	/** Ends a pick by keyboard, when the reader lets go of Shift or the plot loses the focus. */
	readonly releaseKeys: () => void;
}

/**
 * Lets the reader pick a range of periods on a chart. A drag with the mouse or
 * a pen picks the periods from the press to the pointer, and the range follows
 * the pointer. A press and a release on one period clears the range. A touch
 * picks by two taps: the first period, then the last. Shift and an arrow key
 * reach one period further from the period that the keyboard reaches.
 * `Escape`, a click outside the plot and outside `keepOn`, or a chart that
 * leaves the page clears the range.
 */
export function usePeriodRange({
	plot,
	periods,
	range,
	onRange,
	keepOn = NO_KEEPERS,
}: PeriodRangeOptions): PeriodRangePicking {
	const dragAnchor = React.useRef<number | null>(null);
	const dragReach = React.useRef<number | null>(null);
	const keyAnchor = React.useRef<number | null>(null);
	const keyReach = React.useRef<number | null>(null);
	const justPicked = React.useRef(false);
	// Two taps can come before a render, so the first tap lives in a ref too.
	const firstTap = React.useRef<number | null>(null);
	const [dragging, setDragging] = React.useState(false);
	const [tapAnchor, setTapAnchor] = React.useState<number | null>(null);

	const slotOf = (event: React.PointerEvent, slots: Slots | null) => {
		const surface = plot.current?.querySelector(".recharts-surface");
		if (!surface || !slots) return null;
		const x = event.clientX - surface.getBoundingClientRect().left;
		return slotAt(x, slots.firstSlot, slots.slotWidth, periods.length);
	};
	const pickTo = (anchor: number, reach: number) =>
		onRange?.(rangeBetween(periods, anchor, reach));

	React.useEffect(() => {
		if (!onRange || (range === null && tapAnchor === null)) return;
		const clear = () => {
			firstTap.current = null;
			keyAnchor.current = null;
			keyReach.current = null;
			setTapAnchor(null);
			onRange(null);
		};
		const clearOnEscape = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			// The range uses the key, so it does not also leave a paused feedback mode.
			event.preventDefault();
			clear();
		};
		const clearOnClickOutside = (event: MouseEvent) => {
			if (justPicked.current) return;
			const inside = [plot, ...keepOn].some((ref) =>
				ref.current?.contains(event.target as Node),
			);
			if (!inside) clear();
		};
		document.addEventListener("keydown", clearOnEscape);
		document.addEventListener("click", clearOnClickOutside);
		return () => {
			document.removeEventListener("keydown", clearOnEscape);
			document.removeEventListener("click", clearOnClickOutside);
		};
	}, [onRange, range, tapAnchor, plot, keepOn]);

	// The listeners above leave with the chart, so a chart that leaves the
	// page, such as one that the "Data" table replaces, clears its range.
	// Otherwise nothing can clear it, and a card that shows it stays on it.
	const current = React.useRef({ range, onRange });
	React.useEffect(() => {
		current.current = { range, onRange };
	});
	React.useEffect(
		() => () => {
			if (current.current.range !== null) current.current.onRange?.(null);
		},
		[],
	);

	return {
		dragging,
		isDragging: () => dragAnchor.current !== null,
		tapAnchor,
		start: (event, slots) => {
			if (!onRange || event.pointerType === "touch" || event.button !== 0) {
				return false;
			}
			const slot = slotOf(event, slots);
			if (slot === null) return false;
			dragAnchor.current = slot;
			dragReach.current = slot;
			setDragging(true);
			// Keeps the moves coming while the pointer leaves the plot. A pointer that the browser does not track, such as one a test sends, cannot be captured.
			if (event.currentTarget.hasPointerCapture?.(event.pointerId) === false) {
				try {
					event.currentTarget.setPointerCapture(event.pointerId);
				} catch {
					// The drag still follows the pointer over the plot.
				}
			}
			return true;
		},
		move: (event, slots) => {
			const anchor = dragAnchor.current;
			const slot = slotOf(event, slots);
			if (anchor === null || slot === null || slot === dragReach.current) {
				return;
			}
			dragReach.current = slot;
			pickTo(anchor, slot);
		},
		end: (event, slots) => {
			const slot = slotOf(event, slots);
			if (!onRange || slot === null) return;
			// The click after this release lands outside the plot when the drag ends there.
			justPicked.current = true;
			setTimeout(() => {
				justPicked.current = false;
			});
			if (event.pointerType === "touch") {
				const anchor = firstTap.current;
				firstTap.current = anchor === null ? slot : null;
				setTapAnchor(firstTap.current);
				if (anchor === null) onRange(null);
				else pickTo(anchor, slot);
				return;
			}
			const anchor = dragAnchor.current;
			dragAnchor.current = null;
			dragReach.current = null;
			setDragging(false);
			if (anchor !== null) pickTo(anchor, slot);
		},
		cancel: () => {
			dragAnchor.current = null;
			dragReach.current = null;
			setDragging(false);
		},
		key: (event, period) => {
			if (!onRange || !event.shiftKey || period === null) return;
			const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
			if (step === undefined) return;
			keyAnchor.current ??= period;
			const reach = Math.max(
				0,
				Math.min(periods.length - 1, (keyReach.current ?? period) + step),
			);
			keyReach.current = reach;
			pickTo(keyAnchor.current, reach);
		},
		releaseKeys: () => {
			keyAnchor.current = null;
			keyReach.current = null;
		},
	};
}
