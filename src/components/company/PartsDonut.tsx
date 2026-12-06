import * as React from "react";
import { Cell, Pie, PieChart } from "recharts";

import { ChartContainer, FADE_TRANSITION } from "@/components/ui/chart";
import { cn } from "@/lib/utils";

/** The opacity of the other slices while the pointer is on one slice. */
const FADED = 0.4;
/** The gap between two slices, in degrees. */
const SLICE_GAP = 1;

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

/** Props for {@link PartsDonut}. */
export interface PartsDonutProps
	extends Omit<React.ComponentProps<"div">, "children"> {
	/** The parts in the order of the legend. The ring draws them clockwise from the top. */
	parts: readonly DonutPart[];
	/** Writes a value, such as `$112.1B`. */
	format: (value: number) => string;
	/** The whole, written in the hole, such as `$404.6B`. */
	total: string;
	/** Names the chart for a screen reader, such as `Liabilities and equity at the end of FY2026`. */
	label: string;
	/** Called with the index of the part that the reader clicks, for a part that `opens`. */
	onPartClick?: (index: number) => void;
}

/**
 * A ring of the parts of one whole at one date (DESIGN.md §3 "Form"), with
 * the whole in the hole and a legend of every part and its value. A part
 * above zero draws a slice. A part at or below zero, or a missing part, draws
 * no slice, and its legend swatch is hollow, so the legend still lists its
 * value. The pointer on a slice fades the others. A part that `opens` is a
 * button in the legend, and a click on its slice does the same.
 */
export function PartsDonut({
	parts,
	format,
	total,
	label,
	onPartClick,
	className,
	...props
}: PartsDonutProps) {
	const [hovered, setHovered] = React.useState<number | null>(null);
	const slices = parts
		.map((part, index) => ({ ...part, index }))
		.filter(({ value }) => value !== null && value > 0);
	const open = (index: number) => {
		if (parts[index]?.opens) onPartClick?.(index);
	};
	return (
		<div
			data-slot="parts-donut"
			className={cn("flex flex-wrap items-center gap-6", className)}
			{...props}
		>
			<div className="relative size-56 shrink-0">
				<ChartContainer config={{}} className="aspect-square size-full">
					<PieChart title={label}>
						<Pie
							data={slices}
							dataKey="value"
							nameKey="name"
							innerRadius="58%"
							outerRadius="100%"
							startAngle={90}
							endAngle={-270}
							paddingAngle={slices.length > 1 ? SLICE_GAP : 0}
							stroke="none"
							isAnimationActive={false}
							onMouseLeave={() => setHovered(null)}
						>
							{slices.map((slice) => (
								<Cell
									key={slice.key}
									data-part={slice.key}
									fill={slice.color}
									opacity={
										hovered === null || hovered === slice.index ? 1 : FADED
									}
									className={cn(
										FADE_TRANSITION,
										slice.opens && onPartClick && "cursor-pointer",
									)}
									onMouseEnter={() => setHovered(slice.index)}
									onClick={() => open(slice.index)}
								/>
							))}
						</Pie>
					</PieChart>
				</ChartContainer>
				<p className="pointer-events-none absolute inset-0 flex items-center justify-center font-monospace text-lg">
					{total}
				</p>
			</div>
			<ul className="grid min-w-48 flex-1 gap-1 text-sm">
				{parts.map((part, index) => (
					<li key={part.key}>
						<LegendEntry
							part={part}
							format={format}
							faded={hovered !== null && hovered !== index}
							onClick={
								part.opens && onPartClick ? () => open(index) : undefined
							}
							onHover={(on) => setHovered(on ? index : null)}
						/>
					</li>
				))}
			</ul>
		</div>
	);
}

/** One row of the legend: the swatch, the name and the value. A part that opens is a button. */
function LegendEntry({
	part,
	format,
	faded,
	onClick,
	onHover,
}: {
	part: DonutPart;
	format: (value: number) => string;
	faded: boolean;
	onClick: (() => void) | undefined;
	onHover: (on: boolean) => void;
}) {
	const drawn = part.value !== null && part.value > 0;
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
			<span className="flex-1 text-left">{part.name}</span>
			<span
				className={cn(
					"font-monospace",
					part.value === null && "text-muted-foreground",
				)}
			>
				{part.value === null ? "—" : format(part.value)}
			</span>
			{onClick && (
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
	const fade = { opacity: faded ? FADED : 1 };
	if (!onClick) {
		return (
			// biome-ignore lint/a11y/noStaticElementInteractions: the hover only fades the other slices. It adds nothing that the row does not show.
			<div
				className={row}
				style={fade}
				onMouseEnter={() => onHover(true)}
				onMouseLeave={() => onHover(false)}
			>
				{content}
			</div>
		);
	}
	return (
		<button
			type="button"
			className={cn(row, "btn-tactile hover:bg-muted")}
			style={fade}
			onClick={onClick}
			onMouseEnter={() => onHover(true)}
			onMouseLeave={() => onHover(false)}
			onFocus={() => onHover(true)}
			onBlur={() => onHover(false)}
		>
			{content}
		</button>
	);
}
