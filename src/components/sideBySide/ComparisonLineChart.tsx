import * as React from "react";
import {
	CartesianGrid,
	Line,
	LineChart,
	ReferenceDot,
	ReferenceLine,
	usePlotArea,
	useYAxisScale,
	XAxis,
	YAxis,
} from "recharts";

import { ChartContainer } from "@/components/ui/chart";
import type { SideBySidePeriod, SideBySideScale } from "@/lib/sideBySide/url";
import { cn } from "@/lib/utils";
import {
	type ComparisonLine,
	dayOf,
	drawnPoints,
	leftOutOnLog,
	lonePoints,
	periodStops,
	pickPeriods,
	slotColor,
	spreadLabels,
	stepStop,
	valueAxisTicks,
	yearTicks,
} from "./comparisonChart";

/** The width of a line, in px (DESIGN.md §3 "Marks"). */
const LINE_WIDTH = 2;
/** The least distance between the centers of two direct labels, in px (DESIGN.md §9). */
const LABEL_GAP = 16;
/** The room between the plot and the direct labels, in px. */
const LABEL_INSET = 8;
/** About the width of one character of a direct label at `text-xs`, in px. */
const LABEL_CHAR_WIDTH = 8;
/** The room between the tooltip and the markers it names, in px. */
const TOOLTIP_CLEARANCE = 12;

/** Axis text is mono at `text-xs`. ChartContainer sets the `muted-foreground` fill. */
const AXIS_TEXT = { fontFamily: "var(--font-monospace)", fontSize: 12 };

const COMPACT = new Intl.NumberFormat("en-US", {
	notation: "compact",
	maximumFractionDigits: 1,
});

/** The plot area inside the chart, in px from the left edge of the chart. */
interface PlotSpan {
	readonly left: number;
	readonly width: number;
}

/** Props for {@link ComparisonLineChart}. */
export interface ComparisonLineChartProps
	extends Omit<React.ComponentProps<"div">, "children"> {
	/** Names the chart for a screen reader, such as `Revenue, 2016 to 2026`. */
	label: string;
	/** The companies, in slot order. */
	lines: readonly ComparisonLine[];
	/** The length of the periods. It sets how far from the pointer the tooltip finds a period. */
	period: SideBySidePeriod;
	/** `log` draws values above 0 only, on ticks of 1, 2, and 5 times a power of ten. */
	scale?: SideBySideScale;
	/** `true` writes the ticker as the direct label, for a phone. */
	shortLabels?: boolean;
	/** Writes a value tick, such as `100B`. Leave it out for the compact number, such as `−50B`. */
	formatTick?: (value: number) => string;
}

/**
 * The main chart of Side by Side (DESIGN.md §9): one line per company on a
 * date axis. Each point sits on the day its period ends, and the ticks sit on
 * 1 January. A company draws in the color of its slot. A missing value breaks
 * the line. On the log scale a value of 0 or less breaks it too, and a muted
 * line under the plot names each point left out. A legend sits above the plot
 * for two or more companies, and a direct label names each line at its end.
 * The tooltip shows, per company, the period whose end lies nearest the
 * pointer, within half a period. The plot is one tab stop: the arrow keys move
 * through the period ends, and `Escape` hides the tooltip. When the files
 * hold no value, it shows one line instead of a plot. `ChartCard` holds the chart, with
 * the table of `comparisonTable`.
 */
export function ComparisonLineChart({
	label,
	lines,
	period,
	scale = "linear",
	shortLabels = false,
	formatTick = (value) => COMPACT.format(value).replace("-", "−"),
	className,
	...props
}: ComparisonLineChartProps) {
	const drawn = React.useMemo(() => drawnPoints(lines, scale), [lines, scale]);
	const stops = React.useMemo(() => periodStops(drawn), [drawn]);
	const domain: [number, number] = [stops[0] ?? 0, stops.at(-1) ?? 1];
	const valueAxis = React.useMemo(
		() => valueAxisTicks(drawn, scale),
		[drawn, scale],
	);
	const leftOut = scale === "log" ? leftOutOnLog(lines) : [];
	const labelText = (line: ComparisonLine) =>
		shortLabels ? line.ticker : line.name;
	const labelWidth =
		Math.max(0, ...lines.map((line) => labelText(line).length)) *
			LABEL_CHAR_WIDTH +
		LABEL_INSET;

	const plot = React.useRef<HTMLDivElement>(null);
	const span = React.useRef<PlotSpan | null>(null);
	const [at, setAt] = React.useState<number | null>(null);
	// A screen reader hears the tooltip when the keyboard moves it, and not on every pointer move.
	const [fromKeyboard, setFromKeyboard] = React.useState(false);
	const xOf = (time: number) =>
		span.current === null
			? 0
			: span.current.left +
				((time - domain[0]) / (domain[1] - domain[0] || 1)) *
					span.current.width;
	const picked =
		at === null
			? []
			: pickPeriods(lines, at, period).map(({ line, index }) => ({
					line: lines[line],
					point: lines[line].points[index],
					drawn: drawn[line][index],
				}));

	const pointAt = (event: React.PointerEvent) => {
		setFromKeyboard(false);
		const surface = plot.current?.querySelector(".recharts-surface");
		if (!surface || !span.current) return;
		const x = event.clientX - surface.getBoundingClientRect().left;
		const share = (x - span.current.left) / span.current.width;
		setAt(
			domain[0] + Math.min(1, Math.max(0, share)) * (domain[1] - domain[0]),
		);
	};
	React.useEffect(() => {
		if (at === null) return;
		const clearOnTapOutside = (event: PointerEvent) => {
			if (!plot.current?.contains(event.target as Node)) setAt(null);
		};
		document.addEventListener("pointerdown", clearOnTapOutside);
		return () => document.removeEventListener("pointerdown", clearOnTapOutside);
	}, [at]);

	const ends = lines.map((line, index) => {
		const last = drawn[index].filter(({ value }) => value !== null).at(-1);
		return last ? { line, last } : null;
	});
	// A marker sits at the latest value of each line, at each value with no
	// value next to it, and at each period the tooltip names.
	const markers = [
		...new Map(
			[
				...ends.flatMap((end) =>
					end ? [{ line: end.line, point: end.last }] : [],
				),
				...lines.flatMap((line, index) =>
					lonePoints(drawn[index]).map((position) => ({
						line,
						point: drawn[index][position],
					})),
				),
				...picked.flatMap(({ line, drawn: point }) =>
					point.value === null ? [] : [{ line, point }],
				),
			].map((marker) => [`${marker.line.ticker}-${marker.point.time}`, marker]),
		).values(),
	];
	const markerXs = picked.map(({ point }) => xOf(dayOf(point.periodEnd)));
	const plotWidth = plot.current?.clientWidth ?? 0;
	const flips = at !== null && xOf(at) > plotWidth * 0.6;

	if (
		lines.every(({ points }) => points.every(({ value }) => value === null))
	) {
		return (
			<p
				data-slot="comparison-line-chart"
				className={cn("text-sm text-muted-foreground", className)}
				{...props}
			>
				The company files hold no values for this chart.
			</p>
		);
	}

	return (
		<div
			data-slot="comparison-line-chart"
			className={cn("grid gap-3", className)}
			{...props}
		>
			{lines.length > 1 && (
				<ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
					{lines.map((line) => (
						<li key={line.ticker} className="flex items-center gap-1.5">
							<span
								aria-hidden="true"
								className="h-0.5 w-3"
								style={{ backgroundColor: slotColor(line.slot) }}
							/>
							{line.name}
						</li>
					))}
				</ul>
			)}
			{/* biome-ignore lint/a11y/useSemanticElements: a fieldset holds form controls, and the plot holds none. */}
			<div
				ref={plot}
				role="group"
				aria-label={label}
				// The plot is one tab stop. The arrow keys move through the period ends.
				// biome-ignore lint/a11y/noNoninteractiveTabindex: the plot takes the keyboard path of DESIGN.md §3 "Tooltip".
				tabIndex={0}
				className="relative rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
				onPointerMove={pointAt}
				onPointerDown={pointAt}
				onPointerLeave={(event) => {
					if (event.pointerType !== "touch") setAt(null);
				}}
				// A click with the mouse keeps the focus off the plot, so it never starts the keyboard path.
				onMouseDown={(event) => event.preventDefault()}
				onFocus={(event) => {
					// A tap can focus the plot too. Only a keyboard focus starts at the first period end.
					if (event.currentTarget.matches(":focus-visible")) {
						setFromKeyboard(true);
						setAt(stops[0] ?? null);
					}
				}}
				onBlur={() => setAt(null)}
				onKeyDown={(event) => {
					if (event.key === "ArrowRight") setAt(stepStop(stops, at, 1));
					else if (event.key === "ArrowLeft") setAt(stepStop(stops, at, -1));
					else if (event.key === "Escape") setAt(null);
					else return;
					setFromKeyboard(true);
					event.preventDefault();
				}}
			>
				<ChartContainer config={{}} className="aspect-auto h-60 w-full md:h-72">
					<LineChart
						accessibilityLayer={false}
						margin={{ top: 8, right: labelWidth, bottom: 0, left: 0 }}
					>
						<CartesianGrid vertical={false} stroke="var(--border)" />
						<PlotProbe
							onMeasure={(measured) => {
								span.current = measured;
							}}
						/>
						<XAxis
							type="number"
							dataKey="time"
							domain={domain}
							ticks={yearTicks(domain[0], domain[1])}
							tickFormatter={(time: number) =>
								String(new Date(time).getUTCFullYear())
							}
							axisLine={false}
							tickLine={false}
							tickMargin={8}
							tick={AXIS_TEXT}
						/>
						<YAxis
							scale={scale}
							domain={[valueAxis[0], valueAxis[valueAxis.length - 1]]}
							ticks={valueAxis}
							interval={0}
							allowDataOverflow
							axisLine={false}
							tickLine={false}
							tickFormatter={formatTick}
							tick={AXIS_TEXT}
							width={48}
						/>
						{scale === "linear" && (
							<ReferenceLine y={0} stroke="var(--foreground)" strokeWidth={1} />
						)}
						{at !== null && (
							<ReferenceLine x={at} stroke="var(--border)" strokeWidth={1} />
						)}
						{lines.map((line, index) => (
							<Line
								key={line.ticker}
								data={drawn[index]}
								dataKey="value"
								name={line.name}
								type="linear"
								stroke={slotColor(line.slot)}
								strokeWidth={LINE_WIDTH}
								strokeLinejoin="round"
								strokeLinecap="round"
								connectNulls={false}
								dot={false}
								activeDot={false}
								isAnimationActive={false}
							/>
						))}
						{markers.map(({ line, point }) => (
							<ReferenceDot
								key={`${line.ticker}-${point.time}`}
								x={point.time}
								y={point.value as number}
								r={5}
								fill={slotColor(line.slot)}
								stroke="var(--background)"
								strokeWidth={2}
							/>
						))}
						<EndLabels
							labels={ends.flatMap((end) =>
								end
									? [
											{
												key: end.line.ticker,
												text: labelText(end.line),
												value: end.last.value as number,
											},
										]
									: [],
							)}
						/>
					</LineChart>
				</ChartContainer>
				{/* The region stays live, so a screen reader announces the first keyboard stop too. */}
				<p aria-live="polite" className="sr-only">
					{/* The date of the stop leads, so two stops that name the same periods still read differently. */}
					{fromKeyboard && at !== null
						? [
								new Date(at).toISOString().slice(0, 10),
								...picked.map(
									({ line, point }) =>
										`${line.name}, ended ${point.periodEnd}, ${point.value === null ? "no value" : line.format(point.value)}`,
								),
							].join(". ")
						: ""}
				</p>
				{at !== null && picked.length > 0 && (
					<ComparisonTooltip
						rows={picked.map(({ line, point }) => ({ line, point }))}
						style={{
							left: flips
								? Math.min(xOf(at), ...markerXs) - TOOLTIP_CLEARANCE
								: Math.max(xOf(at), ...markerXs) + TOOLTIP_CLEARANCE,
							transform: flips ? "translateX(-100%)" : undefined,
						}}
					/>
				)}
			</div>
			{leftOut.length > 0 && (
				<p className="text-xs text-muted-foreground">
					The log scale leaves out values of 0 or less:{" "}
					{leftOut
						.map(({ name, periodEnd }) => `${name}, ended ${periodEnd}`)
						.join("; ")}
					.
				</p>
			)}
		</div>
	);
}

/**
 * Measures the plot area, so the pointer maps to a date. It renders nothing.
 * Recharts gives the plot area only to the children of a chart.
 */
function PlotProbe({ onMeasure }: { onMeasure: (span: PlotSpan) => void }) {
	const area = usePlotArea();
	React.useEffect(() => {
		if (area) onMeasure({ left: area.x, width: area.width });
	});
	return null;
}

/**
 * The direct labels: the name of each line beside the plot, at the height of
 * its latest drawn value, at least 16 px apart. They render inside the chart,
 * which gives them the scales.
 */
function EndLabels({
	labels,
}: {
	labels: readonly { key: string; text: string; value: number }[];
}) {
	const area = usePlotArea();
	const yOf = useYAxisScale();
	if (!area || !yOf) return null;
	const centers = spreadLabels(
		labels.map(({ value }) => Number(yOf(value))),
		LABEL_GAP,
		area.y,
		area.y + area.height,
	);
	return (
		<g data-slot="end-labels">
			{labels.map(({ key, text }, index) => (
				<text
					key={key}
					x={area.x + area.width + LABEL_INSET}
					y={centers[index]}
					dominantBaseline="central"
					fontSize={12}
					fill="var(--muted-foreground)"
				>
					{text}
				</text>
			))}
		</g>
	);
}

/**
 * The tooltip: one row per company with a period near the pointer. A row
 * shows a short line in the slot color, the name, the value in mono, and the
 * end date of the period. A missing value reads "no value".
 */
function ComparisonTooltip({
	rows,
	style,
}: {
	rows: readonly {
		line: ComparisonLine;
		point: ComparisonLine["points"][number];
	}[];
	style: React.CSSProperties;
}) {
	return (
		<div
			data-slot="comparison-tooltip"
			className="pointer-events-none absolute top-0 z-10 grid w-max min-w-48 gap-1.5 rounded-lg bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg ring-1 ring-foreground/10"
			style={style}
		>
			<dl className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1">
				{rows.map(({ line, point }) => (
					<div key={line.ticker} className="contents">
						<dt className="flex items-center gap-2 text-muted-foreground">
							<span
								aria-hidden="true"
								className="h-0.5 w-3 shrink-0"
								style={{ backgroundColor: slotColor(line.slot) }}
							/>
							<span>
								{line.name}
								<span className="block">ended {point.periodEnd}</span>
							</span>
						</dt>
						<dd className="text-right">
							{point.value === null ? (
								<span className="text-muted-foreground">no value</span>
							) : (
								<span className="font-monospace text-foreground">
									{line.format(point.value)}
								</span>
							)}
						</dd>
					</div>
				))}
			</dl>
		</div>
	);
}
