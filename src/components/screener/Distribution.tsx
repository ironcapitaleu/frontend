import { useMemo, useRef } from "react";
import type * as React from "react";

import type { ScreenerRow } from "@/lib/screener/source";
import { cn } from "@/lib/utils";

import {
	countBars,
	dragTo,
	endToDrag,
	positionOf,
	type RangeEnd,
} from "./distribution.logic";
import {
	comparableRows,
	fieldLabel,
	isMoney,
	type NumericRowField,
	type Range,
} from "./screener.logic";

/** The least height of a bar that holds a company, as a share of the plot. */
const MIN_BAR_SHARE = 0.03;

/** The share of its slot that a bar fills. */
const BAR_WIDTH = 0.8;

/** How far a finger moves sideways before it drags, in px. A finger that lands can slip a little. */
const MIN_FINGER_MOVE = 5;

/** A thin upright line over the bars. Its `left` places it. */
const LINE = "pointer-events-none absolute -translate-x-1/2";

/** The props of a {@link Distribution}. */
export interface DistributionProps
	extends Omit<
		React.ComponentProps<"div">,
		| "children"
		| "onPointerDown"
		| "onPointerMove"
		| "onPointerUp"
		| "onPointerCancel"
	> {
	/** The figure the bars count. */
	field: NumericRowField;
	/** The companies the screener shows before any filter. */
	rows: readonly ScreenerRow[];
	/** The companies that match every filter. */
	matched: readonly ScreenerRow[];
	/** The filter of the field. `null` at an end leaves it open. */
	range: Range;
	/** Called with the new range when a press or a move changes it. */
	onRangeChange: (range: Range) => void;
	/** The value of one company to mark, such as the row under the pointer. */
	marked?: number | null;
}

/**
 * How the companies spread over one figure, as bars without an axis. The bars
 * of every company are grey, and the part that matches every filter is ink. For
 * money, the bars count the companies that report in US dollars.
 *
 * A drag moves the nearer end of the range from edge to edge. It works with a
 * pointer only, so a place that shows a distribution also offers the fields
 * "From" and "To" for the keyboard.
 */
export function Distribution({
	field,
	rows,
	matched,
	range,
	onRangeChange,
	marked = null,
	className,
	...props
}: DistributionProps) {
	const all = useMemo(
		() => countBars(comparableRows(rows, field), field),
		[rows, field],
	);
	const matching = useMemo(
		() => countBars(comparableRows(matched, field), field),
		[matched, field],
	);
	// `latest` is the range that the drag sent last. The prop can be older, because
	// the next pointer event can come before the next render.
	const dragged = useRef<{
		end: RangeEnd;
		before: Range;
		latest: Range;
		/** Where a finger started, until its drag starts. */
		start: { x: number; y: number } | null;
	} | null>(null);

	const drag = (event: React.PointerEvent<HTMLDivElement>) => {
		if (dragged.current === null) return;
		const { end, latest, start } = dragged.current;
		if (start !== null) {
			const across = Math.abs(event.clientX - start.x);
			const down = Math.abs(event.clientY - start.y);
			if (across <= Math.max(down, MIN_FINGER_MOVE)) return;
			dragged.current.start = null;
		}
		const next = dragTo(field, latest, end, pointerPosition(event));
		if (next.min === latest.min && next.max === latest.max) return;
		dragged.current.latest = next;
		onRangeChange(next);
	};

	return (
		<div
			data-slot="distribution"
			role="img"
			aria-label={`Distribution of ${fieldLabel(field)}: ${count(all)} companies report it${isMoney(field) ? " in US dollars" : ""}, and ${count(matching)} of them match`}
			className={cn(
				"relative h-[44px] cursor-ew-resize touch-pan-y select-none border-b border-border",
				className,
			)}
			{...props}
			onPointerDown={(event) => {
				if (event.button !== 0) return;
				event.currentTarget.setPointerCapture(event.pointerId);
				const end = endToDrag(field, range, pointerPosition(event));
				const isTouch = event.pointerType === "touch";
				dragged.current = {
					end,
					before: range,
					latest: range,
					start: isTouch ? { x: event.clientX, y: event.clientY } : null,
				};
				// A finger can start a scroll of the page here, so it sets nothing yet.
				if (!isTouch) drag(event);
			}}
			onPointerMove={drag}
			onPointerUp={() => {
				dragged.current = null;
			}}
			onPointerCancel={() => {
				// The browser took the pointer for a scroll, so the drag never happened.
				const ended = dragged.current;
				if (ended !== null && ended.latest !== ended.before)
					onRangeChange(ended.before);
				dragged.current = null;
			}}
		>
			<Bars all={all} matching={matching} />
			{marked === null ? null : (
				<span
					data-slot="distribution-mark"
					className={cn(
						LINE,
						"inset-y-0 w-0.5 bg-chart-1 ring-1 ring-background",
					)}
					style={{ left: percent(positionOf(field, marked)) }}
				/>
			)}
			{[range.min, range.max].map((bound, index) =>
				bound === null ? null : (
					<span
						key={index === 0 ? "min" : "max"}
						data-slot="distribution-end"
						className={cn(
							LINE,
							"top-1 -bottom-px w-[3px] rounded-full bg-primary ring-[1.5px] ring-background",
						)}
						style={{ left: percent(positionOf(field, bound)) }}
					/>
				),
			)}
		</div>
	);
}

/** The props of a {@link MarkedDistribution}. */
export interface MarkedDistributionProps {
	/** The figure the bars count. */
	field: NumericRowField;
	/** The companies the bars count. For money, they all report in one currency. */
	rows: readonly ScreenerRow[];
	/** The value to mark, or `null` for none. */
	marked: number | null;
	/** Extra classes of the plot, such as its height. */
	className?: string;
}

/**
 * The grey bars of a figure with a marker at one company. It takes no drag. A
 * screen reader skips it, so the text beside it names where the company sits.
 */
export function MarkedDistribution({
	field,
	rows,
	marked,
	className,
}: MarkedDistributionProps) {
	const all = useMemo(() => countBars(rows, field), [rows, field]);

	return (
		<div
			data-slot="marked-distribution"
			aria-hidden="true"
			className={cn("relative h-8 border-b border-border pt-2", className)}
		>
			<div className="relative h-full">
				<Bars all={all} />
			</div>
			{marked === null ? null : (
				<span
					data-slot="distribution-mark"
					className={cn(LINE, "inset-y-0 w-px bg-foreground")}
					style={{ left: percent(positionOf(field, marked)) }}
				>
					<span className="absolute top-0 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-foreground" />
				</span>
			)}
		</div>
	);
}

/** The grey bars of every company, with the bars that match a filter over them in ink. */
function Bars({
	all,
	matching = [],
}: {
	all: readonly number[];
	matching?: readonly number[];
}) {
	const tallest = Math.max(1, ...all);
	return (
		<svg
			aria-hidden="true"
			viewBox={`0 0 ${all.length} 1`}
			preserveAspectRatio="none"
			className="absolute inset-0 size-full"
		>
			<path d={barsPath(all, tallest)} className="fill-muted-foreground/40" />
			<path d={barsPath(matching, tallest)} className="fill-primary" />
		</svg>
	);
}

/** Where the pointer is over the bars, from 0 at the left end to 1 at the right end. */
function pointerPosition(event: React.PointerEvent<HTMLDivElement>): number {
	const { left, width } = event.currentTarget.getBoundingClientRect();
	return Math.min(1, Math.max(0, (event.clientX - left) / width));
}

/** The outline of the bars in a box one unit high, with one unit of width per bar. */
function barsPath(counts: readonly number[], tallest: number): string {
	return counts
		.map((companies, index) => {
			if (companies === 0) return "";
			const height = Math.max(MIN_BAR_SHARE, companies / tallest);
			return `M${index + (1 - BAR_WIDTH) / 2} 1v${-height}h${BAR_WIDTH}v${height}z`;
		})
		.join("");
}

/** The sum of the bars, written as a reader reads it, such as `6,140`. */
function count(bars: readonly number[]): string {
	return bars.reduce((sum, bar) => sum + bar, 0).toLocaleString("en-US");
}

/** A share of the width as a CSS length. */
function percent(share: number): string {
	return `${share * 100}%`;
}
