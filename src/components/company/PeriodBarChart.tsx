import * as React from "react";
import {
	Bar,
	BarChart,
	type BarShapeProps,
	CartesianGrid,
	Rectangle,
	ReferenceLine,
	Tooltip,
	type TooltipContentProps,
	XAxis,
	YAxis,
} from "recharts";

import { ChartContainer } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import type { ChartSeriesProps } from "./ChartCard";
import { PeriodTooltip } from "./PeriodTooltip";
import {
	axisLabels,
	hasDerived,
	oldestFirst,
	type StackPart,
	seriesColor,
	stackParts,
	tooltipRows,
	valueExtent,
	valueTicks,
} from "./periodChart";

/** The widest bar, in px (DESIGN.md §3 "Marks"). */
const MAX_BAR_WIDTH = 24;
/** The gap between bars side by side and between the parts of a stack, in px. */
const BAR_GAP = 2;
/** The radius of the data end of a bar, in px. */
const BAR_RADIUS = 2;
/** The height of the mark of a reported zero, in px. */
const ZERO_MARK = 1;
/** The width of the zero line, in px. */
const ZERO_LINE = 1;
/** The room between the bars of a period and the tooltip, in px. */
const TOOLTIP_CLEARANCE = 12;

/** Axis text is mono at `text-xs`. ChartContainer sets the `muted-foreground` fill. */
const AXIS_TEXT = { fontFamily: "var(--font-monospace)", fontSize: 12 };

const COMPACT = new Intl.NumberFormat("en-US", {
	notation: "compact",
	maximumFractionDigits: 1,
});

/** One period of the plot: its place oldest first, its label, and one value per series. */
interface BarRow {
	readonly index: number;
	readonly label: string;
	readonly values: readonly (number | null)[];
}

/** Props for {@link PeriodBarChart}. */
export interface PeriodBarChartProps
	extends ChartSeriesProps,
		Omit<React.ComponentProps<"div">, "children"> {
	/** Names the chart for a screen reader, such as `Revenue and net income, FY2014 to FY2026`. */
	label: string;
	/** `grouped` draws the bars of a period side by side, and `stacked` stacks them as parts of a whole. */
	layout?: "grouped" | "stacked";
	/** `true` draws the latest period in `primary`. Use it for a chart of one series only. */
	emphasizeLatest?: boolean;
	/** Writes a value tick in a short form, such as `100B` or `25%`. Leave it out for the compact number, such as `−50B`. */
	formatTick?: (value: number) => string;
}

/**
 * A bar chart of amounts per period (DESIGN.md §3 "Charts"), on shadcn Chart
 * and Recharts. It draws one bar per period and series, side by side or
 * stacked. A missing value draws nothing and keeps its slot. A reported zero
 * draws a 1 px mark just above its base. A derived value draws with a 45° hatch, and
 * a negative value or part draws below the zero line. Hover, focus, or a tap
 * on the slot of a period shows the {@link PeriodTooltip}. The plot is one tab
 * stop: the arrow keys move between periods, and `Escape` hides the tooltip.
 * `ChartCard` holds it, and its "Data" table lists the same values.
 */
export function PeriodBarChart({
	periods: givenPeriods,
	series: givenSeries,
	label,
	layout = "grouped",
	emphasizeLatest = false,
	formatTick = (value) => COMPACT.format(value).replace("-", "−"),
	className,
	...props
}: PeriodBarChartProps) {
	const patternId = React.useId().replace(/:/g, "");
	const { periods, series } = React.useMemo(
		() => oldestFirst({ periods: givenPeriods, series: givenSeries }),
		[givenPeriods, givenSeries],
	);
	const rows = React.useMemo(
		(): BarRow[] =>
			periods.map((period, index) => ({
				index,
				label: period.label,
				values: series.map(({ points }) => points[index].value),
			})),
		[periods, series],
	);
	const stacks = React.useMemo(
		() =>
			layout === "stacked"
				? rows.map(({ values }) => stackParts(values))
				: null,
		[layout, rows],
	);
	const ticks = React.useMemo(() => {
		const { low, high } = valueExtent(
			rows.map(({ values }) => values),
			layout === "stacked",
		);
		return valueTicks(low, high);
	}, [rows, layout]);
	const latest = periods.length - 1;
	const fillOf = (seriesIndex: number, periodIndex: number) =>
		emphasizeLatest && periodIndex === latest
			? "var(--primary)"
			: seriesColor(seriesIndex);
	const hatchOf = (seriesIndex: number, periodIndex: number) =>
		emphasizeLatest && periodIndex === latest
			? `${patternId}-hatch-latest`
			: `${patternId}-hatch-${seriesIndex}`;
	const barsInSlot = layout === "stacked" ? 1 : series.length;
	const tooltipOffset =
		(barsInSlot * MAX_BAR_WIDTH + (barsInSlot - 1) * BAR_GAP) / 2 +
		TOOLTIP_CLEARANCE;

	return (
		<div
			data-slot="period-bar-chart"
			className={cn("grid gap-3", className)}
			{...props}
		>
			<Legend
				series={series}
				showsDerived={hasDerived(series)}
				patternId={patternId}
			/>
			<HatchPatterns
				id={patternId}
				colors={[
					...series.map((_, index) => seriesColor(index)),
					"var(--primary)",
				]}
			/>
			<ChartContainer
				config={{}}
				className={cn(
					"aspect-auto h-64 w-full rounded-sm",
					"has-[.recharts-surface:focus-visible]:ring-2 has-[.recharts-surface:focus-visible]:ring-ring",
				)}
			>
				<BarChart
					data={rows}
					title={label}
					barGap={BAR_GAP}
					maxBarSize={MAX_BAR_WIDTH}
					stackOffset={layout === "stacked" ? "sign" : undefined}
					margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
				>
					<CartesianGrid vertical={false} stroke="var(--border)" />
					<XAxis
						dataKey="label"
						ticks={axisLabels(periods)}
						axisLine={false}
						tickLine={false}
						tickMargin={8}
						tick={AXIS_TEXT}
					/>
					<YAxis
						axisLine={false}
						tickLine={false}
						ticks={ticks}
						domain={[ticks[0], ticks[ticks.length - 1]]}
						interval={0}
						tickFormatter={formatTick}
						tick={AXIS_TEXT}
						width={48}
					/>
					<Tooltip
						isAnimationActive={false}
						offset={tooltipOffset}
						cursor={{ fill: "var(--muted)", stroke: "none" }}
						content={(content: TooltipContentProps) => (
							<ActiveTooltip
								content={content}
								periods={periods}
								series={series}
							/>
						)}
					/>
					{series.map(({ key, name }, seriesIndex) => (
						<Bar
							key={key}
							name={name}
							dataKey={(row: BarRow) =>
								layout === "stacked"
									? (row.values[seriesIndex] ?? 0)
									: row.values[seriesIndex]
							}
							stackId={layout === "stacked" ? "parts" : undefined}
							isAnimationActive={false}
							shape={(shape: BarShapeProps) => {
								const periodIndex = (shape.payload as BarRow).index;
								const value = rows[periodIndex]?.values[seriesIndex] ?? null;
								const point = series[seriesIndex].points[periodIndex];
								return (
									<BarMark
										shape={shape}
										value={value}
										part={stacks?.[periodIndex][seriesIndex] ?? null}
										fill={
											point?.derived
												? `url(#${hatchOf(seriesIndex, periodIndex)})`
												: fillOf(seriesIndex, periodIndex)
										}
										zeroFill={fillOf(seriesIndex, periodIndex)}
									/>
								);
							}}
						/>
					))}
					<ReferenceLine
						y={0}
						stroke="var(--foreground)"
						strokeWidth={ZERO_LINE}
					/>
				</BarChart>
			</ChartContainer>
		</div>
	);
}

/**
 * One bar of a {@link PeriodBarChart}. The data end takes the 2 px radius,
 * and the end on the zero line stays square. A part of a stack that does not
 * sit on the zero line leaves a 2 px gap to the part below it. A missing
 * value draws nothing, and a reported zero draws a 1 px mark that sits on
 * the zero line, above its rule.
 */
function BarMark({
	shape,
	value,
	part,
	fill,
	zeroFill,
}: {
	shape: BarShapeProps;
	value: number | null;
	part: StackPart | null;
	fill: string;
	zeroFill: string;
}) {
	const x = Number(shape.x);
	const width = Number(shape.width);
	const y = Number(shape.y);
	const height = Number(shape.height);
	if (value === null || !Number.isFinite(x + y + width + height)) return null;
	if (value === 0) {
		return (
			<rect
				data-mark="zero"
				x={x}
				y={y - ZERO_LINE / 2 - ZERO_MARK}
				width={width}
				height={ZERO_MARK}
				fill={zeroFill}
			/>
		);
	}
	const top = Math.min(y, y + height);
	const bottom = Math.max(y, y + height);
	const gap = part !== null && !part.onZeroLine ? BAR_GAP : 0;
	const size = Math.max(bottom - top - gap, ZERO_MARK);
	const positive = value > 0;
	return (
		<Rectangle
			data-mark={positive ? "positive" : "negative"}
			x={x}
			y={positive ? bottom - gap - size : top + gap}
			width={width}
			height={size}
			fill={fill}
			radius={
				positive
					? [BAR_RADIUS, BAR_RADIUS, 0, 0]
					: [0, 0, BAR_RADIUS, BAR_RADIUS]
			}
		/>
	);
}

/**
 * The 45° hatch of a derived value: thin lines in the series color on the
 * page color. One pattern for each color, in an SVG of no size, so every bar
 * of the chart can name it.
 */
function HatchPatterns({
	id,
	colors,
}: {
	id: string;
	colors: readonly string[];
}) {
	return (
		<svg aria-hidden="true" className="absolute size-0" focusable="false">
			<defs>
				{colors.map((color, index) => (
					<pattern
						// biome-ignore lint/suspicious/noArrayIndexKey: two series can share chart-5, so the index is the only stable key.
						key={index}
						id={
							index === colors.length - 1
								? `${id}-hatch-latest`
								: `${id}-hatch-${index}`
						}
						width={4}
						height={4}
						patternUnits="userSpaceOnUse"
						patternTransform="rotate(45)"
					>
						<rect width={4} height={4} style={{ fill: "var(--background)" }} />
						<rect width={2} height={4} style={{ fill: color }} />
					</pattern>
				))}
			</defs>
		</svg>
	);
}

/**
 * The legend above the plot. It names each series when the chart has two or
 * more, and adds "Derived quarter" with a hatched swatch when a derived value
 * shows. A chart of one series without a derived value has no legend.
 */
function Legend({
	series,
	showsDerived,
	patternId,
}: {
	series: ChartSeriesProps["series"];
	showsDerived: boolean;
	patternId: string;
}) {
	const named = series.length > 1 ? series : [];
	if (named.length === 0 && !showsDerived) return null;
	return (
		<ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
			{named.map(({ key, name }, index) => (
				<li key={key} className="flex items-center gap-1.5">
					<span
						aria-hidden="true"
						className="size-2.5"
						style={{ backgroundColor: seriesColor(index) }}
					/>
					{name}
				</li>
			))}
			{showsDerived && (
				<li className="flex items-center gap-1.5">
					<svg aria-hidden="true" className="size-2.5" focusable="false">
						<rect
							width="100%"
							height="100%"
							fill={`url(#${patternId}-hatch-0)`}
						/>
					</svg>
					Derived quarter
				</li>
			)}
		</ul>
	);
}

/** Maps the active period of Recharts onto a {@link PeriodTooltip}. */
function ActiveTooltip({
	content,
	periods,
	series,
}: {
	content: TooltipContentProps;
	periods: ChartSeriesProps["periods"];
	series: ChartSeriesProps["series"];
}) {
	const index = Number(content.activeIndex);
	if (!content.active || !Number.isInteger(index) || !periods[index]) {
		return null;
	}
	return (
		<PeriodTooltip period={periods[index]} rows={tooltipRows(series, index)} />
	);
}
