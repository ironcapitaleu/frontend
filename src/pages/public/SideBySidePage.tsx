import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";

import { ChartCard } from "@/components/company/ChartCard";
import { ChartImage } from "@/components/company/ChartImage";
import { formatInUnit } from "@/components/company/format";
import { PeriodSwitch } from "@/components/company/PeriodSwitch";
import { SaveImageButton } from "@/components/company/SaveImageButton";
import {
	CompanyChip,
	type CompanyChipStatus,
} from "@/components/sideBySide/CompanyChip";
import { CompanySearch } from "@/components/sideBySide/CompanySearch";
import { ComparisonLineChart } from "@/components/sideBySide/ComparisonLineChart";
import {
	type ComparisonLine,
	comparisonTable,
	formatAmount,
	leftOutOnLog,
} from "@/components/sideBySide/comparisonChart";
import { LatestYearTable } from "@/components/sideBySide/LatestYearTable";
import { BrandLoader } from "@/components/ui/brand-loader";
import { Button } from "@/components/ui/button";
import { SeriesFocusProvider, useSeriesFocus } from "@/components/ui/chart";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useCompanyList } from "@/hooks/useCompanyList";
import {
	type ComparisonSeries,
	useComparisonSeries,
} from "@/hooks/useComparisonSeries";
import type { CompanyListing } from "@/lib/company/source";
import { sourceLines } from "@/lib/company/sourceLines";
import { CANONICAL_ORIGIN } from "@/lib/head/pageHead";
import { fileSlug } from "@/lib/saveFile";
import {
	addCompany,
	lowestFreeSlot,
	nextFocus,
	removeCompany,
} from "@/lib/sideBySide/edits";
import { smallChartMetrics } from "@/lib/sideBySide/smallCharts";
import {
	cleanFocus,
	mainTickerLookup,
	parseSideBySideQuery,
	SIDE_BY_SIDE_METRICS,
	SIDE_BY_SIDE_SLOT_COUNT,
	type SideBySideEntry,
	type SideBySideMetric,
	type SideBySidePeriod,
	type SideBySideScale,
	type SideBySideView,
	writeSideBySideQuery,
} from "@/lib/sideBySide/url";
import { cn } from "@/lib/utils";

/** The label of each metric, in the metric strip and as the title of the main chart. */
const METRIC_LABELS: Readonly<Record<SideBySideMetric, string>> = {
	revenue: "Revenue",
	"operating-income": "Operating income",
	"net-income": "Net income",
	"capital-expenditures": "Capital expenditures",
	"free-cash-flow": "Free cash flow",
	"operating-margin": "Operating margin",
};

/** The grid lines of the chart while the company files load. */
const GRID_LINES = ["1", "2", "3", "4", "5", "6", "7"] as const;

/** Why the Log button is off. */
const LOG_OFF_REASON =
	"The log scale is off, because the chart holds a value of 0 or less.";

/** The link of the empty state. */
const EXAMPLE_QUERY = "?companies=AAPL,MSFT,GOOGL";

/**
 * The Side by Side page (DESIGN.md §9). A serif masthead sits above the chips
 * of the companies, the period and scale switches, the metric strip, and the
 * main chart with its source line. "+ Add a company" opens a search, and a
 * pick takes the lowest free slot. The URL holds the whole view: the page
 * cleans it with `replace` and writes each change with `replace`. One focus
 * holds for the page and lives in `focus`: the chips and the readout strip of
 * the main chart set it, and the chart and its "Data" table fade the other
 * companies.
 *
 * The page reads `companies.json` first, so the chips show the names before
 * any company file arrives. While it loads, the brand loader takes its place. If it
 * fails, one line and a "Retry" button do. The chart waits for every company
 * file, so its axis does not jump.
 */
export default function SideBySidePage() {
	const { state, retry } = useCompanyList({ afterTravel: true });

	return (
		<div className="flex-1 bg-background">
			<div className="mx-auto flex w-full max-w-[90rem] flex-col gap-8 px-4 py-8 md:px-8">
				<header className="flex flex-col gap-1.5">
					<h1 className="font-classic text-5xl font-medium">Side by Side</h1>
					<p className="max-w-[65ch] text-left text-sm text-muted-foreground">
						Up to five companies, one figure, year by year. Each point sits at
						the day its fiscal year ends.
					</p>
				</header>
				{state.status === "failed" ? (
					<div className="flex flex-col items-start gap-4 py-12">
						<p className="text-lg text-muted-foreground">
							The list of companies did not load.
						</p>
						<Button variant="outline" className="btn-tactile" onClick={retry}>
							Retry
						</Button>
					</div>
				) : state.status === "loading" ? (
					<div
						aria-busy="true"
						className="flex h-72 items-center justify-center"
					>
						<BrandLoader label="Loading the list of companies" />
					</div>
				) : (
					<Comparison listings={state.listings} />
				)}
			</div>
		</div>
	);
}

/** The regions under the masthead, once `companies.json` has loaded. */
function Comparison({ listings }: { listings: readonly CompanyListing[] }) {
	const [view, show] = useSideBySideView(listings);
	const series = useComparisonSeries(
		view.companies.map((entry) => (entry?.known ? entry.ticker : null)),
	);
	// The companies in the currency of the lowest slot take the focus, also one with
	// no line in the view.
	const drawing = drawnSlots(series).flatMap(({ index }) => {
		const entry = view.companies[index];
		return entry ? [entry.ticker] : [];
	});
	const changeFocus = (next: string[]) =>
		show({ ...view, focus: nextFocus(view.focus, next, drawing) });

	return (
		<SeriesFocusProvider
			keys={drawing}
			focus={view.focus}
			onFocusChange={changeFocus}
		>
			<ComparisonRegions
				listings={listings}
				view={view}
				show={show}
				series={series}
				drawing={drawing}
			/>
		</SeriesFocusProvider>
	);
}

/** The chips, the switches, the metric strip, and the main chart, inside the focus of the page. */
function ComparisonRegions({
	listings,
	view,
	show,
	series,
	drawing,
}: {
	listings: readonly CompanyListing[];
	view: SideBySideView;
	show: (view: SideBySideView) => void;
	series: ComparisonSeries;
	drawing: readonly string[];
}) {
	const focus = useSeriesFocus(drawing);
	const logOffReasonId = useId();
	const [adding, setAdding] = useState(false);
	const [added, setAdded] = useState<string | null>(null);
	const addButton = useRef<HTMLButtonElement>(null);
	const chipList = useRef<HTMLUListElement>(null);
	const nameOf = (ticker: string) =>
		listings.find(({ tickers }) => tickers[0] === ticker)?.name;
	const held = view.companies.flatMap((entry, index) =>
		entry === null ? [] : [{ entry, index }],
	);
	const chosen = held.map(({ entry }) => entry.ticker);
	const freeSlot = lowestFreeSlot(view.companies);
	const add = (ticker: string) => {
		show(addCompany(view, ticker));
		setAdding(false);
		setAdded(ticker);
	};
	// The field sits in the flow of the page, so closing it moves the content
	// below it up. A pointer press moves the focus before its click lands, so
	// the field waits for that click before it closes, and the click keeps its
	// target. A blur from the keyboard closes the field at once.
	const pointerIsDown = useRef(false);
	const pendingClose = useRef<(() => void) | null>(null);
	useEffect(() => {
		// Only a primary press ends in a click. A right or middle press
		// makes none, so it needs no guard.
		const press = (event: PointerEvent) => {
			pointerIsDown.current = event.button === 0;
		};
		const release = () => {
			pointerIsDown.current = false;
		};
		// A mouse or pen press ends with its click in the task of its
		// pointerup. A press with no click, such as one released outside the
		// window, ends one task later and closes a field that waits for its
		// click.
		const releaseAfterPointerUp = (event: PointerEvent) => {
			// A tap moves the focus after its pointer is up, so the press ends
			// with its click, or with a cancel when the tap turns into a scroll.
			if (event.pointerType === "touch") return;
			setTimeout(() => {
				release();
				pendingClose.current?.();
			}, 0);
		};
		document.addEventListener("pointerdown", press, true);
		document.addEventListener("pointerup", releaseAfterPointerUp, true);
		document.addEventListener("click", release, true);
		document.addEventListener("pointercancel", release, true);
		// Ctrl plus a primary press on macOS opens the menu and makes no click.
		document.addEventListener("contextmenu", release, true);
		return () => {
			document.removeEventListener("pointerdown", press, true);
			document.removeEventListener("pointerup", releaseAfterPointerUp, true);
			document.removeEventListener("click", release, true);
			document.removeEventListener("pointercancel", release, true);
			document.removeEventListener("contextmenu", release, true);
		};
	}, []);
	const closeOnBlur = () => {
		if (!pointerIsDown.current) {
			setAdding(false);
			return;
		}
		// One press arms one close. A second blur during the same press arms
		// no second close.
		if (pendingClose.current) return;
		const close = () => {
			pendingClose.current = null;
			document.removeEventListener("click", close);
			document.removeEventListener("contextmenu", close);
			setAdding(false);
		};
		pendingClose.current = close;
		document.addEventListener("click", close);
		// A press that opens the context menu makes no click, so it closes too.
		document.addEventListener("contextmenu", close);
	};
	const closeSearch = () => {
		setAdding(false);
		addButton.current?.focus();
	};
	// A pick unmounts the field that holds the focus, so the focus moves to
	// "+ Add a company", or to the × of the new chip once no slot is free. The
	// move waits until the URL holds the new company and its chip renders.
	const addedHeld = added !== null && chosen.includes(added);
	useEffect(() => {
		if (!addedHeld) return;
		setAdded(null);
		const button = addButton.current;
		const target =
			button && !button.disabled
				? button
				: chipList.current?.querySelector<HTMLElement>(
						`li[data-ticker="${added}"] button[aria-label^="Remove"]`,
					);
		target?.focus();
	}, [added, addedHeld]);
	const remove = (index: number) => show(removeCompany(view, index));

	const chips = (withAdd: boolean) => (
		<ul
			ref={chipList}
			aria-label="Companies"
			className="flex flex-wrap items-center gap-2"
		>
			{held.map(({ entry, index }) => (
				<li key={entry.ticker} data-ticker={entry.ticker}>
					<CompanyChip
						ticker={entry.ticker}
						name={nameOf(entry.ticker)}
						slot={index + 1}
						status={chipStatus(series, index, entry)}
						onRemove={() => remove(index)}
						focus={
							drawing.includes(entry.ticker)
								? {
										pressed: focus.named.includes(entry.ticker),
										faded: focus.isFaded(entry.ticker),
										onToggle: () => focus.toggle(entry.ticker),
										onClear: focus.clear,
										onPreview: (previews) =>
											focus.setPreview(previews ? entry.ticker : null),
									}
								: undefined
						}
					/>
				</li>
			))}
			{withAdd && (
				<li>
					<Button
						ref={addButton}
						variant="outline"
						size="sm"
						disabled={freeSlot === -1}
						aria-expanded={adding}
						// Keeps the field from losing focus first, so a click while the search is open closes it.
						onMouseDown={(event) => adding && event.preventDefault()}
						onClick={() => (adding ? closeSearch() : setAdding(true))}
					>
						+ Add a company
						<span className="font-monospace">
							{held.length} of {SIDE_BY_SIDE_SLOT_COUNT}
						</span>
					</Button>
				</li>
			)}
		</ul>
	);

	if (!view.companies.some((entry) => entry?.known)) {
		return (
			<div className="flex flex-col gap-5">
				{held.length > 0 && chips(false)}
				<section className="flex flex-col gap-3 border-t-2 border-foreground py-7">
					<h2 className="font-serif text-xl">
						Choose the companies to compare
					</h2>
					<p className="max-w-[52ch] text-left text-sm text-muted-foreground">
						Add up to five companies by name or ticker. Each one takes the next
						free chart color.
					</p>
					{freeSlot === -1 ? (
						<p className="text-sm">Remove a company to add another.</p>
					) : (
						<CompanySearch
							listings={listings}
							chosen={chosen}
							onPick={add}
							className="max-w-md"
						/>
					)}
					<p className="text-sm">
						Or start with{" "}
						<Link
							to={EXAMPLE_QUERY}
							replace
							className="underline underline-offset-4"
						>
							Apple, Microsoft, and Alphabet
						</Link>
						.
					</p>
				</section>
			</div>
		);
	}

	const lines = comparisonLines(series, view.period, view.metric);
	// The log scale cannot draw a value of 0 or less, so such a value turns it off.
	const logFits = leftOutOnLog(lines).length === 0;
	const scale = logFits ? view.scale : "linear";
	// The line that says why Log is off shows once every file has loaded, so
	// the button names it only from then on.
	const logOffReason = series.settled && !logFits ? logOffReasonId : null;

	return (
		<div className="flex flex-col gap-5">
			<div className="flex flex-wrap items-center justify-between gap-4">
				{chips(true)}
				<div className="flex flex-wrap items-center gap-3">
					<PeriodSwitch
						value={view.period}
						onChange={(period) => show({ ...view, period })}
					/>
					{view.metric !== "operating-margin" && (
						<ScaleSwitch
							value={scale}
							logFits={logFits}
							logOffReasonId={logOffReason}
							onChange={(next) => show({ ...view, scale: next })}
						/>
					)}
				</div>
			</div>
			{adding && freeSlot !== -1 && (
				<CompanySearch
					listings={listings}
					chosen={chosen}
					onPick={add}
					onEscape={closeSearch}
					onBlur={closeOnBlur}
					autoFocus
					className="md:max-w-md"
				/>
			)}
			<Tabs
				value={view.metric}
				onValueChange={(metric) =>
					show({ ...view, metric: metric as SideBySideMetric })
				}
				className="max-md:overflow-x-auto"
			>
				<TabsList aria-label="Metric" variant="line">
					{SIDE_BY_SIDE_METRICS.map((metric) => (
						<TabsTrigger key={metric} value={metric}>
							{METRIC_LABELS[metric]}
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>
			<MainChart
				view={view}
				series={series}
				lines={lines}
				scale={scale}
				logOffReasonId={logOffReason}
			/>
			<SmallCharts view={view} series={series} />
			<LatestYear series={series} />
		</div>
	);
}

/**
 * Reads the view from the URL, and replaces a URL that is not clean with the
 * clean one. Returns the view and a function that writes a new view with
 * `replace`. The function cleans the focus of the new view, so the URL holds
 * it in slot order and without a company that left the view.
 */
function useSideBySideView(
	listings: readonly CompanyListing[],
): [SideBySideView, (view: SideBySideView) => void] {
	const { search } = useLocation();
	const navigate = useNavigate();
	const lookup = useMemo(() => mainTickerLookup(listings), [listings]);
	const view = useMemo(
		() => parseSideBySideQuery(search, lookup),
		[search, lookup],
	);
	const clean = writeSideBySideQuery(view);

	useEffect(() => {
		if (search.replace(/^\?/, "") !== clean) {
			navigate({ search: clean }, { replace: true });
		}
	}, [search, clean, navigate]);

	return [
		view,
		(next) =>
			navigate(
				{
					search: writeSideBySideQuery({
						...next,
						focus: cleanFocus(next.focus, next.companies),
					}),
				},
				{ replace: true },
			),
	];
}

/** The status of the chip of the slot at `index`. */
function chipStatus(
	series: ComparisonSeries,
	index: number,
	entry: SideBySideEntry,
): CompanyChipStatus {
	const slot = series.slots[index];
	if (!entry.known || !slot) return { kind: "unknown" };
	if (slot.status === "loading") return { kind: "loading" };
	if (slot.status === "loaded") {
		return slot.inSlotCurrency
			? { kind: "drawn" }
			: { kind: "other-currency", currency: slot.company.currency };
	}
	// A missing file fails the same way again, so its chip offers no Retry.
	if (slot.status === "missing") return { kind: "failed" };
	return { kind: "failed", onRetry: () => series.retry(entry.ticker) };
}

/**
 * The Linear / Log switch. One scale is always pressed. Log is off while a
 * loaded value is 0 or less, even before every file has loaded. Once every
 * file has loaded, it names the line that says why.
 *
 * @param logFits - Whether every value of the chart lies above 0.
 * @param logOffReasonId - The id of the line that says why Log is off, or `null` while Log is on or the files load.
 */
function ScaleSwitch({
	value,
	logFits,
	logOffReasonId,
	onChange,
}: {
	value: SideBySideScale;
	logFits: boolean;
	logOffReasonId: string | null;
	onChange: (value: SideBySideScale) => void;
}) {
	return (
		<ToggleGroup
			aria-label="Scale"
			variant="outline"
			size="sm"
			value={[value]}
			onValueChange={(next) => {
				if (next[0] === "linear" || next[0] === "log") onChange(next[0]);
			}}
		>
			<ToggleGroupItem value="linear">Linear</ToggleGroupItem>
			<ToggleGroupItem
				value="log"
				disabled={!logFits}
				aria-describedby={logOffReasonId ?? undefined}
			>
				Log
			</ToggleGroupItem>
		</ToggleGroup>
	);
}

/**
 * The main chart: one line per company that draws, with its caption and
 * source line. While the chart cannot draw the log scale, a line under the
 * chart says why "Log" is off.
 *
 * @param logOffReasonId - The id of the line that says why Log is off, or `null` while Log is on or the files load.
 */
function MainChart({
	view,
	series,
	lines,
	scale,
	logOffReasonId,
}: {
	view: SideBySideView;
	series: ComparisonSeries;
	lines: readonly ComparisonLine[];
	scale: SideBySideScale;
	logOffReasonId: string | null;
}) {
	const margin = view.metric === "operating-margin";
	const loaded = loadedSlots(series);
	const range = rangeOf(
		lines,
		view.period === "annual" ? "fiscal years" : "quarters",
	);
	const title = METRIC_LABELS[view.metric];
	const loading = series.slots.filter((slot) => slot?.status === "loading");
	const fetched = series.slots.filter((slot) => slot !== null).length;
	const withoutQuarters =
		view.period === "quarterly" ? namesWithoutQuarters(series) : [];
	const asOf = loaded
		.map(({ slot }) => slot.company.asOf)
		.sort()
		.at(-1);

	return (
		<div className="flex flex-col gap-3">
			<ChartCard
				title={title}
				caption={
					series.settled
						? [unitOf(series, view.metric), range].filter(Boolean).join(" · ")
						: `Loading ${loading.length} of ${fetched} companies`
				}
				data={comparisonTable(lines, view.period)}
				actions={
					series.settled && (
						<SaveComparison
							view={{ ...view, scale: margin ? "linear" : scale }}
							lines={lines}
							unit={unitOf(series, view.metric)}
						/>
					)
				}
				chart={
					series.settled ? (
						<ComparisonLineChart
							label={[title, range].filter(Boolean).join(", ")}
							lines={lines}
							period={view.period}
							scale={margin ? "linear" : scale}
							formatTick={margin ? formatPercentTick : undefined}
						/>
					) : (
						<GridLines className="h-60 md:h-72" />
					)
				}
			/>
			{logOffReasonId !== null && !margin && (
				<p id={logOffReasonId} className="text-xs text-muted-foreground">
					{LOG_OFF_REASON}
				</p>
			)}
			{series.settled && asOf && (
				<p className="text-xs text-muted-foreground">
					Source: the periodic reports of each company, through the gold files
					of <span className="font-monospace">{asOf}</span>.
				</p>
			)}
			{series.settled && withoutQuarters.length > 0 && (
				<p className="text-xs text-muted-foreground">
					{`No quarterly figures in this range for ${withoutQuarters.join(", ")}. The annual view shows fiscal years.`}
				</p>
			)}
		</div>
	);
}

/**
 * The "Save as image" button of a chart of the page. The picture names the
 * companies, and its address opens the view with the chart as the main chart.
 * A chart without a value has no button.
 */
function SaveComparison({
	view,
	lines,
	unit,
}: {
	/** The view that draws the chart as the main chart. */
	view: SideBySideView;
	lines: readonly ComparisonLine[];
	/** The unit of the values, such as `USD`. */
	unit: string;
}) {
	const { metric, period, scale } = view;
	const range = rangeOf(
		lines,
		period === "annual" ? "fiscal years" : "quarters",
	);
	if (range === "") return null;
	const title = METRIC_LABELS[metric];
	// The picture shows each company in its full color, so its address names no focus.
	const query = writeSideBySideQuery({ ...view, focus: [] });
	const address = `${new URL(CANONICAL_ORIGIN).host}/side-by-side?${query}`;
	const drawn = lines.flatMap(({ points }) =>
		points.flatMap(({ value, isCalculated }) =>
			value === null ? [] : [{ filings: null, isCalculated }],
		),
	);
	const empty = lines.filter(({ points }) =>
		points.every(({ value }) => value === null),
	);
	const image = async () => (
		<ChartImage
			company={lines.map(({ name }) => name).join(", ")}
			ticker={null}
			title={title}
			caption={[range, unit, scale === "log" && "log scale"]
				.filter(Boolean)
				.join(" · ")}
			chart={
				<ComparisonLineChart
					label={`${title}, ${range}`}
					lines={lines}
					period={period}
					scale={scale}
					size="image"
					formatTick={
						metric === "operating-margin" ? formatPercentTick : undefined
					}
				/>
			}
			note={
				empty.length === 0
					? null
					: `The company files hold no value for ${empty.map(({ name }) => name).join(", ")} in these periods.`
			}
			lines={sourceLines(drawn, [], address)}
		/>
	);
	return (
		<SaveImageButton
			image={image}
			fileName={`${lines.map(({ ticker }) => ticker).join("-")}-${fileSlug(title)}${period === "quarterly" ? "-quarterly" : ""}.png`}
		/>
	);
}

/**
 * The three small charts under the main chart (DESIGN.md §9, region 6), on a
 * linear axis with no readout strip. They wait for every company file, as the
 * main chart does, and hold their grid lines while the files load.
 */
function SmallCharts({
	view,
	series,
}: {
	view: SideBySideView;
	series: ComparisonSeries;
}) {
	if (series.settled && loadedSlots(series).length === 0) return null;
	return (
		<div className="grid gap-10 md:grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
			{smallChartMetrics(view.metric).map((metric) => {
				const lines = comparisonLines(series, view.period, metric);
				const range = rangeOf(
					lines,
					view.period === "annual" ? "fiscal years" : "quarters",
				);
				return (
					<ChartCard
						key={metric}
						title={METRIC_LABELS[metric]}
						caption={series.settled ? unitOf(series, metric) : "Loading"}
						data={comparisonTable(lines, view.period)}
						actions={
							series.settled && (
								<SaveComparison
									view={{ ...view, metric, scale: "linear" }}
									lines={lines}
									unit={unitOf(series, metric)}
								/>
							)
						}
						chart={
							series.settled ? (
								<ComparisonLineChart
									label={[METRIC_LABELS[metric], range]
										.filter(Boolean)
										.join(", ")}
									lines={lines}
									period={view.period}
									size="small"
									formatTick={
										metric === "operating-margin"
											? formatPercentTick
											: undefined
									}
								/>
							) : (
								<GridLines className="h-44" />
							)
						}
					/>
				);
			})}
		</div>
	);
}

/**
 * The "Latest Fiscal Year" region (DESIGN.md §9, region 7): a double rule,
 * then the table of each loaded company in the currency of the lowest slot,
 * in slot order.
 */
function LatestYear({ series }: { series: ComparisonSeries }) {
	const loaded = loadedSlots(series);
	if (!series.settled || loaded.length === 0) return null;
	return (
		<>
			<Separator variant="double" />
			<section aria-labelledby="latest-year" className="grid gap-3">
				<div className="flex flex-wrap items-baseline justify-between gap-3">
					<h2 id="latest-year" className="font-serif text-xl font-normal">
						Latest Fiscal Year
					</h2>
					<p className="text-xs text-muted-foreground">
						Each company at its own latest fiscal year end
					</p>
				</div>
				<LatestYearTable
					companies={drawnSlots(series).map(({ slot, index }) => ({
						company: slot.company,
						slot: index + 1,
					}))}
				/>
			</section>
		</>
	);
}

/** The grid lines of a chart while the company files load. */
function GridLines({ className }: { className: string }) {
	return (
		<div
			aria-busy="true"
			className={cn("flex flex-col justify-between", className)}
		>
			{GRID_LINES.map((line) => (
				<div key={line} className="border-t border-border" />
			))}
		</div>
	);
}

/** The slots whose company file loaded, with their index. */
function loadedSlots(series: ComparisonSeries) {
	return series.slots.flatMap((slot, index) =>
		slot?.status === "loaded" ? [{ slot, index }] : [],
	);
}

/** The loaded slots in the currency of the lowest slot: the companies that draw. */
function drawnSlots(series: ComparisonSeries) {
	return loadedSlots(series).filter(({ slot }) => slot.inSlotCurrency);
}

/**
 * The names of the companies in the currency of the lowest slot that have fiscal
 * years but no quarters in the range, such as a foreign company that files annual
 * reports only.
 */
function namesWithoutQuarters(series: ComparisonSeries): readonly string[] {
	return drawnSlots(series).flatMap(({ slot: { company } }) => {
		const { annual, quarterly } = company.series;
		return quarterly.revenue.length === 0 && annual.revenue.length > 0
			? [company.name]
			: [];
	});
}

/** One line per loaded company in the currency of the lowest slot, for `metric`. */
function comparisonLines(
	series: ComparisonSeries,
	period: SideBySidePeriod,
	metric: SideBySideMetric,
): ComparisonLine[] {
	return drawnSlots(series).map(({ slot: { company }, index }) => ({
		ticker: company.ticker,
		name: company.name,
		slot: index + 1,
		fiscalYearEndMonth: company.fiscalYearEndMonth,
		points: company.series[period][metric],
		format: (value) =>
			metric === "operating-margin"
				? formatInUnit(value, "percent")
				: formatAmount(value, company.currency),
	}));
}

/** The unit of a chart of `metric`: `%`, or the currency of the lowest loaded slot. */
function unitOf(series: ComparisonSeries, metric: SideBySideMetric): string {
	if (metric === "operating-margin") return "%";
	return drawnSlots(series)[0]?.slot.company.currency ?? "";
}

/** Writes a value tick of operating margin, such as `40%`. */
function formatPercentTick(value: number): string {
	return formatInUnit(value, "percent");
}

/** Names the calendar years in which the periods with a value end, such as `fiscal years that end in 2016 to 2026`. */
function rangeOf(lines: readonly ComparisonLine[], periods: string): string {
	const years = lines
		.flatMap(({ points }) => points)
		.filter(({ value }) => value !== null)
		.map(({ periodEnd }) => periodEnd.slice(0, 4))
		.sort();
	if (years.length === 0) return "";
	return `${periods} that end in ${years[0]} to ${years.at(-1)}`;
}
