import * as React from "react";

import { valueAxisWidth } from "@/components/company/periodChart";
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
	type SeriesFocus,
	useLinePress,
	useSeriesFocus,
} from "@/components/ui/chart";
import {
	CartesianGrid,
	Line,
	LineChart,
	ReferenceDot,
	ReferenceLine,
	usePlotArea,
	XAxis,
	YAxis,
} from "@/components/ui/chart/recharts";
import type { SideBySidePeriod, SideBySideScale } from "@/lib/sideBySide/url";
import { cn } from "@/lib/utils";
import {
	type ComparisonLine,
	drawnPoints,
	gapsInLines,
	HIT_LINE,
	HIT_LINE_SELECTOR,
	leftOutOnLog,
	lonePoints,
	nearestHitLine,
	periodStops,
	pickPeriods,
	shortestDistance,
	slotColor,
	stepStop,
	valueAxisTicks,
	yearTicks,
} from "./comparisonChart";

/**
 * The width of the hit area around a line, in px: 12 px on each side
 * (DESIGN.md §3 "Focus"). A hover on it previews the company, and a click or
 * a tap toggles its focus, as its chip does.
 */
const HIT_WIDTH = 24;

/** The step between the points of a line that a click measures, in px. */
const HIT_STEP = 2;

/** The classes of the hint that fills the slot under the plot while no date is picked. */
const HINT_CLASS =
	"col-start-1 row-start-1 self-center text-center text-sm text-muted-foreground";

/** The room between the tooltip and the edge of the plot, in px. */
const TOOLTIP_INSET = 8;

/** The height of the plot at each size. An image has the same height on every screen. */
const PLOT_HEIGHTS = {
	main: "h-60 md:h-72",
	small: "h-44",
	image: "h-72",
} as const;

/** Axis text is mono at 12 px. ChartContainer sets the `muted-foreground` fill. */
const AXIS_TEXT = { fontFamily: "var(--font-monospace)", fontSize: 12 };

/**
 * Returns the index of the line nearest a point among those whose hit area
 * lies under it, or `null`. The press re-renders the plot and replaces the
 * hit areas, so the click that ends it lands on the plot, and the plot asks
 * the page what lies under the pointer.
 */
function hitLineAt(clientX: number, clientY: number): number | null {
	const candidates = document
		.elementsFromPoint(clientX, clientY)
		.filter((element) => element instanceof SVGPathElement)
		.flatMap((path) => {
			const className =
				path.closest(HIT_LINE_SELECTOR)?.getAttribute("class") ?? null;
			return className === null
				? []
				: [{ className, distance: distanceToPath(path, clientX, clientY) }];
		});
	return nearestHitLine(candidates);
}

/** Returns the distance from a point of the page to the nearest point of `path`, in px. */
function distanceToPath(
	path: SVGPathElement,
	clientX: number,
	clientY: number,
): number {
	const toPage = path.getScreenCTM();
	if (toPage === null) return Number.POSITIVE_INFINITY;
	const length = path.getTotalLength();
	const points = Array.from(
		{ length: Math.floor(length / HIT_STEP) + 1 },
		(_, step) => path.getPointAtLength(step * HIT_STEP).matrixTransform(toPage),
	);
	return shortestDistance(points, clientX, clientY);
}

const COMPACT = new Intl.NumberFormat("en-US", {
	notation: "compact",
	maximumFractionDigits: 1,
});

/** Writes the month of the pointer in the tooltip title, such as "July 2024". */
const MONTH_YEAR = new Intl.DateTimeFormat("en-US", {
	month: "long",
	year: "numeric",
	timeZone: "UTC",
});
/** A date in September, the month with the longest name. */
const LONGEST_MONTH = Date.UTC(2000, 8, 1);

/** Names the period and the month of the pointer, such as "Nearest quarter ends to July 2024". */
function tooltipTitle(period: SideBySidePeriod, time: number) {
	return `Nearest ${period === "annual" ? "fiscal year" : "quarter"} ends to ${MONTH_YEAR.format(time)}`;
}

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
	/** Writes a value tick, such as `100B`. Leave it out for the compact number, such as `−50B`. */
	formatTick?: (value: number) => string;
	/**
	 * `small` draws a shorter plot with no readout strip, for the small charts
	 * under the main chart. `image` draws the chart of a saved image, with a
	 * plain legend and without a hint.
	 */
	size?: "main" | "small" | "image";
}

/**
 * The main chart of Side by Side (DESIGN.md §9): one line per company on a
 * date axis. Each point sits on the day its period ends, and the ticks sit
 * on 1 January. A company draws in the color of its slot. A value of 0 draws
 * at 0, and a loss draws below it. A missing value breaks the line, and a
 * muted line under a main plot, or under one in a saved image, names each gap. On the log scale a value of 0
 * or less breaks the line too, and a muted line names each point left out. A readout strip
 * above the plot names each company with its latest value, and serves as the
 * legend. A small chart has no strip, and its tooltip names each company.
 * Each entry of the strip toggles the focus of its company, as a legend
 * entry does (DESIGN.md §3 "Focus"). A chart in a saved image has a plain
 * legend in place of the strip, and no tooltip. A hover on a line previews its company,
 * and a click or a tap on it toggles its focus, as its entry does. The chart
 * follows the focus of an outer `SeriesFocusProvider`. The tooltip is a grid
 * of rows pinned to the top of the plot: per company, the period whose end
 * lies nearest the pointer, within half a period. A dashed hairline follows
 * the pointer. The plot is one tab stop: the arrow keys move through the
 * period ends, and `Escape` hides the tooltip. When the files hold no value,
 * it shows one line instead of a plot. `ChartCard` holds the chart, with the
 * table of `comparisonTable`.
 */
export function ComparisonLineChart({
	label,
	lines,
	period,
	scale = "linear",
	formatTick = (value) => COMPACT.format(value).replace("-", "−"),
	size = "main",
	className,
	...props
}: ComparisonLineChartProps) {
	const drawn = React.useMemo(() => drawnPoints(lines, scale), [lines, scale]);
	const focus = useSeriesFocus(lines.map(({ ticker }) => ticker));
	const linePress = useLinePress(focus);
	// A focused line draws above the faded ones, so the faded lines come first.
	const drawOrder = lines
		.map((_, index) => index)
		.sort(
			(a, b) =>
				Number(focus.isFaded(lines[b].ticker)) -
				Number(focus.isFaded(lines[a].ticker)),
		);
	const stops = React.useMemo(() => periodStops(drawn), [drawn]);
	const domain: [number, number] = [stops[0] ?? 0, stops.at(-1) ?? 1];
	const valueAxis = React.useMemo(
		() => valueAxisTicks(drawn, scale),
		[drawn, scale],
	);
	const leftOut = scale === "log" ? leftOutOnLog(lines) : [];
	const gaps = size === "small" ? [] : gapsInLines(lines, period);
	// A small plot has no half that a tooltip fits in, so its tooltip sits under the plot at every width.
	const under = size === "small";
	const periodWord = period === "annual" ? "year" : "quarter";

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
	// A marker sits at each value with no value next to it, and at each period
	// the tooltip names. While no tooltip shows, it also sits at the latest value
	// of each line.
	const markers = [
		...new Map(
			[
				...(picked.length === 0 ? ends : []).flatMap((end) =>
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
	// The tooltip sits on the half of the plot away from the pointer.
	const plotMiddle =
		span.current === null ? 0 : span.current.left + span.current.width / 2;
	const tooltipLeft = at !== null && xOf(at) > plotMiddle;
	const plotSide: React.CSSProperties = tooltipLeft
		? { left: (span.current?.left ?? 0) + TOOLTIP_INSET }
		: { right: TOOLTIP_INSET };
	const tooltipPlace = under ? {} : plotSide;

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
			{size === "main" && (
				<ReadoutStrip lines={lines} period={period} focus={focus} />
			)}
			{size === "image" && (
				<SeriesLegend
					mark="line"
					entries={lines.map(({ ticker, name, slot }) => ({
						key: ticker,
						name,
						color: slotColor(slot),
					}))}
				/>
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
				onPointerDown={(event) => {
					pointAt(event);
					if (
						lines.length > 1 &&
						event.pointerType === "mouse" &&
						event.button === 0
					) {
						const index = hitLineAt(event.clientX, event.clientY);
						linePress.press(index === null ? null : lines[index].ticker);
					}
				}}
				onPointerUp={() => linePress.press(null)}
				onPointerCancel={() => linePress.press(null)}
				onClick={(event) => {
					// The tooltip takes no pointer events and sits on the half away from
					// the pointer, so a click never lands on it.
					const index = hitLineAt(event.clientX, event.clientY);
					if (index !== null) focus.toggle(lines[index].ticker);
				}}
				onPointerLeave={(event) => {
					if (event.pointerType !== "touch") setAt(null);
					linePress.press(null);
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
					else if (event.key === "Escape" && at !== null) setAt(null);
					else return;
					setFromKeyboard(true);
					event.preventDefault();
				}}
			>
				<ChartContainer
					config={{}}
					className={cn("aspect-auto w-full", PLOT_HEIGHTS[size])}
				>
					<LineChart
						accessibilityLayer={false}
						margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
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
							width={valueAxisWidth(valueAxis.map(formatTick))}
						/>
						{scale === "linear" && (
							<ReferenceLine y={0} stroke="var(--foreground)" strokeWidth={1} />
						)}
						{at !== null && (
							<ReferenceLine
								x={at}
								stroke="var(--muted-foreground)"
								strokeWidth={1}
								strokeDasharray="3 3"
							/>
						)}
						{lines.length > 1 &&
							lines.map((line, index) => (
								<Line
									key={`${line.ticker}-halo`}
									data={drawn[index]}
									dataKey="value"
									type="linear"
									stroke={slotColor(line.slot)}
									strokeWidth={HALO_WIDTH}
									strokeOpacity={HALO_OPACITY}
									strokeLinejoin="round"
									strokeLinecap="round"
									connectNulls={false}
									dot={false}
									activeDot={false}
									legendType="none"
									isAnimationActive={false}
									className={cn(
										HALO_CLASS,
										FADE_TRANSITION,
										!linePress.isLifted(line.ticker) && "opacity-0",
									)}
								/>
							))}
						{drawOrder.map((index) => {
							const line = lines[index];
							return (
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
									className={cn(
										FADE_TRANSITION,
										LINE_LIFT_TRANSITION,
										focus.isFaded(line.ticker) && FADED_CLASS,
										linePress.isLifted(line.ticker) && LIFTED_LINE_CLASS,
									)}
								/>
							);
						})}
						{lines.map((line, index) => (
							<Line
								key={`${line.ticker}-hover`}
								data={drawn[index]}
								dataKey="value"
								type="linear"
								stroke="transparent"
								strokeWidth={HIT_WIDTH}
								connectNulls={false}
								dot={false}
								activeDot={false}
								legendType="none"
								isAnimationActive={false}
								onMouseEnter={() => {
									if (previewsOnHover()) focus.setPreview(line.ticker);
								}}
								onMouseLeave={() => focus.setPreview(null)}
								className={cn(
									`${HIT_LINE}-${index}`,
									lines.length > 1 && "cursor-pointer",
								)}
							/>
						))}
						{markers.map(({ line, point }) => (
							<ReferenceDot
								key={`${line.ticker}-${point.time}`}
								x={point.time}
								y={point.value as number}
								r={5}
								fill={slotColor(line.slot)}
								opacity={focus.isFaded(line.ticker) ? FADED_OPACITY : 1}
								className={FADE_TRANSITION}
								stroke="var(--background)"
								strokeWidth={2}
							/>
						))}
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
				{size !== "image" && (
					<div className={cn("mt-2 grid", !under && "md:contents")}>
						{/* Under the plot, this hidden copy keeps the slot as tall as a tooltip with a row per company, so the page under the chart never moves. A hint fills the slot while no date is picked. */}
						<ComparisonTooltip
							aria-hidden="true"
							data-slot="comparison-tooltip-reserve"
							under={under}
							className={cn("invisible", !under && "md:hidden")}
							title={tooltipTitle(period, LONGEST_MONTH)}
							rows={lines.flatMap((line) => {
								const point = line.points.at(-1);
								return point ? [{ line, point }] : [];
							})}
						/>
						{at === null ? (
							<>
								<p
									aria-hidden="true"
									data-slot="comparison-tooltip-hint"
									className={cn(
										HINT_CLASS,
										under ? "pointer-fine:hidden" : "md:hidden",
									)}
								>
									Tap the chart to read a {periodWord}
								</p>
								{under && (
									<p
										aria-hidden="true"
										data-slot="comparison-tooltip-hint"
										className={cn(HINT_CLASS, "hidden pointer-fine:block")}
									>
										Point at the chart to read a {periodWord}
									</p>
								)}
							</>
						) : (
							picked.length > 0 && (
								<ComparisonTooltip
									title={tooltipTitle(period, at)}
									rows={picked.map(({ line, point }) => ({ line, point }))}
									under={under}
									style={tooltipPlace}
								/>
							)
						)}
					</div>
				)}
			</div>
			{gaps.length > 0 && (
				<p className="text-xs text-muted-foreground">
					The company files hold no value for{" "}
					{gaps
						.map(
							({ name, from, to }) =>
								`${name}, ${from === to ? from : `${from} to ${to}`}`,
						)
						.join("; ")}
					.
				</p>
			)}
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
 * The readout strip: the legend of the chart. Each company shows its color,
 * its name, its latest value in mono, and the end date of that period. A
 * company with no value reads "no value". Each entry is a toggle button with
 * `aria-pressed` that focuses its company. A hover with a fine pointer, or
 * keyboard focus, previews it, and `Escape` clears the focus. "Show all"
 * follows the last entry while a focus holds.
 */
function ReadoutStrip({
	lines,
	period,
	focus,
}: {
	lines: readonly ComparisonLine[];
	period: SideBySidePeriod;
	focus: SeriesFocus;
}) {
	return (
		<section aria-label="Legend" className="grid gap-1.5">
			<p className="text-xs font-medium text-muted-foreground">
				{period === "annual" ? "Latest fiscal year" : "Latest quarter"}
			</p>
			<ul className="flex flex-wrap items-start gap-x-4 gap-y-2">
				{lines.map((line) => {
					const latest = line.points
						.filter(({ value }) => value !== null)
						.at(-1);
					return (
						<li key={line.ticker}>
							<button
								type="button"
								aria-pressed={focus.named.includes(line.ticker)}
								className={cn(
									"btn-tactile grid min-w-28 gap-0.5 rounded-sm px-1.5 py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
									FADE_TRANSITION,
									focus.named.includes(line.ticker) && "bg-muted",
									focus.isFaded(line.ticker) && FADED_CLASS,
								)}
								onClick={() => focus.toggle(line.ticker)}
								onKeyDown={(event) => {
									if (event.key !== "Escape") return;
									// The focus uses the key, so it does not also leave a paused feedback mode.
									if (focus.named.length > 0) event.preventDefault();
									focus.clear();
								}}
								onPointerEnter={() => {
									if (previewsOnHover()) focus.setPreview(line.ticker);
								}}
								onPointerLeave={() => focus.setPreview(null)}
								onFocus={(event) => {
									if (event.currentTarget.matches(":focus-visible")) {
										focus.setPreview(line.ticker);
									}
								}}
								onBlur={() => focus.setPreview(null)}
							>
								<span className="flex items-center gap-1.5 text-xs">
									<span
										aria-hidden="true"
										className="h-0.5 w-3"
										style={{ backgroundColor: slotColor(line.slot) }}
									/>
									{line.name}
								</span>
								<span className="font-monospace text-xl font-medium">
									{latest === undefined || latest.value === null
										? "no value"
										: line.format(latest.value)}
								</span>
								<span className="font-monospace text-sm text-muted-foreground">
									{latest ? `ended ${latest.periodEnd}` : ""}
								</span>
							</button>
						</li>
					);
				})}
				{focus.focus.length > 0 && (
					<li className="self-center">
						<button
							type="button"
							className="btn-tactile rounded-sm px-1.5 py-0.5 text-xs underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11"
							onClick={focus.clear}
						>
							Show all
						</button>
					</li>
				)}
			</ul>
		</section>
	);
}

/**
 * The tooltip: a grid of rows pinned to the top of the plot, under a title that
 * names the month of the pointer. Below 768 px, and with `under` at every
 * width, it sits under the plot at full width, so it never covers the points
 * it names. A row shows a short line in the slot color, the
 * name, the end date of the period, and the value in mono. A missing value
 * reads "no value".
 */
function ComparisonTooltip({
	title,
	rows,
	under = false,
	className,
	...props
}: React.ComponentProps<"div"> & {
	title: string;
	/** `true` keeps the tooltip under the plot at every width. */
	under?: boolean;
	rows: readonly {
		line: ComparisonLine;
		point: ComparisonLine["points"][number];
	}[];
}) {
	return (
		<div
			data-slot="comparison-tooltip"
			className={cn(
				"pointer-events-none z-10 col-start-1 row-start-1 grid w-full self-start gap-2 rounded-lg bg-popover px-3 py-2.5 text-xs text-popover-foreground shadow-lg ring-1 ring-foreground/10",
				!under && "md:absolute md:top-2 md:w-max md:min-w-64",
				className,
			)}
			{...props}
		>
			<p className="text-xs font-semibold">{title}</p>
			<dl className="grid grid-cols-[auto_auto_auto] items-center gap-x-3 gap-y-1.5">
				{rows.map(({ line, point }) => (
					<div key={line.ticker} className="contents">
						<dt className="flex items-center gap-2">
							<span
								aria-hidden="true"
								className="h-0.5 w-2.5 shrink-0"
								style={{ backgroundColor: slotColor(line.slot) }}
							/>
							{line.name}
						</dt>
						<dd className="font-monospace text-sm whitespace-nowrap text-muted-foreground">
							{point.periodEnd}
						</dd>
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
