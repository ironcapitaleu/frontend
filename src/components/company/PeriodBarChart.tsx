import * as React from "react";

import {
	ChartContainer,
	FADE_TRANSITION,
	FADED_OPACITY,
	FADED_PART_OPACITY,
	SeriesLegend,
	useSeriesFocus,
} from "@/components/ui/chart";
import {
	Bar,
	BarChart,
	type BarShapeProps,
	CartesianGrid,
	Rectangle,
	ReferenceLine,
	Tooltip,
	type TooltipContentProps,
	usePlotArea,
	useXAxisScale,
	XAxis,
	YAxis,
} from "@/components/ui/chart/recharts";
import { type MarkName, markName } from "@/lib/feedback/marks";
import { cn } from "@/lib/utils";
import type { ChartSeriesProps } from "./ChartCard";
import { PeriodTooltip } from "./PeriodTooltip";
import {
	axisEnds,
	axisEndText,
	type BarBox,
	type PickedBar,
	drawnSeries,
	flooredValues,
	MIN_MARK_SHARE,
	markSpan,
	pickBar,
	hasDerived,
	NO_VALUES,
	type StackPart,
	PERIOD_GAP,
	PERIOD_INTERVAL,
	RAISED_NOTE,
	seriesColor,
	stackParts,
	type TooltipRow,
	tooltipRows,
	valueAxisWidth,
	valueExtent,
	valueTicks,
} from "./periodChart";
import { type PeriodRange, type RangeSlots, rangeSlots } from "./periodRange";
import { usePeriodRange } from "./usePeriodRange";
import { useTooltipEscape } from "./useTooltipEscape";

/** No period is pinned. One array, so a chart without pins keeps a stable prop. */
const NO_PINS: readonly string[] = [];

/** The widest bar, in px (DESIGN.md §3 "Marks"). */
const MAX_BAR_WIDTH = 24;
/** The gap between bars side by side, in px. */
const BAR_GAP = 2;
/** The gap between the parts of a stack, in px. */
const STACK_GAP = 1;
/** The radius of the data end of a bar, in px. */
const BAR_RADIUS = 2;
/** The height of the mark of a reported zero, in px. */
const ZERO_MARK = 1;
/** The width of the zero line, in px. */
const ZERO_LINE = 1;
/** The room between the bars of a period and the tooltip, in px. */
const TOOLTIP_CLEARANCE = 12;

/** Axis text is mono at 12 px. ChartContainer sets the `muted-foreground` fill. */
const AXIS_TEXT = { fontFamily: "var(--font-monospace)", fontSize: 12 };

const COMPACT = new Intl.NumberFormat("en-US", {
	notation: "compact",
	maximumFractionDigits: 1,
});

/** One period of the plot: its place oldest first, its end date and label, and one value per series. */
interface BarRow {
	readonly index: number;
	/** The category of the period axis. */
	readonly end: string;
	readonly label: string;
	readonly values: readonly (number | null)[];
	/** The values that draw the bars, each mark at least its floor (DESIGN.md §3 "Values of very different sizes"). */
	readonly drawn: readonly (number | null)[];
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
	/** The color of each series. Leave it out for `chart-1`, `chart-2`, and so on, in order. */
	colors?: readonly string[];
	/** Colors each bar by the sign of its value, in place of the series color. Use it for a chart of one series of changes. */
	signColors?: SignColors;
	/** `true` draws a plot half as tall, for a chart under another chart. */
	short?: boolean;
	/** The end dates of the pinned periods. A pinned period draws a band behind its bars. */
	pinned?: readonly string[];
	/** The end dates of the periods that another card lights, or `null`. The bars of the other periods fade. */
	lit?: string | readonly string[] | null;
	/** Gets the end date of the period under the pointer, or `null` when the pointer leaves. */
	onLight?: (end: string | null) => void;
	/** Gets the end date of a period that a click, a tap, Space, or Enter pins. `additive` is `true` with ⌘ or Ctrl, or by touch. */
	onPin?: (end: string, additive: boolean) => void;
	/**
	 * Called with the bar that the reader clicks or taps, such as a part that
	 * opens its own parts. Indexes count the periods oldest first and the
	 * series in the order of `series`. A bar that draws nothing calls nothing.
	 * The keyboard does not call it. A card that passes it also holds a
	 * control that does the same by keyboard.
	 */
	onBarClick?: (bar: PickedBar) => void;
	/** The periods that the reader picked with `onRange`, or `null`. The bars outside it fade. */
	range?: PeriodRange | null;
	/** The tint of the band behind `range`, a CSS color such as `var(--positive)`. */
	rangeColor?: string;
	/**
	 * Gets the range that the reader picks: a drag across the bars with the
	 * mouse, a tap on the first bar and then on the last, or Shift and an
	 * arrow key. It gets `null` when the reader clears the range. Leave out
	 * `onPin` and `onBarClick` with it, since a click picks a range.
	 */
	onRange?: (range: PeriodRange | null) => void;
	/** Elements outside the chart where a click keeps the range, such as a card that shows it. */
	keepRangeOn?: readonly React.RefObject<HTMLElement | null>[];
	/** A level to read the bars against, drawn as a dashed line across the plot, such as the cash beside a debt ladder. */
	reference?: ChartReference | null;
}

/** A level that a bar chart draws as a dashed line with its label at the left. */
export interface ChartReference {
	readonly value: number;
	/** The text under the left end of the line, such as `Cash $76.8B at 2026-06-30`. */
	readonly label: string;
}

/** The colors of a bar by the sign of its value, CSS colors such as `var(--positive)`. */
export interface SignColors {
	/** The color of a bar below zero. */
	readonly below: string;
	/** The color of a bar at or above zero. */
	readonly above: string;
}

/**
 * A bar chart of amounts per period (DESIGN.md §3 "Charts"), on shadcn Chart
 * and Recharts. It draws one bar per period and series, side by side or
 * stacked. A missing value draws nothing and keeps its slot. A reported zero
 * draws a 1 px mark just above its base. A derived value draws with a 45° hatch, and
 * a negative value or part draws below the zero line. The pointer or a tap
 * on the column of a bar shows that bar alone in a {@link PeriodTooltip}, and
 * the other bars fade. The plot is one tab stop: focus and the arrow keys show
 * every series of a period, and `Escape` hides the tooltip. A change of
 * periods, series or layout also hides the tooltip that the pointer shows.
 * A chart with no value draws no plot and says so.
 * A series with no value in the periods has no slot, and the legend and the
 * tooltip leave it out. The other series keep their colors.
 * A chart of two or more series draws a `SeriesLegend` whose entries focus a
 * series, and the bars of the other series fade (DESIGN.md §3 "Focus"). If only
 * one of them has a value, the legend names it and focuses nothing.
 * `ChartCard` holds it and its focus, and its "Data" table lists the same
 * values. With `onPin`, a click, a tap, Space, or Enter pins the period of
 * a bar, and `pinned` draws a band behind each pinned period. With `lit`,
 * the bars of the other periods fade. With `signColors`, a bar takes the
 * color of the sign of its value. With `onRange`, a drag picks a run of
 * periods: a tinted band and two dashed lines mark it, and the bars outside
 * it fade. A click, `Escape`, a click outside the plot and outside
 * `keepRangeOn`, or the chart leaving the page clears it.
 */
export function PeriodBarChart({
	periods: givenPeriods,
	series: givenSeries,
	label,
	layout = "grouped",
	emphasizeLatest = false,
	formatTick = (value) => COMPACT.format(value).replace("-", "−"),
	colors,
	signColors,
	short = false,
	pinned = NO_PINS,
	lit = null,
	onLight,
	onPin,
	onBarClick,
	range = null,
	rangeColor = "var(--primary)",
	onRange,
	keepRangeOn,
	reference = null,
	className,
	...props
}: PeriodBarChartProps) {
	// A pattern id goes into `url(#…)`, so it keeps only the characters that need no escape.
	const patternId = React.useId().replace(/[^\w-]/g, "");
	const { periods, series, places } = React.useMemo(
		() => drawnSeries({ periods: givenPeriods, series: givenSeries }),
		[givenPeriods, givenSeries],
	);
	const values = React.useMemo(
		() =>
			periods.map((_, index) =>
				series.map(({ points }) => points[index].value),
			),
		[periods, series],
	);
	const ticks = React.useMemo(() => {
		const { low, high } = valueExtent(values, layout === "stacked");
		const level = reference?.value ?? 0;
		return valueTicks(Math.min(low, level), Math.max(high, level));
	}, [values, layout, reference]);
	const floored = React.useMemo(() => {
		const low = ticks[0];
		const high = ticks[ticks.length - 1];
		return values.map((period) =>
			flooredValues(
				period,
				MIN_MARK_SHARE * (high - low),
				layout === "stacked",
				{
					low: -low,
					high,
				},
			),
		);
	}, [values, ticks, layout]);
	const rows = React.useMemo(
		(): BarRow[] =>
			periods.map((period, index) => ({
				index,
				end: period.end,
				label: period.label,
				values: values[index],
				drawn: floored[index].values,
			})),
		[periods, values, floored],
	);
	const raised = floored.some((period) => period.raised);
	const stacks = React.useMemo(
		() =>
			layout === "stacked" ? rows.map(({ drawn }) => stackParts(drawn)) : null,
		[layout, rows],
	);
	const latest = periods.length - 1;
	const colorOf = (seriesIndex: number) =>
		colors?.[places[seriesIndex]] ?? seriesColor(places[seriesIndex]);
	const fillOf = (seriesIndex: number, periodIndex: number) => {
		if (emphasizeLatest && periodIndex === latest) return "var(--primary)";
		if (signColors === undefined) return colorOf(seriesIndex);
		const value = rows[periodIndex]?.values[seriesIndex] ?? 0;
		return value < 0 ? signColors.below : signColors.above;
	};
	const litEnds = lit === null ? null : typeof lit === "string" ? [lit] : lit;
	const hatchOf = (seriesIndex: number, periodIndex: number) =>
		emphasizeLatest && periodIndex === latest
			? `${patternId}-hatch-latest`
			: `${patternId}-hatch-${seriesIndex}`;
	const focus = useSeriesFocus(series.map(({ key }) => key));
	const plot = React.useRef<HTMLDivElement>(null);
	const slots = React.useRef<SlotGeometry | null>(null);
	const [bands, setBands] = React.useState<SlotGeometry | null>(null);
	const lastPointer = React.useRef("mouse");
	const lastPicked = React.useRef<number | null>(null);
	const keyboardPeriod = React.useRef<number | null>(null);
	const [hovered, setHovered] = React.useState<HoveredBar | null>(null);
	const dataKey = JSON.stringify([
		periods.map(({ end }) => end),
		series.map(({ key }) => key),
		layout,
	]);
	const [hoveredDataKey, setHoveredDataKey] = React.useState(dataKey);
	if (hoveredDataKey !== dataKey) {
		// The picked bar holds a period, a series and a box of the old data, so it is dropped.
		setHoveredDataKey(dataKey);
		setHovered(null);
	}
	const locate = (event: React.MouseEvent): HoveredBar | null => {
		const surface = plot.current?.querySelector(".recharts-surface");
		if (!surface || !slots.current) return null;
		const origin = surface.getBoundingClientRect();
		const picked = pickBar({
			x: event.clientX - origin.left,
			y: event.clientY - origin.top,
			...slots.current,
			periodCount: periods.length,
			stacked: layout === "stacked",
			seriesCenters: series.map((_, index) =>
				seriesCenter(surface, origin, slots.current, index),
			),
			boxOf: (period, index) => boxOf(surface, origin, period, index),
		});
		if (!picked) return null;
		const x = event.clientX - origin.left;
		const bars = series
			.map((_, index) => boxOf(surface, origin, picked.period, index))
			.filter((box) => box !== null);
		return {
			...picked,
			box: boxOf(surface, origin, picked.period, picked.series),
			periodLeft: Math.min(x, ...bars.map(({ left }) => left)),
			periodRight: Math.max(x, ...bars.map(({ right }) => right)),
			plotWidth: plot.current?.clientWidth ?? 0,
			x,
			y: event.clientY - origin.top,
		};
	};
	const pick = (event: React.PointerEvent) => {
		if (picking.isDragging()) return;
		const next = locate(event);
		lastPicked.current = next?.period ?? null;
		onLight?.(next ? (periods[next.period]?.end ?? null) : null);
		setHovered((current) => (sameBar(current, next) ? current : next));
	};
	useTooltipEscape(plot);
	React.useEffect(() => {
		if (!hovered) return;
		const clearOnEscape = (event: KeyboardEvent) => {
			if (event.key === "Escape") setHovered(null);
		};
		const clearOnTapOutside = (event: PointerEvent) => {
			if (!plot.current?.contains(event.target as Node)) setHovered(null);
		};
		document.addEventListener("keydown", clearOnEscape);
		document.addEventListener("pointerdown", clearOnTapOutside);
		return () => {
			document.removeEventListener("keydown", clearOnEscape);
			document.removeEventListener("pointerdown", clearOnTapOutside);
		};
	}, [hovered]);
	const picking = usePeriodRange({
		plot,
		periods,
		range,
		onRange,
		keepOn: keepRangeOn,
	});
	const ranged = rangeSlots(periods, range);
	const opacityOf = (seriesIndex: number, periodIndex: number) =>
		Math.min(
			ranged && (periodIndex < ranged.first || periodIndex > ranged.last)
				? FADED_PART_OPACITY
				: 1,
			litEnds !== null && !litEnds.includes(periods[periodIndex]?.end ?? "")
				? FADED_PART_OPACITY
				: 1,
			hovered &&
				(hovered.period !== periodIndex || hovered.series !== seriesIndex)
				? FADED_PART_OPACITY
				: 1,
			focus.isFaded(series[seriesIndex].key) ? FADED_OPACITY : 1,
		);
	const rowsOf = (periodIndex: number) =>
		tooltipRows(series, periodIndex).map((row, seriesIndex) => ({
			...row,
			color: fillOf(seriesIndex, periodIndex),
			faded: focus.isFaded(row.key),
		}));
	const barsInSlot = layout === "stacked" ? 1 : series.length;
	const tooltipOffset =
		(barsInSlot * MAX_BAR_WIDTH + (barsInSlot - 1) * BAR_GAP) / 2 +
		TOOLTIP_CLEARANCE;

	if (rows.every(({ values }) => values.every((value) => value === null))) {
		return (
			<p
				data-slot="period-bar-chart"
				className={cn("text-sm text-muted-foreground", className)}
				{...props}
			>
				{NO_VALUES}
			</p>
		);
	}

	return (
		<div
			data-slot="period-bar-chart"
			className={cn("grid gap-3", className)}
			{...props}
		>
			<SeriesLegend
				mark="bar"
				focus={series.length > 1 ? focus : undefined}
				entries={
					givenSeries.length > 1
						? series.map(({ key, name }, index) => ({
								key,
								name,
								color: colorOf(index),
							}))
						: []
				}
			>
				{hasDerived(series) && (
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
			</SeriesLegend>
			<HatchPatterns
				id={patternId}
				colors={[...series.map((_, index) => colorOf(index)), "var(--primary)"]}
			/>
			{/* The pointer picks one bar here, and the keyboard moves through the periods in Recharts. */}
			{/* biome-ignore lint/a11y/noStaticElementInteractions: the plot inside is the focusable element. The keyboard path is the Recharts accessibility layer. */}
			<div
				ref={plot}
				className={cn(
					"relative",
					onBarClick && hovered?.box && "cursor-pointer",
					onRange && "cursor-col-resize",
				)}
				onPointerMove={(event) => {
					picking.move(event, slots.current);
					pick(event);
				}}
				onPointerDown={(event) => {
					lastPointer.current = event.pointerType;
					if (picking.start(event, slots.current)) setHovered(null);
					else pick(event);
				}}
				onPointerUp={(event) => picking.end(event, slots.current)}
				onPointerCancel={picking.cancel}
				onPointerLeave={(event) => {
					if (event.pointerType !== "touch") {
						setHovered(null);
						onLight?.(null);
					}
				}}
				onClick={(event) => {
					const clicked = onBarClick ? locate(event) : null;
					if (clicked?.box)
						onBarClick?.({
							period: clicked.period,
							series: places[clicked.series],
						});
					const end = periods[lastPicked.current ?? -1]?.end;
					if (!onPin || end === undefined) return;
					onPin(
						end,
						event.metaKey || event.ctrlKey || lastPointer.current === "touch",
					);
				}}
				onKeyDown={(event) => {
					picking.key(event, keyboardPeriod.current);
					const end = periods[keyboardPeriod.current ?? -1]?.end;
					if (!onPin || end === undefined) return;
					if (event.key !== "Enter" && event.key !== " ") return;
					event.preventDefault();
					onPin(end, event.metaKey || event.ctrlKey);
				}}
				// A click with the mouse keeps the focus off the plot, so it never opens the keyboard tooltip.
				onMouseDown={(event) => event.preventDefault()}
				onKeyUp={(event) => {
					if (event.key === "Shift") picking.releaseKeys();
				}}
				onBlur={picking.releaseKeys}
			>
				{bands && (
					<RangeMarks
						bands={bands}
						slots={ranged}
						anchor={picking.tapAnchor}
						color={rangeColor}
					/>
				)}
				{bands &&
					periods.map(({ end }, index) =>
						pinned.includes(end) ? (
							<span
								key={end}
								aria-hidden="true"
								data-part="pinned"
								data-end={end}
								className="pointer-events-none absolute rounded-sm bg-stripe"
								style={{
									left: bands.firstSlot + index * bands.slotWidth,
									width: bands.slotWidth,
									top: bands.plotTop,
									height: bands.plotHeight,
								}}
							/>
						) : null,
					)}
				<ChartContainer
					config={{}}
					className={cn(
						"relative aspect-auto w-full rounded-sm",
						short ? "h-32" : "h-64",
						"has-[.recharts-surface:focus-visible]:ring-2 has-[.recharts-surface:focus-visible]:ring-ring",
					)}
				>
					<BarChart
						data={rows}
						aria-label={label}
						barGap={BAR_GAP}
						maxBarSize={MAX_BAR_WIDTH}
						stackOffset={layout === "stacked" ? "sign" : undefined}
						margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
					>
						<CartesianGrid vertical={false} stroke="var(--border)" />
						<SlotProbe
							firstEnd={rows[0]?.end}
							secondEnd={rows[1]?.end}
							onMeasure={(geometry) => {
								slots.current = geometry;
								setBands((current) =>
									geometry !== null &&
									current?.firstSlot === geometry.firstSlot &&
									current.slotWidth === geometry.slotWidth &&
									current.plotTop === geometry.plotTop &&
									current.plotHeight === geometry.plotHeight
										? current
										: geometry,
								);
							}}
						/>
						<XAxis
							dataKey="end"
							ticks={axisEnds(periods)}
							interval={PERIOD_INTERVAL}
							minTickGap={PERIOD_GAP}
							axisLine={false}
							tickLine={false}
							tickMargin={8}
							tick={AXIS_TEXT}
							tickFormatter={(end: string) => axisEndText(periods, end)}
						/>
						<YAxis
							axisLine={false}
							tickLine={false}
							ticks={ticks}
							domain={[ticks[0], ticks[ticks.length - 1]]}
							interval={0}
							tickFormatter={formatTick}
							tick={AXIS_TEXT}
							width={valueAxisWidth(ticks.map(formatTick))}
						/>
						<Tooltip
							isAnimationActive={false}
							offset={tooltipOffset}
							cursor={false}
							content={(content: TooltipContentProps) => (
								<KeyboardTooltip
									onActive={(index) => {
										keyboardPeriod.current = index;
									}}
									barPicked={hovered !== null || picking.dragging}
									content={content}
									periods={periods}
									rowsOf={rowsOf}
								/>
							)}
						/>
						{series.map(({ name }, seriesIndex) => (
							<Bar
								// biome-ignore lint/suspicious/noArrayIndexKey: Recharts draws the bars in the order they mount. With the index as the key, a series that joins in front of the others still draws in the order of `series`.
								key={seriesIndex}
								name={name}
								dataKey={(row: BarRow) =>
									layout === "stacked"
										? (row.drawn[seriesIndex] ?? 0)
										: row.drawn[seriesIndex]
								}
								stackId={layout === "stacked" ? "parts" : undefined}
								isAnimationActive={false}
								shape={(shape: BarShapeProps) => {
									const periodIndex = (shape.payload as BarRow).index;
									// When the data loses periods, Recharts draws one more frame with the old rows. A bar of a period that is gone draws nothing.
									if (rows[periodIndex] === undefined) return <g />;
									const value = rows[periodIndex].values[seriesIndex] ?? null;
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
											opacity={opacityOf(seriesIndex, periodIndex)}
											periodIndex={periodIndex}
											seriesIndex={seriesIndex}
											name={
												value === null
													? null
													: markName(
															series[seriesIndex].format(value),
															`${series[seriesIndex].name}, ${rows[periodIndex].label}`,
														)
											}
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
						{reference && (
							<ReferenceLine
								y={reference.value}
								stroke="var(--chart-2)"
								strokeWidth={1.5}
								strokeDasharray="4 3"
								label={{
									value: reference.label,
									position: "insideTopLeft",
									fill: "var(--chart-2)",
									fontSize: 12,
								}}
							/>
						)}
					</BarChart>
				</ChartContainer>
				{hovered && (
					<BarTooltip hovered={hovered} periods={periods} rowsOf={rowsOf} />
				)}
			</div>
			{raised && (
				<p
					data-slot="chart-raised-note"
					className="text-xs text-muted-foreground"
				>
					{RAISED_NOTE}
				</p>
			)}
		</div>
	);
}

/** The share of the range color in the band behind a range. */
const RANGE_TINT = "10%";

/**
 * The marks of a picked range: a band in its color behind its periods, and a
 * dashed line through the middle of its first and its last period. The first
 * tap of a touch draws its dashed line alone.
 */
function RangeMarks({
	bands,
	slots,
	anchor,
	color,
}: {
	bands: SlotGeometry;
	slots: RangeSlots | null;
	anchor: number | null;
	color: string;
}) {
	const lines =
		slots === null
			? anchor === null
				? []
				: [anchor]
			: [slots.first, slots.last];
	const box = { top: bands.plotTop, height: bands.plotHeight };
	return (
		<>
			{slots && (
				<span
					aria-hidden="true"
					data-part="range"
					className="pointer-events-none absolute"
					style={{
						...box,
						left: bands.firstSlot + slots.first * bands.slotWidth,
						width: (slots.last - slots.first + 1) * bands.slotWidth,
						background: `color-mix(in oklab, ${color} ${RANGE_TINT}, transparent)`,
					}}
				/>
			)}
			{lines.map((slot) => (
				<span
					key={slot}
					aria-hidden="true"
					data-part="range-end"
					className="pointer-events-none absolute border-l border-dashed border-muted-foreground"
					style={{
						...box,
						left: bands.firstSlot + (slot + 0.5) * bands.slotWidth,
					}}
				/>
			))}
		</>
	);
}

/** The bar under the pointer, with where it draws and where the pointer is, in px on the plot. */
interface HoveredBar extends PickedBar {
	/** The drawn bar, or `null` for a missing value. */
	readonly box: BarBox | null;
	/** The left edge of the bars of the period, or the pointer if it lies further left. */
	readonly periodLeft: number;
	/** The right edge of the bars of the period, or the pointer if it lies further right. */
	readonly periodRight: number;
	/** The width of the plot when the pointer picked the bar. */
	readonly plotWidth: number;
	readonly x: number;
	readonly y: number;
}

/** The slots of the periods on the plot, in px. */
interface SlotGeometry {
	readonly firstSlot: number;
	readonly slotWidth: number;
	/** The top of the plot area, without the axes. */
	readonly plotTop: number;
	readonly plotHeight: number;
}

function sameBar(a: PickedBar | null, b: PickedBar | null): boolean {
	return a?.period === b?.period && a?.series === b?.series;
}

/** Reads the drawn bar of a period and a series from the plot, or `null` when it draws nothing. */
function boxOf(
	surface: Element,
	origin: DOMRect,
	period: number,
	series: number,
): BarBox | null {
	const mark = surface.querySelector(
		`[data-period="${period}"][data-series="${series}"]`,
	);
	if (!mark) return null;
	const { left, right, top, bottom } = mark.getBoundingClientRect();
	return {
		left: left - origin.left,
		right: right - origin.left,
		top: top - origin.top,
		bottom: bottom - origin.top,
	};
}

/**
 * Reads the center of the bars of a series from the left edge of their slot.
 * Every period places the bar of a series at the same spot in its slot, so
 * the first drawn bar tells.
 */
function seriesCenter(
	surface: Element,
	origin: DOMRect,
	slots: SlotGeometry | null,
	series: number,
): number | null {
	const mark = surface.querySelector(`[data-series="${series}"]`);
	if (!mark || !slots) return null;
	const period = Number(mark.getAttribute("data-period"));
	const { left, width } = mark.getBoundingClientRect();
	return (
		left - origin.left + width / 2 - slots.firstSlot - period * slots.slotWidth
	);
}

/**
 * Measures the slots of the periods from the scale of the period axis. It
 * renders nothing. Recharts gives its scales only to the children of a chart.
 */
function SlotProbe({
	firstEnd,
	secondEnd,
	onMeasure,
}: {
	firstEnd: string | undefined;
	secondEnd: string | undefined;
	/** Gets the slots, or `null` when the scale gives no place, such as for a repeated end date. */
	onMeasure: (geometry: SlotGeometry | null) => void;
}) {
	const scale = useXAxisScale();
	const area = usePlotArea();
	React.useEffect(() => {
		if (!scale || !area || firstEnd === undefined) return;
		const first = Number(scale(firstEnd));
		const slotWidth =
			secondEnd === undefined ? area.width : Number(scale(secondEnd)) - first;
		const measured = Number.isFinite(first) && Number.isFinite(slotWidth);
		// `NaN` never equals itself, so a stored `NaN` renders the chart without end.
		onMeasure(
			measured
				? {
						firstSlot: first,
						slotWidth,
						plotTop: area.y,
						plotHeight: area.height,
					}
				: null,
		);
	});
	return null;
}

/**
 * The tooltip of the bar under the pointer: one row for its series, beside
 * the bars of its period, so it covers none of them. It moves to the left of
 * the period near the right edge of the plot.
 */
function BarTooltip({
	hovered,
	periods,
	rowsOf,
}: {
	hovered: HoveredBar;
	periods: ChartSeriesProps["periods"];
	/** Builds the tooltip rows of a period, one per series. */
	rowsOf: (period: number) => TooltipRow[];
}) {
	const right = hovered.periodRight;
	const left = hovered.periodLeft;
	const flips = right > hovered.plotWidth * 0.6;
	return (
		<PeriodTooltip
			className="pointer-events-none absolute z-10"
			style={{
				left: flips ? left - TOOLTIP_CLEARANCE : right + TOOLTIP_CLEARANCE,
				top: Math.max(0, (hovered.box?.top ?? hovered.y) - 8),
				transform: flips ? "translateX(-100%)" : undefined,
			}}
			period={periods[hovered.period]}
			rows={[rowsOf(hovered.period)[hovered.series]]}
		/>
	);
}

/**
 * One bar of a {@link PeriodBarChart}. The data end takes the 2 px radius,
 * and the end on the zero line stays square. A part of a stack that does not
 * sit on the zero line leaves a 1 px gap to the part below it.
 * {@link markSpan} places it. A missing value draws nothing, and a reported
 * zero draws a 1 px mark that sits on its base, above the rule.
 */
function BarMark({
	shape,
	value,
	part,
	fill,
	zeroFill,
	opacity,
	periodIndex,
	seriesIndex,
	name,
}: {
	shape: BarShapeProps;
	value: number | null;
	part: StackPart | null;
	fill: string;
	zeroFill: string;
	/** `1`, or less while the pointer is on another bar or the legend focus fades the series. */
	opacity: number;
	periodIndex: number;
	seriesIndex: number;
	/** The value and its place for a mark of feedback mode. */
	name: MarkName | null;
}) {
	const place = {
		...name,
		"data-period": periodIndex,
		"data-series": seriesIndex,
		opacity,
		className: FADE_TRANSITION,
	};
	const x = Number(shape.x);
	const width = Number(shape.width);
	const y = Number(shape.y);
	const height = Number(shape.height);
	if (value === null || !Number.isFinite(x + y + width + height)) return null;
	const span = markSpan({
		y,
		height,
		value,
		gap: part !== null && !part.onZeroLine ? STACK_GAP : 0,
		zeroMark: ZERO_MARK,
		zeroLine: ZERO_LINE,
	});
	if (span.kind === "zero") {
		return (
			<rect
				data-mark="zero"
				{...place}
				x={x}
				y={span.top}
				width={width}
				height={span.height}
				fill={zeroFill}
			/>
		);
	}
	return (
		<Rectangle
			data-mark={span.kind}
			{...place}
			x={x}
			y={span.top}
			width={width}
			height={span.height}
			fill={fill}
			radius={
				span.kind === "positive"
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
 * Maps the period that the keyboard reaches onto a {@link PeriodTooltip} with
 * one row per series. It shows nothing while the pointer or a tap picks a bar.
 */
function KeyboardTooltip({
	onActive,
	barPicked,
	content,
	periods,
	rowsOf,
}: {
	/** Gets the period that the keyboard reaches, or `null`, so Space or Enter can pin it. */
	onActive: (index: number | null) => void;
	barPicked: boolean;
	content: TooltipContentProps;
	periods: ChartSeriesProps["periods"];
	/** Builds the tooltip rows of a period, one per series. */
	rowsOf: (period: number) => TooltipRow[];
}) {
	const index = Number(content.activeIndex);
	onActive(content.active && Number.isInteger(index) ? index : null);
	if (
		barPicked ||
		!content.active ||
		!Number.isInteger(index) ||
		!periods[index]
	) {
		return null;
	}
	return <PeriodTooltip period={periods[index]} rows={rowsOf(index)} />;
}
