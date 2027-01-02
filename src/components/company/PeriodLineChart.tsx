import * as React from "react";

import {
	ChartContainer,
	FADE_TRANSITION,
	FADED_CLASS,
	FADED_OPACITY,
	HALO_CLASS,
	HALO_OPACITY,
	HALO_WIDTH,
	LIFTED_LINE_CLASS,
	LINE_LIFT_TRANSITION,
	LINE_WIDTH,
	previewsOnHover,
	SeriesLegend,
	useLinePress,
	useSeriesFocus,
} from "@/components/ui/chart";
import {
	CartesianGrid,
	Line,
	LineChart,
	ReferenceLine,
	Tooltip,
	type TooltipContentProps,
	useChartWidth,
	usePlotArea,
	useXAxisScale,
	useYAxisScale,
	XAxis,
	YAxis,
} from "@/components/ui/chart/recharts";
import { type MarkName, markName } from "@/lib/feedback/marks";
import { cn } from "@/lib/utils";
import type { ChartSeries, ChartSeriesProps } from "./ChartCard";
import { PeriodTooltip } from "./PeriodTooltip";
import {
	axisEnds,
	axisEndText,
	endLabelsFit,
	hasDerived,
	nearestLine,
	NO_VALUES,
	offScale,
	drawnSeries,
	restingMarkers,
	PERIOD_GAP,
	PERIOD_INTERVAL,
	seriesColor,
	type TooltipRow,
	tooltipRows,
	type ValueBounds,
	valueAxisWidth,
	valueTicks,
	withinBounds,
} from "./periodChart";
import { useTooltipEscape } from "./useTooltipEscape";

/** The width of the zero line, in px. */
const ZERO_LINE = 1;
/** The room between the pointer hairline and the tooltip, in px. */
const TOOLTIP_CLEARANCE = 12;
/** The right margin of the plot without end labels, in px. */
const PLOT_RIGHT = 8;
/** The least room between the ends of two labelled lines, in px: one line of the 12 px text. */
const LABEL_HEIGHT = 16;
/** The room between the plot and the end labels, in px. */
const LABEL_GAP = 8;
/** The width of one character of an end label, in px, a little above the average of the 12 px text. */
const LABEL_CHAR = 7;

/** The farthest a line lies from the pointer for a hover to preview it, in px (DESIGN.md §3 "Focus"). */
const HOVER_REACH = 12;

/** Axis text is mono at 12 px. ChartContainer sets the `muted-foreground` fill. */
const AXIS_TEXT = { fontFamily: "var(--font-monospace)", fontSize: 12 };

const COMPACT = new Intl.NumberFormat("en-US", {
	notation: "compact",
	maximumFractionDigits: 1,
});

/** One period of the plot: its end date, its label, and one value per series. */
interface LineRow {
	/** The category of the period axis. */
	readonly end: string;
	readonly label: string;
	readonly values: readonly (number | null)[];
}

/** The end label of one line: its name and its value in the latest period. */
interface EndLabel {
	readonly name: string;
	readonly value: number;
	/** The value in the latest period as the series writes it, such as `27.6%`. */
	readonly text: string;
}

/** Where Recharts places a point of a line: its center in px and its period. */
interface MarkerPlace {
	readonly cx?: number;
	readonly cy?: number;
	readonly index: number;
}

/** Props for {@link PeriodLineChart}. */
export interface PeriodLineChartProps
	extends ChartSeriesProps,
		Omit<React.ComponentProps<"div">, "children"> {
	/** Names the chart for a screen reader, such as `Margins, FY2014 to FY2026`. */
	label: string;
	/** `false` lets the value axis span the values alone. Use it for a series far from zero, such as shares outstanding. */
	holdsZero?: boolean;
	/** Writes a value tick in a short form, such as `25%` or `24B`. Leave it out for the compact number. */
	formatTick?: (value: number) => string;
	/**
	 * The values that the axis draws to scale, such as `−1` to `1` for a
	 * margin. A value past a bound draws on the bound with an off-scale
	 * marker. Leave it out to draw every value to scale.
	 */
	bounds?: ValueBounds;
	/** The color of each line. Leave it out for `chart-1`, `chart-2`, and so on, in order. */
	colors?: readonly string[];
	/** `true` tints the room between the first two lines in the color of the line on top. */
	tintsGap?: boolean;
	/** `true` puts the latest value of each line in the legend in large mono, in place of the end labels. */
	readout?: boolean;
}

/**
 * A line chart of a ratio or a count per period (DESIGN.md §3 "Charts"), on
 * shadcn Chart and Recharts. Each series draws 2 px straight segments with
 * round joins. A missing value breaks its line, and a value with no value
 * next to it keeps a marker, so it still shows. The latest value of a line
 * takes a solid marker, and each derived value a hollow one. Up to five lines
 * that hold a value in the latest period carry their name and that value at
 * their end, when the labels do not collide and take at most a third of the
 * chart width. The legend names every drawn line of a chart of two or more. A
 * series with no value in the periods draws no line, and the legend and the
 * tooltip leave it out. The other lines keep their colors. The pointer snaps
 * a `border` hairline to the nearest period, marks that period on every line,
 * and shows every series of the period in a {@link PeriodTooltip}. The plot
 * is one tab stop, and the arrow keys move the same tooltip between periods.
 * A chart with no value draws no plot and says so. A chart of two or more
 * lines draws a `SeriesLegend` whose entries focus a line. The other lines,
 * their markers, and their swatches fade, and a focused line draws above
 * them. The mouse within 12 px of a line previews it, and a click there
 * toggles its focus (DESIGN.md §3 "Focus"). With `bounds`, the axis spans the
 * values within them. A value past a bound draws on the bound with a triangle
 * that points past it, and the legend names the bound. The tooltip, the end
 * label, and the "Data" table keep the value. `ChartCard` holds it and its
 * focus, and its "Data" table lists the same values. With `colors`, each line
 * takes its own color. With `tintsGap`, a faint tint fills the room between
 * the first two lines, in the color of the line on top. With `readout`, the
 * legend shows the latest value of each line, and the lines carry no end
 * label.
 */
export function PeriodLineChart({
	periods: givenPeriods,
	series: givenSeries,
	label,
	holdsZero = true,
	formatTick = (value) => COMPACT.format(value).replace("-", "−"),
	bounds,
	colors,
	tintsGap = false,
	readout = false,
	className,
	...props
}: PeriodLineChartProps) {
	const limits = bounds ?? null;
	const { periods, series, places } = React.useMemo(
		() => drawnSeries({ periods: givenPeriods, series: givenSeries }),
		[givenPeriods, givenSeries],
	);
	const colorOf = (index: number) =>
		colors?.[places[index]] ?? seriesColor(places[index]);
	const rows = React.useMemo(
		(): LineRow[] =>
			periods.map((period, index) => ({
				end: period.end,
				label: period.label,
				values: series.map(({ points }) => {
					const value = points[index].value;
					return value === null ? null : withinBounds(value, limits);
				}),
			})),
		[periods, series, limits],
	);
	const passes = (side: "below" | "above") =>
		series.some(({ points }) =>
			points.some(({ value }) => offScale(value, limits) === side),
		);
	const values = rows.flatMap((row) => row.values.filter((v) => v !== null));
	const ticks = valueTicks(
		Math.min(...values),
		Math.max(...values),
		4,
		holdsZero,
	);
	const low = ticks[0];
	const high = ticks[ticks.length - 1];
	const endLabels = series.map((one) => (readout ? null : endLabelOf(one)));
	const labelWidth =
		LABEL_GAP +
		LABEL_CHAR *
			Math.max(
				...endLabels.map((end) =>
					end ? end.name.length + 1 + end.text.length : 0,
				),
			);
	// The labels need the plot height, which only the chart knows, so `EndLabels` reports whether they fit.
	const [labelsShow, setLabelsShow] = React.useState(false);
	const focus = useSeriesFocus(series.map(({ key }) => key));
	const linePress = useLinePress(focus);
	const linePlaces = React.useRef<LinePlaces | null>(null);
	const plot = React.useRef<HTMLDivElement>(null);
	useTooltipEscape(plot);
	// A focused series draws above the faded ones, so the faded lines come first.
	const drawOrder = series
		.map((_, index) => index)
		.sort(
			(a, b) =>
				Number(focus.isFaded(series[b].key)) -
				Number(focus.isFaded(series[a].key)),
		);
	const rowsOf = (period: number) =>
		tooltipRows(series, period).map((row, index) => ({
			...row,
			color: colorOf(index),
			faded: focus.isFaded(row.key),
		}));
	const nearestKey = (event: React.MouseEvent<HTMLDivElement>) => {
		const surface = event.currentTarget.querySelector(".recharts-surface");
		if (!surface || !linePlaces.current) return null;
		const origin = surface.getBoundingClientRect();
		const { xs, yOf } = linePlaces.current;
		const nearest = nearestLine({
			x: event.clientX - origin.left,
			y: event.clientY - origin.top,
			xs,
			ys: series.map((_, index) =>
				rows.map(({ values }) => {
					const value = values[index];
					return value === null ? null : yOf(value);
				}),
			),
			within: HOVER_REACH,
		});
		return nearest === null ? null : series[nearest].key;
	};

	if (values.length === 0) {
		return (
			<p
				data-slot="period-line-chart"
				className={cn("text-sm text-muted-foreground", className)}
				{...props}
			>
				{NO_VALUES}
			</p>
		);
	}

	return (
		<div
			data-slot="period-line-chart"
			className={cn("grid gap-3", className)}
			{...props}
		>
			<SeriesLegend
				mark="line"
				focus={series.length > 1 ? focus : undefined}
				entries={
					givenSeries.length > 1
						? series.map(({ key, name }, index) => ({
								key,
								name,
								color: colorOf(index),
								...(readout && { figure: latestText(series[index]) }),
							}))
						: []
				}
			>
				{bounds && passes("below") && (
					<OffScaleEntry
						side="below"
						text={`Below ${formatTick(bounds.low)}`}
					/>
				)}
				{bounds && passes("above") && (
					<OffScaleEntry
						side="above"
						text={`Above ${formatTick(bounds.high)}`}
					/>
				)}
				{hasDerived(series) && (
					<li className="flex items-center gap-1.5">
						<svg aria-hidden="true" className="size-2" focusable="false">
							<circle
								cx="50%"
								cy="50%"
								r={3}
								fill="var(--background)"
								stroke={colorOf(0)}
								strokeWidth={2}
							/>
						</svg>
						Derived quarter
					</li>
				)}
			</SeriesLegend>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: the plot inside is the focusable element. The keyboard path is the Recharts accessibility layer. */}
			{/* biome-ignore lint/a11y/useKeyWithClickEvents: a click on a line does what a click on its legend entry does, and the legend entries take the keyboard. */}
			<div
				ref={plot}
				// A click with the mouse keeps the focus off the plot, so it draws no focus ring.
				onMouseDown={(event) => event.preventDefault()}
				onPointerDown={(event) => {
					if (
						series.length > 1 &&
						event.pointerType === "mouse" &&
						event.button === 0
					) {
						linePress.press(nearestKey(event));
					}
				}}
				onPointerUp={() => linePress.press(null)}
				onPointerCancel={() => linePress.press(null)}
				onPointerMove={(event) => {
					if (
						series.length > 1 &&
						event.pointerType === "mouse" &&
						previewsOnHover()
					) {
						focus.setPreview(nearestKey(event));
					}
				}}
				onClick={(event) => {
					const key = series.length > 1 ? nearestKey(event) : null;
					if (key !== null) focus.toggle(key);
				}}
				onPointerLeave={() => {
					focus.setPreview(null);
					linePress.press(null);
				}}
				className={cn(
					series.length > 1 && focus.preview !== null && "cursor-pointer",
				)}
			>
				<ChartContainer
					config={{}}
					className={cn(
						"aspect-auto h-64 w-full rounded-sm",
						"has-[.recharts-surface:focus-visible]:ring-2 has-[.recharts-surface:focus-visible]:ring-ring",
					)}
				>
					<LineChart
						data={rows}
						aria-label={label}
						margin={{
							top: 8,
							right: labelsShow ? labelWidth : PLOT_RIGHT,
							bottom: 0,
							left: 0,
						}}
					>
						<CartesianGrid vertical={false} stroke="var(--border)" />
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
							domain={[low, high]}
							interval={0}
							tickFormatter={formatTick}
							tick={AXIS_TEXT}
							width={valueAxisWidth(ticks.map(formatTick))}
						/>
						{low <= 0 && high >= 0 && (
							<ReferenceLine
								y={0}
								stroke="var(--foreground)"
								strokeWidth={ZERO_LINE}
							/>
						)}
						<Tooltip
							isAnimationActive={false}
							offset={TOOLTIP_CLEARANCE}
							cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
							content={(content: TooltipContentProps) => (
								<WholePeriodTooltip
									content={content}
									periods={periods}
									rowsOf={rowsOf}
								/>
							)}
						/>
						{tintsGap && series.length > 1 && (
							<GapTint
								ends={rows.map(({ end }) => end)}
								pieces={gapPieces(
									rows.map(({ values }) => values[0] ?? null),
									rows.map(({ values }) => values[1] ?? null),
								)}
								colors={[colorOf(0), colorOf(1)]}
								faded={[
									focus.isFaded(series[0].key),
									focus.isFaded(series[1].key),
								]}
							/>
						)}
						{series.length > 1 &&
							series.map(({ key }, seriesIndex) => (
								<Line
									key={`${key}-halo`}
									type="linear"
									dataKey={(row: LineRow) => row.values[seriesIndex]}
									stroke={colorOf(seriesIndex)}
									strokeWidth={HALO_WIDTH}
									strokeOpacity={HALO_OPACITY}
									strokeLinejoin="round"
									strokeLinecap="round"
									connectNulls={false}
									isAnimationActive={false}
									dot={false}
									activeDot={false}
									legendType="none"
									tooltipType="none"
									className={cn(
										HALO_CLASS,
										FADE_TRANSITION,
										!linePress.isLifted(key) && "opacity-0",
									)}
								/>
							))}
						{drawOrder.map((seriesIndex) => {
							const { key, name, points, format } = series[seriesIndex];
							const resting = new Set(restingMarkers(points));
							const color = colorOf(seriesIndex);
							const sideOf = (index: number) =>
								offScale(points[index]?.value ?? null, limits);
							const markerWhere =
								(shows: (index: number) => boolean) =>
								({ cx, cy, index }: MarkerPlace) =>
									(shows(index) || sideOf(index) !== null) &&
									(points[index]?.value ?? null) !== null ? (
										<Marker
											key={index}
											place={{ cx, cy, index }}
											color={color}
											hollow={points[index].derived === true}
											offScale={sideOf(index)}
											series={seriesIndex}
											faded={focus.isFaded(key)}
											name={markName(
												// The guard above draws a marker for a value only.
												format(points[index].value as number),
												`${name}, ${rows[index]?.label ?? ""}`,
											)}
										/>
									) : null;
							return (
								<Line
									key={key}
									name={name}
									type="linear"
									dataKey={(row: LineRow) => row.values[seriesIndex]}
									stroke={color}
									strokeWidth={LINE_WIDTH}
									strokeLinejoin="round"
									strokeLinecap="round"
									connectNulls={false}
									isAnimationActive={false}
									dot={markerWhere((index) => resting.has(index))}
									activeDot={markerWhere(() => true)}
									className={cn(
										FADE_TRANSITION,
										LINE_LIFT_TRANSITION,
										focus.isFaded(key) && FADED_CLASS,
										linePress.isLifted(key) && LIFTED_LINE_CLASS,
									)}
								/>
							);
						})}
						<LinePlaceProbe
							ends={rows.map(({ end }) => end)}
							onMeasure={(measured) => {
								linePlaces.current = measured;
							}}
						/>
						<EndLabels
							bounds={limits}
							faded={series.map(({ key }) => focus.isFaded(key))}
							labels={endLabels}
							labelWidth={labelWidth}
							shows={labelsShow}
							onFit={setLabelsShow}
						/>
					</LineChart>
				</ChartContainer>
			</div>
		</div>
	);
}

/** The opacity of the tint between two lines. */
const GAP_TINT = 0.1;

/** A piece of the tint between two lines, and the line on top of it. */
export interface GapPiece {
	/** `0` when the first line is on top, `1` when the second is. */
	readonly top: 0 | 1;
	/** The corners as `[period index, value]`. An index between two periods marks a crossing. */
	readonly points: readonly (readonly [number, number])[];
}

/**
 * Returns the tint between lines `a` and `b`, one piece per segment between
 * two periods. A segment where the lines cross splits at the crossing into
 * two triangles. A segment with a missing value takes no piece.
 */
export function gapPieces(
	a: readonly (number | null)[],
	b: readonly (number | null)[],
): GapPiece[] {
	const pieces: GapPiece[] = [];
	for (let i = 0; i + 1 < a.length; i++) {
		const [a0, a1, b0, b1] = [a[i], a[i + 1], b[i], b[i + 1]];
		if (a0 == null || a1 == null || b0 == null || b1 == null) continue;
		const before = a0 - b0;
		const after = a1 - b1;
		if (before * after < 0) {
			const at = before / (before - after);
			const cross = a0 + at * (a1 - a0);
			pieces.push({
				top: before > 0 ? 0 : 1,
				points: [
					[i, a0],
					[i + at, cross],
					[i, b0],
				],
			});
			pieces.push({
				top: after > 0 ? 0 : 1,
				points: [
					[i + at, cross],
					[i + 1, a1],
					[i + 1, b1],
				],
			});
		} else {
			pieces.push({
				top: before + after >= 0 ? 0 : 1,
				points: [
					[i, a0],
					[i + 1, a1],
					[i + 1, b1],
					[i, b0],
				],
			});
		}
	}
	return pieces;
}

/**
 * Draws the pieces of the tint through the scales of the chart, under the
 * lines. A piece fades with the line on top of it.
 */
function GapTint({
	ends,
	pieces,
	colors,
	faded,
}: {
	ends: readonly string[];
	pieces: readonly GapPiece[];
	colors: readonly [string, string];
	/** For each of the two lines, `true` when the legend focus fades it. */
	faded: readonly [boolean, boolean];
}) {
	const xScale = useXAxisScale();
	const yScale = useYAxisScale();
	if (!xScale || !yScale) return null;
	const xOf = (index: number) => {
		const low = Math.floor(index);
		const from = Number(xScale(ends[low]));
		if (index === low) return from;
		const to = Number(xScale(ends[low + 1]));
		return from + (index - low) * (to - from);
	};
	return (
		<g data-slot="gap-tint">
			{pieces.map(({ top, points }) => (
				<path
					key={points.map(([index, value]) => `${index},${value}`).join(" ")}
					d={`M${points
						.map(([index, value]) => `${xOf(index)},${Number(yScale(value))}`)
						.join("L")}Z`}
					fill={colors[top]}
					fillOpacity={GAP_TINT}
					opacity={faded[top] ? FADED_OPACITY : 1}
					className={FADE_TRANSITION}
				/>
			))}
		</g>
	);
}

/** Writes the latest value of a line, or `—` when the latest period has none. */
function latestText({ points, format }: ChartSeries): string {
	const value = points.at(-1)?.value ?? null;
	return value === null ? "—" : format(value);
}

/**
 * Returns the end label of a line: its name and its value in the latest
 * period. A line with no value there ends before the labels, so it takes
 * none, and the legend names it.
 */
function endLabelOf({ name, points, format }: ChartSeries): EndLabel | null {
	const value = points.at(-1)?.value ?? null;
	if (value === null) return null;
	return { name, value, text: format(value) };
}

/**
 * One marker on a line. A solid marker is an 8 px dot with a 2 px ring in
 * the page color. A hollow marker, for a derived value, is an 8 px ring,
 * 2 px wide, in the series color, filled with the page color.
 */
function Marker({
	place: { cx, cy, index },
	color,
	hollow,
	offScale: side,
	series,
	faded,
	name,
}: {
	place: MarkerPlace;
	color: string;
	hollow: boolean;
	/** The bound that the value passes, or `null` for a value drawn to scale. */
	offScale: "below" | "above" | null;
	series: number;
	/** `true` when the legend focus fades the series. */
	faded: boolean;
	/** The value and its place for a mark of feedback mode. */
	name: MarkName;
}) {
	if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null;
	if (side !== null) {
		return (
			<path
				{...name}
				data-marker={side}
				data-period={index}
				data-series={series}
				d={trianglePath(Number(cx), Number(cy), side)}
				fill={color}
				stroke="var(--background)"
				strokeWidth={1}
				opacity={faded ? FADED_OPACITY : 1}
				className={FADE_TRANSITION}
			/>
		);
	}
	return (
		<circle
			{...name}
			data-marker={hollow ? "hollow" : "solid"}
			data-period={index}
			data-series={series}
			cx={cx}
			cy={cy}
			r={hollow ? 3 : 5}
			fill={hollow ? "var(--background)" : color}
			stroke={hollow ? color : "var(--background)"}
			strokeWidth={2}
			opacity={faded ? FADED_OPACITY : 1}
			className={FADE_TRANSITION}
		/>
	);
}

/** The half width and the height of an off-scale marker, in px. */
const TRIANGLE = 5;

/**
 * Returns the path of a triangle whose base sits on the bound at `x`, `y`
 * and whose tip points past it: down below the lower bound, up above the
 * upper one.
 */
function trianglePath(x: number, y: number, side: "below" | "above"): string {
	const tip = side === "below" ? y + TRIANGLE : y - TRIANGLE;
	return `M${x - TRIANGLE},${y}L${x + TRIANGLE},${y}L${x},${tip}Z`;
}

/** The legend entry that names a bound and its off-scale marker, such as `Below −100%`. */
function OffScaleEntry({
	side,
	text,
}: {
	side: "below" | "above";
	text: string;
}) {
	return (
		<li className="flex items-center gap-1.5">
			<svg aria-hidden="true" className="size-2.5" focusable="false">
				<path
					d={trianglePath(5, side === "below" ? 2 : 8, side)}
					fill="var(--muted-foreground)"
				/>
			</svg>
			{text}
		</li>
	);
}

/**
 * The name and the latest value of each line, beside the plot at the height
 * of that value. The name is `muted-foreground` and the value is mono
 * `foreground`. It renders inside the chart, which gives it the scales, and
 * reports through `onFit` whether the labels fit (see {@link endLabelsFit}).
 * It draws them once the chart has made room for them, when `shows` is `true`.
 * Once the chart has made its choice, `data-fits` on the group says it.
 */
function EndLabels({
	bounds,
	faded,
	labels,
	labelWidth,
	shows,
	onFit,
}: {
	/** A label of a value past a bound sits at the bound. */
	bounds: ValueBounds | null;
	/** For each line, `true` when the legend focus fades it. Its value then takes `muted-foreground`. */
	faded: readonly boolean[];
	labels: readonly (EndLabel | null)[];
	labelWidth: number;
	shows: boolean;
	onFit: (fits: boolean) => void;
}) {
	const scale = useYAxisScale();
	const area = usePlotArea();
	const chartWidth = useChartWidth();
	const ends = labels.map((end) =>
		end === null || !scale
			? null
			: Number(scale(withinBounds(end.value, bounds))),
	);
	const fits =
		scale !== undefined &&
		chartWidth !== undefined &&
		endLabelsFit({ ends, labelHeight: LABEL_HEIGHT, labelWidth, chartWidth });
	React.useEffect(() => onFit(fits), [fits, onFit]);
	if (scale === undefined || chartWidth === undefined || !area) return null;
	// Until the chart renders again with the room that `fits` asks for, the choice is not made.
	if (fits !== shows) return <g data-slot="end-labels" />;
	return (
		<g data-slot="end-labels" data-fits={String(fits)} fontSize={12}>
			{labels.map((end, index) =>
				!fits || end === null ? null : (
					<text
						// biome-ignore lint/suspicious/noArrayIndexKey: the labels follow the order of the series, and two series can share a name.
						key={index}
						x={area.x + area.width + LABEL_GAP}
						y={ends[index] ?? 0}
						dominantBaseline="middle"
					>
						<tspan fill="var(--muted-foreground)">{end.name} </tspan>
						<tspan
							fill={
								faded[index] ? "var(--muted-foreground)" : "var(--foreground)"
							}
							fontFamily="var(--font-monospace)"
						>
							{end.text}
						</tspan>
					</text>
				),
			)}
		</g>
	);
}

/** Where the periods and the values sit on the plot, in px. */
interface LinePlaces {
	/** The x of each period, oldest first. */
	readonly xs: readonly number[];
	readonly yOf: (value: number) => number;
}

/**
 * Measures where the periods and the values sit, so a hover can find the
 * nearest line. It renders nothing. Recharts gives its scales only to the
 * children of a chart.
 */
function LinePlaceProbe({
	ends,
	onMeasure,
}: {
	ends: readonly string[];
	onMeasure: (places: LinePlaces) => void;
}) {
	const xScale = useXAxisScale();
	const yScale = useYAxisScale();
	React.useEffect(() => {
		if (!xScale || !yScale) return;
		onMeasure({
			xs: ends.map((end) => Number(xScale(end))),
			yOf: (value) => Number(yScale(value)),
		});
	});
	return null;
}

/**
 * Maps the period under the pointer, or the period that the keyboard
 * reaches, onto a {@link PeriodTooltip} with one row per series. It shows
 * nothing when the period is not in the chart, such as after the data
 * changes under a resting pointer.
 */
function WholePeriodTooltip({
	content,
	periods,
	rowsOf,
}: {
	content: TooltipContentProps;
	periods: ChartSeriesProps["periods"];
	/** Builds the tooltip rows of a period, one per series. */
	rowsOf: (period: number) => TooltipRow[];
}) {
	const index = Number(content.activeIndex);
	if (!content.active || !Number.isInteger(index) || !periods[index]) {
		return null;
	}
	return <PeriodTooltip period={periods[index]} rows={rowsOf(index)} />;
}
