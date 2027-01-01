import { ChevronRightIcon } from "lucide-react";
import * as React from "react";

import { TALL_BUTTON } from "../../../components/company/cardControls";
import {
	CardHeading,
	DataCellText,
} from "../../../components/company/ChartCard";
import { seriesColor } from "../../../components/company/periodChart";
import { Button } from "../../../components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
} from "../../../components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "../../../components/ui/table";
import {
	ToggleGroup,
	ToggleGroupItem,
} from "../../../components/ui/toggle-group";
import { PHONE_QUERY } from "../../../hooks/usePhone";
import type { CompanyFile } from "../../../lib/company/companyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import type { Nullable } from "../../../lib/company/types";
import { selectsText } from "../../../lib/selectsText";
import { cn } from "../../../lib/utils";
import { edgarFilingIndexUrl } from "./filingsTable";
import { isChartable, TICK_SLOTS } from "./statementLink";
import type { StatementKey } from "../../../lib/company/types";
import {
	cellText,
	isDerived,
	OPEN_AT_START,
	parentKeys,
	SPAN_OPTIONS,
	shownRow,
	spokenCell,
	type StatementColumn,
	TTM,
	type TableUnit,
	type TreeNode,
	tableCaption,
	tableUnit,
	visibleRows,
} from "./statementTree";
import { useFactsSheet } from "./useFactsSheet";
import { statementFigures, trailingFacts, valueFacts } from "./valueFacts";

/**
 * The first column stays fixed while the periods scroll sideways. On a phone,
 * a long line name wraps, so the column leaves room for the widest period,
 * such as TTM, beside it. Wider, it covers the first digits of the newest
 * period, since the table opens scrolled to that period. On a narrow phone
 * `fitNames` narrows it further, so the newest period fits.
 */
const FIRST_COLUMN =
	"sticky left-0 z-10 bg-inherit max-md:min-w-48 max-md:max-w-52 max-md:whitespace-normal";

/** From 768 px the trend column stays at the right edge while the periods scroll. */
const TREND_COLUMN = "md:sticky md:right-0 md:z-10 bg-inherit";

/** The indent of a line name, one step per level. A phone takes a smaller step, so the longest word of a deep row fits beside the trend. */
const INDENT =
	"pl-[calc(var(--depth)*1rem)] max-md:pl-[calc(var(--depth)*0.375rem)]";

/** What a phone shows beside the line names: the figures or the trends. */
export type PhoneShows = "figures" | "trends";

/**
 * The classes of the columns for `shows`. From 768 px the periods and the
 * trend both show. On a phone only one fits beside the line names. In Trends the trend cell
 * speaks the figures that the hidden periods hold, since the trend is a
 * picture that a screen reader skips. In Trends the names grow to 256 px,
 * since the trend needs less room than the periods.
 */
function phoneColumns(shows: PhoneShows) {
	const trends = shows === "trends";
	return {
		name: cn(FIRST_COLUMN, trends && "max-md:max-w-64"),
		period: trends ? "max-md:hidden" : undefined,
		trend: cn(TREND_COLUMN, trends ? "max-md:pl-2" : "max-md:hidden"),
		spoken: trends ? "max-md:sr-only md:hidden" : null,
	};
}

/**
 * Card 2.1 of Financials (DESIGN.md §8 "Financials"): the statement as a
 * table whose totals roll up their lines. The toolbar holds the span chips,
 * "Expand all", and "Download all periods (CSV)". From 768 px it is one line.
 * On a phone each switch fills a labelled row, and the two actions sit under
 * the table. The columns run
 * from the oldest period to the newest, like the charts, and a TTM column
 * comes last when there is one. The table opens scrolled to the newest
 * period. Each row ends in a trend of the latest periods of the view, whose
 * bars light and pin their periods like the headers. The line names stay at
 * the left edge and, from 768 px, the trend at the right while the periods
 * scroll. On a phone a "Figures | Trends" switch picks the periods or the
 * trend, since only one fits beside the line names. A row of amounts carries
 * a tick box that charts it in card 2.2, in the color of its slot. A period header
 * pins its period for the cards below, and a pinned column carries a
 * `primary` rule. The period that another card lights fills its column, and
 * the row that the cash bridge lights fills its row. A click or a tap on a
 * value opens its filed facts. The "Facts" button opens the newest value, and
 * the selects of the view reach the others, so the keyboard opens every one. When the file holds none
 * of the lines, the card shows one line that says so, with no caption and no
 * span chips. When the latest annual report provably has no operating income,
 * a line under the table says so and links the report.
 */
export function StatementTreeCard({
	number,
	title,
	file,
	statement,
	nodes,
	view,
	columns,
	shown,
	span,
	onSpan,
	shows,
	onShows,
	currency,
	onDownload,
	downloadDisabled,
	operatingIncomeProof,
	link,
}: {
	number: string;
	title: string;
	/** The company file, which names the filed facts. */
	file: CompanyFile;
	statement: StatementKey;
	/** The rows of the statement that hold a value in one of `columns`. */
	nodes: readonly TreeNode[];
	view: PeriodView;
	/** Every column of the view, newest first. */
	columns: readonly StatementColumn[];
	/** The columns that the span shows, newest first. */
	shown: readonly StatementColumn[];
	/** The label of the chosen span chip, such as `5Y`. */
	span: string;
	onSpan: (span: string) => void;
	/** What a phone shows beside the line names. */
	shows: PhoneShows;
	onShows: (shows: PhoneShows) => void;
	currency: string;
	/** Saves every period of the statement as a CSV file. */
	onDownload: () => void;
	/** True when the statement has no rows to save. */
	downloadDisabled: boolean;
	/** The accession number of the latest annual report, if that report has no operating income. `null` without a proof. */
	operatingIncomeProof: Nullable<string>;
	link: TableLink;
}) {
	const titleId = React.useId();
	const table = React.useRef<HTMLTableElement>(null);
	const ordered = React.useMemo(() => [...shown].reverse(), [shown]);
	// biome-ignore lint/correctness/useExhaustiveDependencies: Figures on a phone shows the periods again, so the table scrolls back to the newest.
	React.useLayoutEffect(() => {
		const element = table.current;
		const container = element?.parentElement;
		const head = element?.tHead?.rows[0];
		if (ordered.length === 0 || !element || !container || !head) return;
		const refit = () => fitNames(head, container, shows);
		refit();
		scrollToNewest(container);
		// A new width of the container or of the table refits the names. Opened
		// rows, or the monospace digits that load after this effect, can widen a
		// period column, and so the table. The table stays at its end if the
		// reader left it there. A scroll records that, since a wider table moves
		// the end before the observer runs. When the code sets a scroll, the
		// browser reports it one frame later. By then the table can be wider, so
		// that one report at the place the code set counts as the end. The refit
		// waits a frame, since it changes the size it observes.
		let placed: number | null = container.scrollLeft;
		let atEnd = true;
		const track = () => {
			const left = container.scrollLeft;
			atEnd =
				left === placed ||
				left + container.clientWidth >= container.scrollWidth - 1;
			if (left !== placed) placed = null;
		};
		container.addEventListener("scroll", track, { passive: true });
		let frame = 0;
		const resize = new ResizeObserver(() => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				refit();
				if (!atEnd) return;
				scrollToNewest(container);
				placed = container.scrollLeft;
			});
		});
		resize.observe(container);
		resize.observe(element);
		return () => {
			cancelAnimationFrame(frame);
			resize.disconnect();
			container.removeEventListener("scroll", track);
		};
	}, [ordered, shows]);
	const option =
		SPAN_OPTIONS[view].find(({ label }) => label === span) ??
		SPAN_OPTIONS[view][0];
	const parents = parentKeys(nodes);
	const [open, setOpen] = React.useState<ReadonlySet<string>>(
		() => new Set(OPEN_AT_START[statement]),
	);
	const phone = phoneColumns(shows);
	const allOpen = parents.length > 0 && parents.every((key) => open.has(key));
	const toggle = (key: string) => {
		const next = new Set(open);
		if (!next.delete(key)) next.add(key);
		setOpen(next);
	};
	const unit = tableUnit(nodes, shown, currency);
	const rows = visibleRows(nodes, open);
	// Card 2.3 lights the rows under a part, which the balance sheet keeps
	// closed at start. A bridge lights only the rows it names.
	const litLink = {
		...link,
		litRow:
			statement === "balance"
				? shownRow(nodes, open, link.litRow)
				: link.litRow,
	};
	const trend = columns
		.filter(({ ttm }) => !ttm)
		.slice(0, TREND_PERIODS[view])
		.reverse();
	const { newest, ...choices } = React.useMemo(
		() => statementFigures(nodes, columns),
		[nodes, columns],
	);
	const facts = useFactsSheet({
		file,
		factsOf: ({ values }, figure, end) =>
			end === TTM
				? trailingFacts(file, values, statement, figure)
				: valueFacts(file, values, view, figure, end),
		...choices,
	});
	const hasDerived = rows.some((node) =>
		shown.some((column) => isDerived(node, column)),
	);
	return (
		<Card role="region" aria-labelledby={titleId}>
			<CardHeader>
				<CardHeading id={titleId} number={number} title={title} />
				{nodes.length > 0 && (
					<CardDescription className="col-start-1">
						{tableCaption(shown, statement, unit)}
					</CardDescription>
				)}
				{newest !== undefined && (
					<CardAction>
						<Button
							variant="outline"
							size="sm"
							className={cn("btn-tactile print:hidden", TALL_BUTTON)}
							aria-haspopup="dialog"
							onClick={() => facts.show(newest.key, newest.end)}
						>
							Facts
						</Button>
					</CardAction>
				)}
			</CardHeader>
			{/* The table sits in the container of the Table primitive, so the grid places that container. */}
			<CardContent className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[minmax(0,1fr)_auto] [&>[data-slot=table-container]]:min-w-0 max-md:[&>[data-slot=table-container]]:order-2 md:[&>[data-slot=table-container]]:col-span-2">
				{/* gap-4 leaves room for the 44 px tap layers of two 28 px rows, 8 px each. */}
				{nodes.length > 0 && (
					<div className="flex flex-col gap-4 max-md:order-1 md:col-start-1 md:row-start-1 md:flex-row md:flex-wrap md:items-center md:gap-x-5">
						<ToolbarRow label="Span">
							<SpanChips view={view} value={option.label} onChange={onSpan} />
						</ToolbarRow>
						<ToolbarRow label="Show" className="md:hidden">
							<PhoneShowsSwitch value={shows} onChange={onShows} />
						</ToolbarRow>
					</div>
				)}
				{/* The actions come before the table in the DOM, so a desktop keyboard reaches the download without tabbing through every row. A phone moves them under the table with order only. */}
				<div className="flex items-center justify-between gap-3 max-md:order-3 md:col-start-2 md:row-start-1 md:justify-end">
					{parents.length > 0 && (
						<Button
							variant="outline"
							size="sm"
							className={TOOLBAR_ACTION}
							onClick={() => setOpen(new Set(allOpen ? [] : parents))}
						>
							{allOpen ? "Collapse all" : "Expand all"}
						</Button>
					)}
					<Button
						variant="outline"
						size="sm"
						className={cn(TOOLBAR_ACTION, "print:hidden max-md:ml-auto")}
						disabled={downloadDisabled}
						onClick={onDownload}
					>
						Download all periods (CSV)
					</Button>
				</div>
				{nodes.length === 0 ? (
					<p className="text-muted-foreground max-md:order-2 md:col-span-2">
						The company file holds none of the lines of this table.
					</p>
				) : (
					<Table ref={table} aria-labelledby={titleId}>
						<TableHeader>
							<TableRow
								className="hover:bg-background"
								onMouseLeave={() => link.onLight(null)}
							>
								<TableHead scope="col" className={cn(phone.name, "text-xs")}>
									{unit.label}
								</TableHead>
								{ordered.map((column) => (
									<PeriodHead
										key={column.key}
										column={column}
										link={link}
										className={phone.period}
									/>
								))}
								<TableHead
									scope="col"
									className={cn(phone.trend, "text-right text-xs")}
								>
									Trend
								</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody onMouseLeave={() => link.onLight(null)}>
							{rows.map((node) => (
								<StatementTreeRow
									key={node.key}
									node={node}
									open={open.has(node.key)}
									onToggle={() => toggle(node.key)}
									columns={ordered}
									trend={trend}
									phone={phone}
									unit={unit}
									link={litLink}
									onFacts={facts.show}
								/>
							))}
						</TableBody>
					</Table>
				)}
				{nodes.length > 0 && (
					<p className="text-sm text-muted-foreground max-md:order-4 md:col-span-2">
						<span className="max-md:hidden">
							Tick up to three rows to chart them in 2.2. Pin a period by its
							header or by its bars. ⌘ or Ctrl adds a period, and Escape clears
							the pin. Click a value to see its filed facts.
						</span>
						<span className="md:hidden">
							{shows === "figures"
								? "Tick a row to chart it. Tap a period to pin it for the cards below, and tap it again to drop it. Tap a value to see its filed facts."
								: "Tick a row to chart it. Tap a bar to pin its period, and tap it again to drop it. Figures has larger period headers to tap."}
						</span>
					</p>
				)}
				{nodes.length > 0 && operatingIncomeProof !== null && (
					<OperatingIncomeNote
						cik={file.company.cik}
						accessionNumber={operatingIncomeProof}
					/>
				)}
				{hasDerived && (
					<p className="text-sm text-muted-foreground max-md:order-4 md:col-span-2">
						A dotted underline marks a figure that rests on a derived quarter.
						That quarter is the fiscal year or the year to date minus the
						quarters before it.
					</p>
				)}
				{facts.sheet}
			</CardContent>
		</Card>
	);
}

/** Says that the latest annual report has no operating income, with a link to it. The table above can still show the row for earlier years. On a phone an invisible layer makes the tap target 44 px tall. */
function OperatingIncomeNote({
	cik,
	accessionNumber,
}: {
	cik: string;
	accessionNumber: string;
}) {
	const url = edgarFilingIndexUrl(cik, accessionNumber);
	const report = "latest annual report";
	return (
		<p className="text-left text-sm text-muted-foreground max-md:order-4 md:col-span-2">
			Operating income: not reported in the{" "}
			{url === null ? (
				report
			) : (
				<a
					href={url}
					target="_blank"
					rel="noreferrer"
					className="relative text-primary underline underline-offset-4 max-md:inline-block max-md:after:absolute max-md:after:inset-x-0 max-md:after:-inset-y-3"
				>
					{report}
					<span aria-hidden="true">↗</span>
					<span className="sr-only">{` ${accessionNumber}, opens SEC EDGAR`}</span>
				</a>
			)}
			.
		</p>
	);
}

/**
 * On a phone in Figures, widens the column of line names in `head` so that
 * it ends where the first period in full view starts. The table opens
 * scrolled to the newest period, so without this a sliver of an older
 * period shows beside the names, cut at its left. The column keeps at least
 * the width that the stylesheet sets, unless no period fits beside that, as
 * on a narrow phone. Then the names give way to the newest period. Elsewhere
 * the stylesheet alone sets the width.
 */
function fitNames(
	head: HTMLTableRowElement,
	container: HTMLElement,
	shows: PhoneShows,
): void {
	const [names, ...rest] = [...head.cells];
	// Measure before the reset, so the layout never runs with the names at their stylesheet width.
	const widths = rest
		.map((cell) => cell.offsetWidth)
		.filter((width) => width > 0)
		.reverse();
	names.style.minWidth = "";
	names.style.maxWidth = "";
	if (shows !== "figures" || !window.matchMedia(PHONE_QUERY).matches) return;
	const room =
		container.clientWidth - Number.parseFloat(getComputedStyle(names).minWidth);
	let periods = 0;
	for (const width of widths) {
		if (periods + width > room) break;
		periods += width;
	}
	if (periods === 0 && widths.length > 0) periods = widths[0];
	if (periods === 0) return;
	names.style.minWidth = `${container.clientWidth - periods}px`;
	names.style.maxWidth = names.style.minWidth;
}

/**
 * Scrolls `container` to the end of the table, where the newest period sits.
 * From 768 px the newest period sits
 * beside the trend, which stays at the right edge. On a phone in Figures the
 * trend hides, so the newest period meets the right edge.
 */
function scrollToNewest(container: HTMLElement): void {
	container.scrollLeft = container.scrollWidth;
}

/**
 * The classes of an action button of the toolbar. From 768 px it is an
 * outline button beside the span chips. On a phone it is a quiet underlined
 * link under the table, in the text size of the hint below it, with a 44 px
 * tap target. That link is the outline button without its frame, so it keeps
 * the text colour of the toolbar.
 */
const TOOLBAR_ACTION =
	"btn-tactile max-md:h-11 max-md:border-transparent max-md:px-0 max-md:hover:bg-transparent max-md:text-sm max-md:underline max-md:underline-offset-4";

/**
 * One switch of the toolbar. On a phone it is a row of its own: a label at
 * the left and the switch across the rest, its items sharing the width, so
 * that three chips or four fill the same row. The items keep their height
 * from 768 px and take the text size of the line names. An invisible layer
 * centred on each item makes its tap target 44 px tall. From 768 px the
 * label hides, since only the span chips stay and they name themselves.
 */
function ToolbarRow({
	label,
	className,
	children,
}: {
	label: string;
	className?: string;
	children: React.ReactNode;
}) {
	return (
		<div
			className={cn(
				"flex items-center gap-3 max-md:[&_[data-slot=toggle-group-item]]:relative max-md:[&_[data-slot=toggle-group-item]]:flex-1 max-md:[&_[data-slot=toggle-group-item]]:text-sm max-md:[&_[data-slot=toggle-group-item]]:after:absolute max-md:[&_[data-slot=toggle-group-item]]:after:inset-x-0 max-md:[&_[data-slot=toggle-group-item]]:after:top-1/2 max-md:[&_[data-slot=toggle-group-item]]:after:h-11 max-md:[&_[data-slot=toggle-group-item]]:after:-translate-y-1/2 max-md:[&_[data-slot=toggle-group]]:flex-1",
				className,
			)}
		>
			{/* The switch carries its own accessible name, so the label is for the eye. */}
			<span
				aria-hidden="true"
				className="w-14 shrink-0 text-xs text-muted-foreground md:hidden"
			>
				{label}
			</span>
			{children}
		</div>
	);
}

/** The span chips of `view`. One chip is always pressed. */
function SpanChips({
	view,
	value,
	onChange,
}: {
	view: PeriodView;
	value: string;
	onChange: (span: string) => void;
}) {
	return (
		<ToggleGroup
			aria-label="Periods shown"
			variant="outline"
			size="sm"
			value={[value]}
			onValueChange={(next) => {
				if (next[0] !== undefined) onChange(next[0]);
			}}
		>
			{SPAN_OPTIONS[view].map(({ label, name }) => (
				<ToggleGroupItem key={label} value={label} aria-label={name}>
					{label}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);
}

/**
 * The "Figures | Trends" switch of a phone. From 768 px the table shows both,
 * so the switch hides.
 */
function PhoneShowsSwitch({
	value,
	onChange,
}: {
	value: PhoneShows;
	onChange: (shows: PhoneShows) => void;
}) {
	return (
		<ToggleGroup
			aria-label="Columns shown"
			variant="outline"
			size="sm"
			value={[value]}
			onValueChange={(next) => {
				if (next[0] === "figures" || next[0] === "trends") onChange(next[0]);
			}}
		>
			<ToggleGroupItem value="figures">Figures</ToggleGroupItem>
			<ToggleGroupItem value="trends">Trends</ToggleGroupItem>
		</ToggleGroup>
	);
}

const STRONG_KINDS = new Set(["subtotal", "key"]);

/**
 * The room of a closing parenthesis after a figure that is not below zero, so
 * that the digits of a column line up with the figures in parentheses.
 */
const CLOSING_ROOM = "after:inline-block after:w-[1ch] after:content-['']";

/** The same room after a period header, so the header lines up with its digits. */
const HEADER_ROOM = "mr-[1ch]";

/** The rule at the left of a pinned column. */
const PINNED_RULE = "shadow-[inset_2px_0_0_var(--primary)]";

/** How the table links to the other cards of the tab. */
export interface TableLink {
	/** The slot in card 2.2 of each ticked row that the table shows, by key. */
	readonly slots: ReadonlyMap<string, number>;
	readonly onTick: (key: string) => void;
	/** The end dates of the pinned periods. */
	readonly pins: readonly string[];
	readonly onPin: (end: string, additive: boolean) => void;
	/** The end date of the lit period, or `null`. */
	readonly lit: string | null;
	readonly onLight: (end: string | null) => void;
	/**
	 * The key of the row that another card lights, or `null`. The balance
	 * sheet lights that row, or the nearest row above it that shows.
	 */
	readonly litRow: string | null;
}

/**
 * The header of a period. A fiscal year or a quarter is a button that pins
 * its period: alone on a click, or added with ⌘ or Ctrl, or by touch. TTM
 * takes no pin, since its months overlap the fiscal years.
 */
function PeriodHead({
	column,
	link,
	className,
}: {
	column: StatementColumn;
	link: TableLink;
	className?: string;
}) {
	const pointer = React.useRef("mouse");
	const pinned = link.pins.includes(column.key);
	const text = (
		<>
			{column.label}
			<span className="block text-xs font-normal text-muted-foreground">
				{column.note}
			</span>
		</>
	);
	return (
		<TableHead
			scope="col"
			onMouseEnter={() => link.onLight(column.ttm ? null : column.key)}
			className={cn(
				"text-right font-monospace",
				column.ttm && "border-l",
				link.lit === column.key && "bg-accent",
				className,
			)}
		>
			{column.ttm ? (
				<span className={cn(HEADER_ROOM, "block")}>{text}</span>
			) : (
				<button
					type="button"
					aria-pressed={pinned}
					onPointerDown={(event) => {
						pointer.current = event.pointerType;
					}}
					onClick={(event) =>
						link.onPin(
							column.key,
							event.metaKey || event.ctrlKey || pointer.current === "touch",
						)
					}
					className={cn(
						HEADER_ROOM,
						"btn-tactile ml-auto block border-b-2 py-1 text-right font-medium max-md:min-h-11",
						pinned
							? "border-primary text-primary"
							: "border-transparent hover:border-border",
					)}
				>
					{text}
				</button>
			)}
		</TableHead>
	);
}

/**
 * The tick box of a row. A ticked row fills the box with the color of its
 * slot in card 2.2. While every slot is taken, an unticked box is
 * `aria-disabled` and fades.
 */
function TickBox({
	label,
	slot,
	full,
	onTick,
}: {
	label: string;
	/** The slot of the row in card 2.2, or `-1` when it is not ticked. */
	slot: number;
	/** `true` when three rows of the table take a slot. */
	full: boolean;
	onTick: () => void;
}) {
	const color = slot >= 0 ? seriesColor(slot) : undefined;
	const blocked = full && slot < 0;
	return (
		<button
			type="button"
			aria-pressed={slot >= 0}
			aria-label={`Chart ${label}`}
			aria-disabled={blocked}
			title={blocked ? "Untick a row to chart this one" : undefined}
			onClick={onTick}
			className={cn(
				"-my-2 flex size-6 shrink-0 items-center justify-center max-md:size-11",
				// .btn-tactile sits outside the Tailwind layers, so a blocked box leaves it off.
				blocked ? "cursor-not-allowed opacity-50" : "btn-tactile",
			)}
		>
			<span
				aria-hidden="true"
				className="size-3.5 rounded-[3px] border border-muted-foreground"
				style={
					color === undefined
						? undefined
						: { background: color, borderColor: color }
				}
			/>
		</button>
	);
}

/**
 * One row of the table. A total with lines under it carries a chevron that
 * opens or closes them. A row is zebra-striped, and a key total draws a rule
 * above itself.
 */
function StatementTreeRow({
	node,
	open,
	onToggle,
	columns,
	trend,
	phone,
	unit,
	link,
	onFacts,
}: {
	node: TreeNode;
	open: boolean;
	onToggle: () => void;
	columns: readonly StatementColumn[];
	trend: readonly StatementColumn[];
	phone: ReturnType<typeof phoneColumns>;
	unit: TableUnit;
	link: TableLink;
	/** Opens the filed facts of the row `key` in the column with the key `end`. */
	onFacts: (key: string, end: string) => void;
}) {
	const strong = STRONG_KINDS.has(node.kind);
	const muted = node.kind === "margin";
	const slot = link.slots.get(node.key) ?? -1;
	const onTable = new Set(columns.map(({ key }) => key));
	return (
		<TableRow
			className={cn(
				"even:bg-stripe max-md:h-11",
				link.litRow === node.key && "bg-accent even:bg-accent",
				node.kind === "key" && "border-t border-t-foreground",
				muted && "text-muted-foreground",
				strong && "font-medium",
				node.kind === "freeCashFlow" && "font-semibold",
			)}
		>
			<TableHead
				scope="row"
				aria-label={node.label}
				className={cn(
					phone.name,
					"font-normal",
					strong && "font-medium",
					node.kind === "freeCashFlow" && "font-semibold",
				)}
			>
				<span
					className={cn("flex items-center gap-1 max-md:gap-0", INDENT)}
					style={{ "--depth": node.depth } as React.CSSProperties}
				>
					{isChartable(node.kind) ? (
						<TickBox
							label={node.label}
							slot={slot}
							full={link.slots.size >= TICK_SLOTS}
							onTick={() => link.onTick(node.key)}
						/>
					) : (
						<span aria-hidden="true" className="w-6 shrink-0 max-md:w-11" />
					)}
					{node.children.length > 0 ? (
						<button
							type="button"
							aria-expanded={open}
							aria-label={`${open ? "Collapse" : "Expand"} ${node.label}`}
							onClick={onToggle}
							className="btn-tactile -my-2 flex size-8 shrink-0 items-center justify-center rounded-sm hover:bg-accent max-md:size-11"
						>
							<ChevronRightIcon
								aria-hidden="true"
								className={cn(
									"size-4 transition-transform",
									open && "rotate-90",
								)}
							/>
						</button>
					) : (
						<span aria-hidden="true" className="w-8 shrink-0 max-md:w-11" />
					)}
					{node.label}
				</span>
			</TableHead>
			{columns.map((column) => {
				const value = node.value(column.read);
				const text = value === null ? null : cellText(node.kind, value, unit);
				const opens = value !== null;
				const openFacts = () => {
					if (!selectsText()) onFacts(node.key, column.key);
				};
				return (
					<TableCell
						key={column.key}
						// The "Facts" button is the keyboard path to the same view.
						onClick={opens ? openFacts : undefined}
						onMouseEnter={() => link.onLight(column.ttm ? null : column.key)}
						className={cn(
							"text-right font-monospace",
							!text?.endsWith(")") && CLOSING_ROOM,
							column.ttm && "border-l",
							link.lit === column.key && "bg-accent",
							link.pins.includes(column.key) && PINNED_RULE,
							opens && "cursor-pointer",
							phone.period,
						)}
					>
						<StatementCellText text={text} derived={isDerived(node, column)} />
					</TableCell>
				);
			})}
			<TableCell className={cn(phone.trend, "pl-6")}>
				{phone.spoken && (
					<span className={phone.spoken}>
						{spokenFigures(node, columns, unit)}
					</span>
				)}
				<Trend
					periods={trend.map((column) => ({
						key: column.key,
						value: node.value(column.read),
						shown: onTable.has(column.key),
					}))}
					link={link}
				/>
			</TableCell>
		</TableRow>
	);
}

/**
 * Each column and the figure of `node` in it, as a screen reader hears them,
 * for example "FY2025 281.7, FY2026 331.8, TTM 346.4".
 */
function spokenFigures(
	node: TreeNode,
	columns: readonly StatementColumn[],
	unit: TableUnit,
): string {
	return columns
		.map((column) => {
			const value = node.value(column.read);
			const text = value === null ? null : cellText(node.kind, value, unit);
			return `${column.label} ${spokenCell(text, isDerived(node, column))}`;
		})
		.join(", ");
}

/**
 * The text of a cell. A figure in parentheses stays visible, and a screen
 * reader hears "minus" instead, since it does not speak the parentheses.
 */
function StatementCellText({
	text,
	derived,
}: {
	text: string | null;
	derived: boolean;
}) {
	if (text === null) return <DataCellText cell={{ kind: "missing" }} />;
	const cell = { kind: "value", text, derived } as const;
	if (!text.endsWith(")")) return <DataCellText cell={cell} />;
	return (
		<>
			<span aria-hidden="true">
				<DataCellText cell={cell} />
			</span>
			<span className="sr-only">{spokenCell(text, derived)}</span>
		</>
	);
}

/** The trend shows the latest 13 fiscal years or the latest 12 quarters. */
const TREND_PERIODS: Readonly<Record<PeriodView, number>> = {
	annual: 13,
	quarterly: 12,
};

const TREND_WIDTH = 120;
const TREND_HEIGHT = 24;

/** The opacity of the other bars of a trend while a period is lit. */
const TREND_FADED = 0.4;

/**
 * The trend of a row: one `chart-1` bar per period, oldest first. A bar of a
 * negative value hangs below the middle. While a period is lit, by a bar, a
 * header, a cell, or card 2.2, the other bars fade. The bar of a period that
 * the table shows acts like its header: the pointer lights the period, a
 * click pins it, and ⌘, Ctrl, or touch adds it. A pinned bar of the table
 * turns `primary`. A period outside the span has no column or chart point,
 * so its bar takes no click and stays `chart-1`, and the pointer on it lights
 * no period. A screen reader skips the trend, and the keyboard skips it too,
 * since the period headers pin the same periods. On a phone in Trends the
 * headers hide, and Figures brings them back. There the trend cell speaks
 * the figures of the row instead.
 */
function Trend({
	periods,
	link,
}: {
	periods: readonly { key: string; value: number | null; shown: boolean }[];
	link: TableLink;
}) {
	const pointer = React.useRef("mouse");
	const largest = Math.max(
		...periods.map(({ value }) => Math.abs(value ?? 0)),
		0,
	);
	if (largest === 0) return null;
	const negative = periods.some(({ value }) => value !== null && value < 0);
	const zero = negative ? TREND_HEIGHT / 2 : TREND_HEIGHT;
	const scale = zero / largest;
	const step = TREND_WIDTH / periods.length;
	const lit = periods.some(({ key }) => key === link.lit) ? link.lit : null;
	return (
		<svg
			aria-hidden="true"
			data-part="trend"
			width={TREND_WIDTH}
			height={TREND_HEIGHT}
			viewBox={`0 0 ${TREND_WIDTH} ${TREND_HEIGHT}`}
			// A phone draws the trend 96 px wide, so that it fits beside the line
			// names. Deviation from the 44 px tap target of AGENTS.md: 13 bars in
			// 96 px give about 7 px each. Figures keeps the 44 px period headers.
			className="ml-auto block max-md:h-auto max-md:w-24"
			onPointerDown={(event) => {
				pointer.current = event.pointerType;
			}}
		>
			{periods.map(({ key, value, shown }, index) => {
				const height =
					value === null ? 0 : Math.max(Math.abs(value) * scale, 1);
				return (
					// biome-ignore lint/a11y/noStaticElementInteractions: the period headers are the keyboard path to the same pins.
					<g
						key={key}
						data-period={key}
						opacity={lit !== null && key !== lit ? TREND_FADED : 1}
						className={shown ? "cursor-pointer" : undefined}
						onMouseEnter={() => link.onLight(shown ? key : null)}
						onClick={
							shown
								? (event) =>
										link.onPin(
											key,
											event.metaKey ||
												event.ctrlKey ||
												pointer.current === "touch",
										)
								: undefined
						}
					>
						<rect
							data-part={shown ? "trend-hit" : "trend-gap"}
							x={index * step}
							width={step}
							height={TREND_HEIGHT}
							className="fill-transparent"
						/>
						<rect
							data-part="trend-bar"
							x={index * step + step * 0.1}
							width={Math.max(step * 0.8, 1)}
							y={(value ?? 0) >= 0 ? zero - height : zero}
							height={height}
							rx={1}
							className={
								shown && link.pins.includes(key)
									? "fill-primary"
									: "fill-chart-1"
							}
						/>
					</g>
				);
			})}
		</svg>
	);
}
