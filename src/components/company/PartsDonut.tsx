import * as React from "react";

import {
	ChartContainer,
	FADE_TRANSITION,
	FADED_PART_OPACITY,
} from "@/components/ui/chart";
import {
	Cell,
	Pie,
	PieChart,
	type PieSectorShapeProps,
	Sector,
} from "@/components/ui/chart/recharts";
import { markName } from "@/lib/feedback/marks";
import { cn } from "@/lib/utils";
import { formatPercent } from "../screener/format";
import { NO_VALUES } from "./periodChart";

/** How far the read slice moves out of the ring, in pixels. */
const POP_OUT = 6;
/** The gap between two slices, in degrees. */
const SLICE_GAP = 1;
/** The share of the whole that the parts can miss through rounding. */
const ROUNDING = 0.001;

/** One part of the whole of a {@link PartsDonut}. */
export interface DonutPart {
	/** A key that is unique in the donut. */
	readonly key: string;
	/** The name in the legend. */
	readonly name: string;
	/** The value, or `null` for a missing value. */
	readonly value: number | null;
	/** The fill of the slice and of its swatch, such as `var(--chart-1)`. */
	readonly color: string;
	/** `true` when a click on the slice or on its legend entry calls `onPartClick`. */
	readonly opens?: boolean;
}

/** A part that the donut lists: it has a value other than zero. */
interface ListedPart extends DonutPart {
	readonly value: number;
}

/** Props for {@link PartsDonut}. */
export interface PartsDonutProps
	extends Omit<React.ComponentProps<"div">, "children"> {
	/**
	 * The parts in the order of the legend, which leaves out a part with no
	 * value or a value of zero. The ring draws them clockwise from the top.
	 */
	parts: readonly DonutPart[];
	/** Writes a value, such as `$112.1B`. */
	format: (value: number) => string;
	/** The whole, written in the hole, such as `$404.6B`. */
	total: string;
	/** Names the chart for a screen reader, such as `Liabilities and Equity at the end of FY2026`. */
	label: string;
	/** Called with the index in `parts` of the part that the reader clicks, for a part that `opens`. */
	onPartClick?: (index: number) => void;
	/**
	 * The amount of the whole in the hole. Each part's share is of this amount,
	 * a negative part included. Without it, the share is of the drawn ring.
	 */
	whole?: number | null;
}

/**
 * A ring of the parts of one whole at one date (DESIGN.md §3 "Form"), with
 * the whole in the hole and a legend of the parts and their values. A part
 * above zero draws a slice. A missing part or a part of zero draws nothing, and
 * the legend leaves it out. A part below zero draws no slice either, but it
 * changes the whole, so the legend lists its value with a hollow swatch. The
 * legend also gives each part its share: of `whole` when the caller passes it,
 * or else of the drawn ring. A line under the legend names the missing parts,
 * unless the listed parts add up to `whole`. A donut with no part to list
 * shows one line in place of the ring.
 *
 * A part is read when the pointer rests on its slice or its legend row: the
 * slice moves {@link POP_OUT} pixels out of the ring, the others fade to
 * {@link FADED_PART_OPACITY}, and the hole names the part, its value and its
 * share. Each legend row is a button. A click on the row or the slice of a
 * part that `opens` opens it. On a touch screen the first tap reads a part. A second tap opens it,
 * if the part opens. A click or a tap on a part that does not open pins it,
 * and a second click unpins it. Several parts can be pinned at once: they
 * stay lit when the pointer leaves, the others stay faded, and the hole
 * names one pinned part, or the count, the sum and the share of several.
 * When several pins hold every part that does not open, no part is pinned.
 * While a legend row holds the keyboard focus, the hole names its part.
 */
export function PartsDonut({
	parts: givenParts,
	format,
	total,
	label,
	onPartClick,
	whole,
	className,
	...props
}: PartsDonutProps) {
	const [hovered, setHovered] = React.useState<number | null>(null);
	const [pinned, setPinned] = React.useState<readonly string[]>([]);
	const parts = givenParts.filter(isListed);
	const slices = parts
		.map((part, index) => ({ ...part, index }))
		.filter(({ value }) => value > 0);
	const ring = slices.reduce((sum, { value }) => sum + value, 0);
	const share = (value: number) => {
		if (whole !== undefined) {
			return whole === null || whole === 0
				? null
				: formatPercent((value / whole) * 100);
		}
		return value <= 0 || ring === 0
			? null
			: `${((value / ring) * 100).toFixed(1)}%`;
	};
	// A tap fires `mouseenter` and `focus` before `click`, so the hover state
	// cannot tell a first tap from a second. `pointerdown` fires before them and
	// records the pointer type. `tapped` holds the key of the part that the last
	// tap read.
	const pointer = React.useRef("mouse");
	const tapped = React.useRef<string | null>(null);
	// New parts, as after a drill-down, replace the slices under the pointer
	// without a `mouseleave`, so the read part resets here.
	const partKeys = parts.map(({ key }) => key).join("|");
	const [readFor, setReadFor] = React.useState(partKeys);
	if (readFor !== partKeys) {
		setReadFor(partKeys);
		tapped.current = null;
		setHovered(null);
		const kept = clearWhenEveryPinned(
			pinned.filter((key) => parts.some((part) => part.key === key)),
			pinnableKeys(parts, onPartClick !== undefined),
		);
		if (kept.length !== pinned.length) setPinned(kept);
	}
	const lit = new Set(
		hovered === null
			? parts.flatMap(({ key }, index) => (pinned.includes(key) ? [index] : []))
			: [hovered],
	);
	const read = readOf(parts, lit);
	// A touch pointer reads through a tap or focus, not a hover. A hover that
	// changes the hole on a tap can make Safari drop the `click`.
	const hover = (index: number) => {
		if (pointer.current !== "touch") setHovered(index);
	};
	const recordPointer = (event: React.PointerEvent) => {
		pointer.current = event.pointerType;
	};
	const leave = () => {
		tapped.current = null;
		setHovered(null);
	};
	const open = (index: number, event: React.MouseEvent) => {
		// A click from the keyboard has no pointer, and `detail` is 0.
		const touch = event.detail > 0 && pointer.current === "touch";
		const key = parts[index]?.key ?? null;
		if (!(parts[index]?.opens && onPartClick)) {
			tapped.current = null;
			// A touch has no hover to leave, so the pin alone decides the hole.
			if (touch) setHovered(null);
			const pinnable = pinnableKeys(parts, onPartClick !== undefined);
			if (key !== null)
				setPinned((current) => togglePartPin(current, key, pinnable));
			return;
		}
		if (touch && tapped.current !== key) {
			tapped.current = key;
			setHovered(index);
			return;
		}
		onPartClick(givenParts.findIndex((part) => part.key === key));
	};
	const unexplained = missingNames(givenParts, whole);
	if (parts.length === 0) {
		return (
			<p
				data-slot="parts-donut"
				className={cn("text-sm text-muted-foreground", className)}
				{...props}
			>
				{emptyText(givenParts)}
			</p>
		);
	}
	return (
		<div
			data-slot="parts-donut"
			className={cn("flex flex-wrap items-center gap-6", className)}
			{...props}
			onPointerDownCapture={(event) => {
				recordPointer(event);
				props.onPointerDownCapture?.(event);
			}}
			onPointerOverCapture={(event) => {
				recordPointer(event);
				props.onPointerOverCapture?.(event);
			}}
		>
			<div className="relative size-56 shrink-0 has-[[data-chart-failed]]:[&_[data-slot=donut-hole]]:hidden">
				<ChartContainer config={{}} className="aspect-square size-full">
					<PieChart aria-label={label}>
						<Pie
							data={slices}
							dataKey="value"
							nameKey="name"
							innerRadius="54%"
							outerRadius="94%"
							startAngle={90}
							endAngle={-270}
							paddingAngle={slices.length > 1 ? SLICE_GAP : 0}
							stroke="none"
							isAnimationActive={false}
							onMouseLeave={leave}
							shape={(sector: PieSectorShapeProps) => (
								<Sector
									{...sector}
									outerRadius={
										sector.outerRadius +
										(lit.has(slices[sector.index]?.index ?? -1) ? POP_OUT : 0)
									}
								/>
							)}
						>
							{slices.map((slice) => (
								<Cell
									key={slice.key}
									{...markName(format(slice.value), slice.name)}
									data-part={slice.key}
									fill={slice.color}
									opacity={
										lit.size === 0 || lit.has(slice.index)
											? 1
											: FADED_PART_OPACITY
									}
									className={cn(FADE_TRANSITION, "cursor-pointer")}
									onMouseEnter={() => hover(slice.index)}
									onClick={(event: React.MouseEvent) =>
										open(slice.index, event)
									}
								/>
							))}
						</Pie>
					</PieChart>
				</ChartContainer>
				<p
					data-slot="donut-hole"
					className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5 px-14 text-center"
				>
					{read === null ? (
						<span className="font-monospace text-lg">{total}</span>
					) : (
						<>
							<span className="text-xs text-muted-foreground">{read.name}</span>
							<span className="font-monospace text-lg">
								{format(read.value)}
							</span>
							<span className="font-monospace text-xs text-muted-foreground">
								{share(read.value) ?? ""}
							</span>
						</>
					)}
				</p>
			</div>
			<div className="grid min-w-48 flex-1 gap-2">
				<ul className="grid gap-1 text-sm">
					{parts.map((part, index) => (
						<li key={part.key}>
							<LegendEntry
								part={part}
								format={format}
								share={share(part.value)}
								faded={lit.size > 0 && !lit.has(index)}
								opens={Boolean(part.opens && onPartClick)}
								pinned={pinned.includes(part.key)}
								onClick={(event) => open(index, event)}
								onHover={(on) => (on ? hover(index) : leave())}
								onFocus={() => setHovered(index)}
							/>
						</li>
					))}
				</ul>
				{unexplained.length > 0 && (
					<p className="px-2 text-xs text-muted-foreground">
						{missingLine(unexplained)}
					</p>
				)}
			</div>
		</div>
	);
}

/** Returns `true` when the donut lists the part: it has a value other than zero. */
function isListed(part: DonutPart): part is ListedPart {
	return part.value !== null && part.value !== 0;
}

/**
 * Returns the names of the parts with no value, or none when the other parts
 * add up to `whole` within {@link ROUNDING}. Without a whole, a gap cannot be
 * ruled out, so it returns them all.
 */
function missingNames(
	parts: readonly DonutPart[],
	whole: number | null | undefined,
): string[] {
	const sum = parts.reduce((total, { value }) => total + (value ?? 0), 0);
	const complete =
		typeof whole === "number" &&
		Math.abs(whole - sum) <= Math.abs(whole) * ROUNDING;
	return complete
		? []
		: parts.flatMap(({ name, value }) => (value === null ? [name] : []));
}

/** The line in place of the ring, for parts that are each zero or missing. */
function emptyText(parts: readonly DonutPart[]): string {
	if (parts.length === 0) return NO_VALUES;
	const missing = parts.flatMap(({ name, value }) =>
		value === null ? [name] : [],
	);
	if (missing.length === 0) return "Every part of this chart is zero.";
	return missing.length === parts.length
		? missingLine(missing)
		: `${missingLine(missing)} Every other part is zero.`;
}

/** The line that names the parts with no value. */
function missingLine(names: readonly string[]): string {
	return `The company file holds no value for: ${names.join(", ")}.`;
}

/** The keys of the parts that a click pins. When the ring opens parts, a part that opens is left out. */
function pinnableKeys(
	parts: readonly DonutPart[],
	opensParts: boolean,
): string[] {
	return parts.flatMap((part) => (part.opens && opensParts ? [] : [part.key]));
}

/** Returns no pins when several pins hold every key in `pinnable`, or else `pins`. */
function clearWhenEveryPinned(
	pins: readonly string[],
	pinnable: readonly string[],
): string[] {
	return pins.length > 1 && pinnable.every((key) => pins.includes(key))
		? []
		: [...pins];
}

/** Returns the pins after a click on the part at `key`: the part joins the pins, or leaves them when it is pinned. */
function togglePartPin(
	pinned: readonly string[],
	key: string,
	pinnable: readonly string[],
): string[] {
	const next = pinned.includes(key)
		? pinned.filter((pin) => pin !== key)
		: [...pinned, key];
	return clearWhenEveryPinned(next, pinnable);
}

/**
 * What the hole names for the lit parts at `lit`: nothing when none is lit,
 * the part when one is, or else the count and the sum of their values.
 */
function readOf(
	parts: readonly ListedPart[],
	lit: ReadonlySet<number>,
): { name: string; value: number } | null {
	const read = [...lit].flatMap((index) => parts[index] ?? []);
	if (read.length === 0) return null;
	if (read.length === 1) return read[0] ?? null;
	return {
		name: `${read.length} parts`,
		value: read.reduce((sum, { value }) => sum + value, 0),
	};
}

/**
 * One row of the legend: the swatch, the name, the value and the share, as a
 * button. A row that opens its part ends in `›`. A row that does not open
 * pins its part, and states the pin through `aria-pressed`.
 */
function LegendEntry({
	part,
	format,
	share,
	faded,
	opens,
	pinned,
	onClick,
	onHover,
	onFocus,
}: {
	part: ListedPart;
	format: (value: number) => string;
	share: string | null;
	faded: boolean;
	opens: boolean;
	pinned: boolean;
	onClick: (event: React.MouseEvent) => void;
	onHover: (on: boolean) => void;
	/** Called when the button takes focus. Focus reads the part whatever the pointer. */
	onFocus: () => void;
}) {
	const drawn = part.value > 0;
	const content = (
		<>
			<span
				aria-hidden="true"
				className="size-2.5 shrink-0 rounded-[2px] border"
				style={{
					borderColor: part.color,
					background: drawn ? part.color : "transparent",
				}}
			/>
			<span className="flex-1 text-left" data-part="name">
				{part.name}
			</span>
			<span className="font-monospace">{format(part.value)}</span>
			<span
				className="w-12 text-right font-monospace text-muted-foreground"
				data-part="share"
			>
				{share ?? ""}
			</span>
			{opens && (
				<span aria-hidden="true" className="text-muted-foreground">
					›
				</span>
			)}
		</>
	);
	const row = cn(
		"flex min-h-8 w-full items-center gap-2 rounded-sm px-2 pointer-coarse:min-h-11",
		FADE_TRANSITION,
	);
	const fade = { opacity: faded ? FADED_PART_OPACITY : 1 };
	return (
		<button
			type="button"
			className={cn(row, "btn-tactile hover:bg-muted", pinned && "bg-muted")}
			style={fade}
			aria-pressed={opens ? undefined : pinned}
			onClick={onClick}
			onMouseEnter={() => onHover(true)}
			onMouseLeave={() => onHover(false)}
			onFocus={onFocus}
			onBlur={() => onHover(false)}
		>
			{content}
		</button>
	);
}
