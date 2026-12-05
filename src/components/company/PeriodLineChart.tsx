import * as React from "react";
import {
	CartesianGrid,
	Line,
	LineChart,
	ReferenceLine,
	Tooltip,
	type TooltipContentProps,
	useChartWidth,
	usePlotArea,
	useYAxisScale,
	XAxis,
	YAxis,
} from "recharts";

import { ChartContainer } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import type { ChartSeries, ChartSeriesProps } from "./ChartCard";
import { PeriodTooltip } from "./PeriodTooltip";
import {
	axisLabels,
	endLabelsFit,
	hasDerived,
	oldestFirst,
	restingMarkers,
	seriesColor,
	tooltipRows,
	valueTicks,
} from "./periodChart";

/** The width of a line, in px (DESIGN.md §3 "Marks"). */
const LINE_WIDTH = 2;
/** The width of the zero line, in px. */
const ZERO_LINE = 1;
/** The room between the pointer hairline and the tooltip, in px. */
const TOOLTIP_CLEARANCE = 12;
/** The right margin of the plot without end labels, in px. */
const PLOT_RIGHT = 8;
/** The least room between the ends of two labelled lines, in px: one line of `text-xs`. */
const LABEL_HEIGHT = 16;
/** The room between the plot and the end labels, in px. */
const LABEL_GAP = 8;
/** The width of one character of an end label, in px, a little above the average of `text-xs`. */
const LABEL_CHAR = 7;

/** Axis text is mono at `text-xs`. ChartContainer sets the `muted-foreground` fill. */
const AXIS_TEXT = { fontFamily: "var(--font-monospace)", fontSize: 12 };

const COMPACT = new Intl.NumberFormat("en-US", {
	notation: "compact",
	maximumFractionDigits: 1,
});

/** One period of the plot: its label and one value per series. */
interface LineRow {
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
}

/**
 * A line chart of a ratio or a count per period (DESIGN.md §3 "Charts"), on
 * shadcn Chart and Recharts. Each series draws 2 px straight segments with
 * round joins. A missing value breaks its line, and a value with no value
 * next to it keeps a marker, so it still shows. The latest value of a line
 * takes a solid marker, and each derived value a hollow one. Up to five lines
 * that hold a value in the latest period carry their name and that value at
 * their end, when the labels do not collide and take at most a third of the
 * chart width. The legend names every line of a chart of two or more. The
 * pointer snaps a `border` hairline to the nearest period, marks
 * that period on every line, and shows every series of the period in a
 * {@link PeriodTooltip}. The plot is one tab stop, and the arrow keys move
 * the same tooltip between periods. A chart with no value draws no plot and
 * says so. `ChartCard` holds it, and its "Data" table lists the same values.
 */
export function PeriodLineChart({
	periods: givenPeriods,
	series: givenSeries,
	label,
	holdsZero = true,
	formatTick = (value) => COMPACT.format(value).replace("-", "−"),
	className,
	...props
}: PeriodLineChartProps) {
	const { periods, series } = React.useMemo(
		() => oldestFirst({ periods: givenPeriods, series: givenSeries }),
		[givenPeriods, givenSeries],
	);
	const rows = React.useMemo(
		(): LineRow[] =>
			periods.map((period, index) => ({
				label: period.label,
				values: series.map(({ points }) => points[index].value),
			})),
		[periods, series],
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
	const endLabels = series.map(endLabelOf);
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

	if (values.length === 0) {
		return (
			<p
				data-slot="period-line-chart"
				className={cn("text-sm text-muted-foreground", className)}
				{...props}
			>
				The company file holds no values for this chart.
			</p>
		);
	}

	return (
		<div
			data-slot="period-line-chart"
			className={cn("grid gap-3", className)}
			{...props}
		>
			<Legend series={series} showsDerived={hasDerived(series)} />
			{/* biome-ignore lint/a11y/noStaticElementInteractions: the plot inside is the focusable element. The keyboard path is the Recharts accessibility layer. */}
			<div
				// A click with the mouse keeps the focus off the plot, so it draws no focus ring.
				onMouseDown={(event) => event.preventDefault()}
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
						title={label}
						margin={{
							top: 8,
							right: labelsShow ? labelWidth : PLOT_RIGHT,
							bottom: 0,
							left: 0,
						}}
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
							domain={[low, high]}
							interval={0}
							tickFormatter={formatTick}
							tick={AXIS_TEXT}
							width={48}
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
									series={series}
								/>
							)}
						/>
						{series.map(({ key, name, points }, seriesIndex) => {
							const resting = new Set(restingMarkers(points));
							const color = seriesColor(seriesIndex);
							const markerWhere =
								(shows: (index: number) => boolean) =>
								({ cx, cy, index }: MarkerPlace) =>
									shows(index) && (points[index]?.value ?? null) !== null ? (
										<Marker
											key={index}
											place={{ cx, cy, index }}
											color={color}
											hollow={points[index].derived === true}
											series={seriesIndex}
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
								/>
							);
						})}
						<EndLabels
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
	series,
}: {
	place: MarkerPlace;
	color: string;
	hollow: boolean;
	series: number;
}) {
	if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null;
	return (
		<circle
			data-marker={hollow ? "hollow" : "solid"}
			data-period={index}
			data-series={series}
			cx={cx}
			cy={cy}
			r={hollow ? 3 : 5}
			fill={hollow ? "var(--background)" : color}
			stroke={hollow ? color : "var(--background)"}
			strokeWidth={2}
		/>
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
	labels,
	labelWidth,
	shows,
	onFit,
}: {
	labels: readonly (EndLabel | null)[];
	labelWidth: number;
	shows: boolean;
	onFit: (fits: boolean) => void;
}) {
	const scale = useYAxisScale();
	const area = usePlotArea();
	const chartWidth = useChartWidth();
	const ends = labels.map((end) =>
		end === null || !scale ? null : Number(scale(end.value)),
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
						<tspan fill="var(--foreground)" fontFamily="var(--font-monospace)">
							{end.text}
						</tspan>
					</text>
				),
			)}
		</g>
	);
}

/**
 * The legend above the plot. It names each series with a short line when the
 * chart has two or more, and adds "Derived quarter" with a hollow marker when
 * a derived value shows. A chart of one series without a derived value has no
 * legend.
 */
function Legend({
	series,
	showsDerived,
}: {
	series: ChartSeriesProps["series"];
	showsDerived: boolean;
}) {
	const named = series.length > 1 ? series : [];
	if (named.length === 0 && !showsDerived) return null;
	return (
		<ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
			{named.map(({ key, name }, index) => (
				<li key={key} className="flex items-center gap-1.5">
					<span
						aria-hidden="true"
						className="h-0.5 w-3"
						style={{ backgroundColor: seriesColor(index) }}
					/>
					{name}
				</li>
			))}
			{showsDerived && (
				<li className="flex items-center gap-1.5">
					<svg aria-hidden="true" className="size-2" focusable="false">
						<circle
							cx="50%"
							cy="50%"
							r={3}
							fill="var(--background)"
							stroke={seriesColor(0)}
							strokeWidth={2}
						/>
					</svg>
					Derived quarter
				</li>
			)}
		</ul>
	);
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
