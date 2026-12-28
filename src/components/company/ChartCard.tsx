import * as React from "react";

import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { SeriesFocusProvider, useSeriesFocus } from "@/components/ui/chart";
import { HelpToggle } from "@/components/ui/help-toggle";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { MISSING, MISSING_INK } from "../screener/format";
import { TALL_BUTTON } from "./cardControls";
import { FIXED_ROW_FILL_COLUMN, WRAPPED_ROW_LABEL } from "./format";
import { hasValue } from "./periodChart";

/** One period of a chart, such as a fiscal year or a quarter. */
export interface ChartPeriod {
	/** The label on the axis and in the table, such as `FY2025` or `Q3 FY2025`. */
	readonly label: string;
	/** The last day of the period as an ISO date, such as `2025-09-27`. It sets the order and the place on the axis, so no two periods of a chart share it. */
	readonly end: string;
	/** The text that the tooltip shows after the label, such as `After Sep 2031`. Left out, the tooltip counts the months back from `end`. */
	readonly detail?: string;
}

/** The value of one series in one period. */
export interface ChartPoint {
	/** The value, or `null` for a missing value. A missing value never reads as 0. */
	readonly value: number | null;
	/** `true` when the value is derived, such as a fourth quarter computed as the full year minus the first three quarters. */
	readonly derived?: boolean;
	/** A second figure that the tooltip shows after the value, such as `−553M shares`. */
	readonly detail?: string;
}

/** One series of a chart, such as revenue. */
export interface ChartSeries {
	/** A key that is unique in the chart. */
	readonly key: string;
	/** The name in the legend and in the first column of the table. */
	readonly name: string;
	/** One point per period. `points[i]` is the value for `periods[i]`. */
	readonly points: readonly ChartPoint[];
	/** Writes a value in the unit of the series, such as `$212.0B` or `8.3%`. */
	readonly format: (value: number) => string;
}

/** The periods and the series of a chart. The chart draws them, and the "Data" table lists them. */
export interface ChartSeriesProps {
	/** The periods in any order. The chart draws them oldest first. */
	readonly periods: readonly ChartPeriod[];
	/** The series in the order of the legend. */
	readonly series: readonly ChartSeries[];
}

/** One cell of the "Data" table: a missing value or a written value. */
export type DataCell =
	| { readonly kind: "missing" }
	| {
			readonly kind: "value";
			readonly text: string;
			readonly derived: boolean;
	  };

/** One row of the "Data" table: a series with one cell per period. */
export interface DataRow {
	readonly key: string;
	readonly name: string;
	readonly cells: readonly DataCell[];
}

/** The "Data" table of a chart: the periods newest first and one row per series. */
export interface DataTable {
	readonly periods: readonly ChartPeriod[];
	readonly rows: readonly DataRow[];
}

/** The data of a card that brings its own `table`. */
const NO_DATA: ChartSeriesProps = { periods: [], series: [] };

/** The order of the periods in the "Data" table, by their end date. */
export type TableOrder = "newestFirst" | "oldestFirst";

/** What the "Data" button shows: the table of the periods and series, or a table that the card brings. */
type ChartCardTable =
	| {
			/** The periods and the series that the chart draws. The "Data" table lists them. */
			data: ChartSeriesProps;
			table?: undefined;
	  }
	| {
			data?: undefined;
			/** The table of a chart with no periods, such as a flow. `null` hides the "Data" button. */
			table: React.ReactElement | null;
	  };

/** Props for {@link ChartCard}. */
export type ChartCardProps = ChartCardBaseProps & ChartCardTable;

interface ChartCardBaseProps
	extends Omit<React.ComponentProps<"div">, "title"> {
	/** The number of the card, such as `1.7`. A card off the company page leaves it out. */
	number?: string;
	/** The title without its number, such as `Research and Development`. */
	title: string;
	/** The muted line under the title. It names the periods and the unit. */
	caption: React.ReactNode;
	/** A muted line under the chart and the table, such as the stock splits behind the values, or why the card has none. */
	note?: React.ReactNode;
	/** The chart that the card shows until the reader presses "Data". */
	chart: React.ReactNode;
	/**
	 * The order of the periods in the "Data" table. `newestFirst` is the
	 * default. `oldestFirst` lists them in the order of the chart, such as the
	 * buckets of a debt maturity ladder, nearest first.
	 */
	tableOrder?: TableOrder;
	/** Controls after the "Data" button, such as the "Sources" chip. */
	actions?: React.ReactNode;
	/** Controls before the "Data" button, such as "Save as image". On a narrow card they take a line below the button. */
	leadingActions?: React.ReactNode;
	/** What the card counts, in a few sentences. A "?" after the title opens it under the caption. */
	explainer?: React.ReactNode;
	/** Figures above the chart and the table, such as the sums that the chart adds up to. */
	lead?: React.ReactNode;
	/** `true` when the card shows its table. Leave it out and the card keeps the choice itself. */
	showsTable?: boolean;
	/** Called with the new choice when the reader presses the button. */
	onShowsTableChange?: (showsTable: boolean) => void;
	/**
	 * The keys of the focused series. Leave it and `onFocusChange` out, and the
	 * card follows the focus of an outer `SeriesFocusProvider`, or keeps the
	 * focus itself when no provider holds one.
	 */
	focus?: readonly string[];
	/**
	 * Called with the new focus when the reader changes it in the legend. With
	 * it, the card keeps its own focus and leaves an outer `SeriesFocusProvider`.
	 */
	onFocusChange?: (focus: string[]) => void;
}

/**
 * The card of a chart (DESIGN.md §3 "Charts" and §8 "Shared Layout"). The 2 px
 * rule opens it, and the serif title and the muted caption follow. The "Data"
 * button at the right of the title swaps the chart for a table of the same
 * values, and then reads "Chart". A muted `note` under the chart or the table
 * names what the values rest on, such as a stock split, or why the card has
 * none. The table has one row
 * per series and one column per period, newest first unless `tableOrder`
 * says otherwise. A missing value is a dimmed `—`, and a
 * derived value takes a dotted underline. The card holds the focus of the
 * legend (DESIGN.md §3 "Focus") for its chart and its table, where the rows of
 * a faded series take `muted-foreground`. The card keeps the choice while it
 * stays mounted. A page that unmounts its cards, such as on a tab switch, holds
 * the choice in `showsTable` so that it lasts until the page reloads. A card
 * with an `explainer` puts a "?" after its title, and the "?" opens the text
 * under the caption. A chart with no periods brings its own `table`. A `lead`
 * sits above the chart and the table alike.
 */
export function ChartCard({
	number,
	title,
	caption,
	note,
	chart,
	data = NO_DATA,
	table,
	tableOrder = "newestFirst",
	actions,
	leadingActions,
	explainer,
	lead,
	showsTable: controlledShowsTable,
	onShowsTableChange,
	focus,
	onFocusChange,
	className,
	...props
}: ChartCardProps) {
	const titleId = React.useId();
	const contentId = React.useId();
	const [ownShowsTable, setOwnShowsTable] = React.useState(false);
	const showsTable = table !== null && (controlledShowsTable ?? ownShowsTable);
	const toggle = () => {
		setOwnShowsTable(!showsTable);
		onShowsTableChange?.(!showsTable);
	};

	return (
		<Card
			role="region"
			aria-labelledby={titleId}
			className={className}
			{...props}
		>
			<CardHeader>
				<CardIntro
					titleId={titleId}
					number={number}
					title={title}
					caption={caption}
					explainer={explainer}
				/>
				<CardAction
					className={cn(
						"flex items-center gap-2",
						// On a narrow card the extra controls take a line below, so the title keeps its room.
						// "3.2 Operating Income by Business Line" and three buttons need 551 px on one line.
						leadingActions &&
							"@max-[560px]/card-header:max-w-36 @max-[560px]/card-header:flex-wrap-reverse @max-[560px]/card-header:justify-end",
					)}
				>
					{leadingActions}
					{table !== null && (
						<Button
							variant={showsTable ? "inverted" : "outline"}
							size="sm"
							className={cn("btn-tactile print:hidden", TALL_BUTTON)}
							aria-pressed={showsTable}
							aria-controls={contentId}
							onClick={toggle}
						>
							{showsTable ? "Chart" : "Data"}
						</Button>
					)}
					{actions}
				</CardAction>
			</CardHeader>
			<CardContent id={contentId}>
				{lead}
				<SeriesFocusProvider
					keys={data.series.filter(hasValue).map(({ key }) => key)}
					focus={focus}
					onFocusChange={onFocusChange}
				>
					{!showsTable
						? chart
						: (table ?? (
								<ChartDataTable
									table={toDataTable(data, tableOrder)}
									labelledBy={titleId}
								/>
							))}
				</SeriesFocusProvider>
			</CardContent>
			<CardNote note={note} />
		</Card>
	);
}

/**
 * The numbered title and the caption of a card, inside its `CardHeader`. With an `explainer`, a "?" follows the title,
 * and it opens the text under the caption (DESIGN.md §8 "Shared Layout", region 4).
 */
export function CardIntro({
	titleId,
	number,
	title,
	caption,
	explainer,
}: {
	/** The ID of the heading. The card names itself by it. */
	titleId: string;
	number?: string;
	title: string;
	caption: React.ReactNode;
	explainer?: React.ReactNode;
}) {
	const explainerId = React.useId();
	const [explains, setExplains] = React.useState(false);
	const heading = <CardHeading id={titleId} number={number} title={title} />;
	if (!explainer) {
		return (
			<>
				{heading}
				<CardDescription>{caption}</CardDescription>
			</>
		);
	}
	return (
		<>
			<div className="flex items-center gap-2">
				{heading}
				<HelpToggle
					open={explains}
					className="print:hidden"
					aria-label={`What ${title} shows`}
					aria-controls={explainerId}
					onClick={() => setExplains(!explains)}
				/>
			</div>
			<CardDescription>{caption}</CardDescription>
			<div
				id={explainerId}
				className={cn(
					"-mt-1 grid transition-[grid-template-rows] duration-200 ease-out",
					explains ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
				)}
			>
				<div className="overflow-hidden" inert={!explains}>
					<div className="mt-3 max-w-[65ch] rounded-lg border border-border bg-accent px-3.5 py-3 text-sm text-foreground">
						{explainer}
					</div>
				</div>
			</div>
		</>
	);
}

/**
 * The numbered serif title of a company card, such as `3.3 Latest Fiscal Year
 * by Segment` (DESIGN.md §8 "Shared Layout").
 */
export function CardHeading({
	id,
	number,
	title,
}: {
	/** The id that the region of the card names itself by. */
	id: string;
	/** The card number, such as `4.3`. With no number, the title stands alone. */
	number?: string;
	/** The title without its number. */
	title: string;
}) {
	return (
		<CardTitle>
			<h2 id={id} className="font-serif text-xl font-normal">
				{number ? `${number} ${title}` : title}
			</h2>
		</CardTitle>
	);
}

/**
 * Builds the "Data" table of a chart. The periods run in the order of
 * `tableOrder`, newest first unless given, by their end date. Each series
 * gives one row, in the order of the legend. A point that is `null` or absent
 * gives a missing cell.
 */
export function toDataTable(
	{ periods, series }: ChartSeriesProps,
	tableOrder: TableOrder = "newestFirst",
): DataTable {
	const sign = tableOrder === "newestFirst" ? -1 : 1;
	const order = periods
		.map((period, index) => ({ period, index }))
		.sort((a, b) => sign * a.period.end.localeCompare(b.period.end));
	return {
		periods: order.map(({ period }) => period),
		rows: series.map(({ key, name, points, format }) => ({
			key,
			name,
			cells: order.map(({ index }) => toDataCell(points[index], format)),
		})),
	};
}

function toDataCell(
	point: ChartPoint | undefined,
	format: (value: number) => string,
): DataCell {
	if (point === undefined || point.value === null) return { kind: "missing" };
	return {
		kind: "value",
		text: format(point.value),
		derived: point.derived === true,
	};
}

function ChartDataTable({
	table,
	labelledBy,
}: {
	table: DataTable;
	labelledBy: string;
}) {
	const focus = useSeriesFocus(table.rows.map(({ key }) => key));
	// A card that holds its own focus leaves out a series with no value, so the
	// focus does not know its key. Its row fades while a focus holds, unless the
	// focus or the preview of an outer provider names it.
	const fades = ({ key, cells }: DataRow) =>
		focus.isFaded(key) ||
		(focus.focus.length > 0 &&
			!focus.focus.includes(key) &&
			focus.preview !== key &&
			cells.every(({ kind }) => kind === "missing"));
	return (
		<Table aria-labelledby={labelledBy}>
			<TableHeader>
				<TableRow>
					<TableHead scope="col" className={FIXED_ROW_FILL_COLUMN}>
						<span className="sr-only">Series</span>
					</TableHead>
					{table.periods.map((period) => (
						<TableHead
							key={period.end}
							scope="col"
							className="text-right font-monospace"
						>
							{period.label}
						</TableHead>
					))}
				</TableRow>
			</TableHeader>
			<TableBody>
				{table.rows.map((row) => (
					<TableRow
						key={row.key}
						data-faded={fades(row) || undefined}
						className={cn(fades(row) && "text-muted-foreground")}
					>
						<TableHead
							scope="row"
							className={cn(
								FIXED_ROW_FILL_COLUMN,
								"font-normal",
								fades(row) && "text-muted-foreground",
							)}
						>
							<span className={WRAPPED_ROW_LABEL}>{row.name}</span>
						</TableHead>
						{row.cells.map((cell, index) => (
							<TableCell
								key={table.periods[index].end}
								className="text-right font-monospace"
							>
								<DataCellText cell={cell} />
							</TableCell>
						))}
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}

/**
 * Writes one cell of a table of figures. A missing value is a dimmed `—`,
 * and a derived value takes a dotted underline. A screen reader hears "no
 * value" or ", derived".
 */
export function DataCellText({ cell }: { cell: DataCell }) {
	if (cell.kind === "missing") {
		return (
			<>
				<span aria-hidden="true" className={MISSING_INK}>
					{MISSING}
				</span>
				<span className="sr-only">no value</span>
			</>
		);
	}
	if (!cell.derived) return cell.text;
	return (
		<>
			<span className="underline decoration-dotted underline-offset-4">
				{cell.text}
			</span>
			<span className="sr-only">, derived</span>
		</>
	);
}

/**
 * The muted line under the content of a card, such as the stock splits behind
 * its values, or why it has none.
 */
export function CardNote({ note }: { note?: React.ReactNode }) {
	if (!note) return null;
	return (
		<p data-slot="chart-note" className="text-xs text-muted-foreground">
			{note}
		</p>
	);
}
