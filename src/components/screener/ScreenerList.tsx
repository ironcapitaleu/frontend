import { ArrowDown, ArrowUp } from "lucide-react";
import { useMemo } from "react";
import type * as React from "react";

import { BrandLoader } from "@/components/ui/brand-loader";
import type { ScreenerRow } from "@/lib/screener/source";
import { cn } from "@/lib/utils";

import { MISSING, MISSING_INK } from "./format";
import {
	type FilterState,
	comparableValue,
	median,
	type SortConfig,
	type SortField,
} from "./screener.logic";
import { listColumns, sortedName } from "./screenerResults.logic";
import { LATE_FADE_IN } from "./ScreenerTable";
import {
	cellInk,
	cellText,
	companyNote,
	headerName,
	type NumberColumn,
} from "./ScreenerTable.logic";

/** The four figures share one grid, so they stand under their heads. */
const FIGURES = "grid grid-cols-4 gap-x-1 px-2 text-right";

/** Props for {@link ScreenerList}. */
interface ScreenerListProps
	extends Omit<React.ComponentProps<"div">, "onSelect" | "children"> {
	/** The rows to show, already filtered and sorted. */
	rows: readonly ScreenerRow[];
	/** Every row that matches, for the medians. It can hold more rows than `rows`. */
	matched: readonly ScreenerRow[];
	/** The filters in force. The figures they set come first. */
	filters: FilterState;
	/** The active sort. */
	sortConfig: SortConfig;
	/** Called when the reader presses a column head. */
	onSort: (field: SortField) => void;
	/** The CIK of the row whose preview is open, if any. */
	selectedCik?: string | null;
	/** Called with a row's CIK when the reader selects the row. */
	onSelect: (cik: string) => void;
	/** Whether the rows are still loading. The brand loader then stands below the heads. */
	loading?: boolean;
	/** What shows when `rows` is empty. It defaults to one line. */
	noMatches?: React.ReactNode;
}

/**
 * The screener's results on a phone. Each entry holds the company name, the
 * ticker, the note of `companyNote`, and four figures under one row of
 * column heads. `listColumns` picks the four. The figures take the inks of
 * the table, and a missing value reads as a dimmed `—`.
 *
 * Each head sorts by its figure, and "Company" sorts by name. A second press
 * reverses the order. The heads of the figures stay in view while the page
 * scrolls. Below them, one row holds the medians over `matched`.
 *
 * A tap anywhere on an entry selects it. The entry whose preview is open
 * carries a thin accent mark on its left edge.
 */
function ScreenerList({
	rows,
	matched,
	filters,
	sortConfig,
	onSort,
	selectedCik = null,
	onSelect,
	loading = false,
	noMatches = "No company meets every filter.",
	className,
	...props
}: ScreenerListProps) {
	const columns = useMemo(
		() => listColumns(filters, sortConfig),
		[filters, sortConfig],
	);
	const medians = useMemo(
		() =>
			columns.map(({ field }) =>
				median(matched.map((row) => comparableValue(row, field))),
			),
		[columns, matched],
	);

	return (
		<div
			data-slot="screener-list"
			aria-busy={loading || undefined}
			className={className}
			{...props}
		>
			<div className="border-t-2 border-foreground px-2">
				<SortButton
					label="Company"
					name="Company"
					field="name"
					sortConfig={sortConfig}
					onSort={onSort}
				/>
			</div>
			<div
				className={cn(
					FIGURES,
					"sticky top-0 z-10 border-b border-foreground bg-background",
				)}
			>
				{columns.map((column) => (
					<SortButton
						key={column.field}
						label={column.short}
						name={headerName(column)}
						field={column.field}
						sortConfig={sortConfig}
						onSort={onSort}
						className="justify-end text-right"
					/>
				))}
			</div>
			{loading ? (
				<div className="flex min-h-screen items-start justify-center py-16">
					<BrandLoader label="Loading companies" className={LATE_FADE_IN} />
				</div>
			) : rows.length === 0 ? (
				<div className="py-10">{noMatches}</div>
			) : (
				<>
					<div className="border-b border-border py-2 text-muted-foreground">
						<p className="px-2 text-left text-sm">Median of these companies</p>
						<div className={cn(FIGURES, "font-monospace text-xs")}>
							{columns.map((column, index) => {
								const value = medians[index];
								return (
									<span
										key={column.field}
										className={cn(
											"wrap-anywhere",
											value === null && MISSING_INK,
										)}
									>
										<span className="sr-only">{column.label} </span>
										{value === null ? MISSING : column.format(value)}
									</span>
								);
							})}
						</div>
					</div>
					<ul aria-label="Companies">
						{rows.map((row) => (
							<Entry
								key={row.cik}
								row={row}
								columns={columns}
								selected={row.cik === selectedCik}
								onSelect={onSelect}
							/>
						))}
					</ul>
				</>
			)}
		</div>
	);
}

/** A column head: a button that sorts, with an arrow while its column does. */
function SortButton({
	label,
	name,
	field,
	sortConfig,
	onSort,
	className,
}: {
	label: string;
	/** The accessible name. It gains the direction while the column sorts. */
	name: string;
	field: SortField;
	sortConfig: SortConfig;
	onSort: (field: SortField) => void;
	className?: string;
}) {
	const isSorted = sortConfig.field === field;
	const Arrow = sortConfig.direction === "asc" ? ArrowUp : ArrowDown;
	return (
		<button
			type="button"
			aria-label={isSorted ? sortedName(name, sortConfig) : name}
			onClick={() => onSort(field)}
			className={cn(
				"btn-tactile inline-flex h-11 min-w-11 cursor-pointer items-center gap-0.5 rounded-sm text-xs leading-tight font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
				isSorted ? "text-foreground" : "text-muted-foreground",
				className,
			)}
		>
			{label}
			{isSorted ? (
				<Arrow className="size-3 shrink-0" aria-hidden="true" />
			) : null}
		</button>
	);
}

/** One company of the list. */
function Entry({
	row,
	columns,
	selected,
	onSelect,
}: {
	row: ScreenerRow;
	columns: readonly NumberColumn[];
	selected: boolean;
	onSelect: (cik: string) => void;
}) {
	const note = companyNote(row);
	return (
		<li
			data-state={selected ? "selected" : undefined}
			className="relative flex flex-col gap-1 border-b border-border py-2.5 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 has-focus-visible:ring-inset data-[state=selected]:bg-accent data-[state=selected]:shadow-[inset_2px_0_0_var(--color-primary)]"
		>
			<button
				type="button"
				aria-haspopup="dialog"
				onClick={() => onSelect(row.cik)}
				// The pseudo-element spreads over the entry, so a tap on a figure counts too.
				className="flex w-full scroll-mt-16 cursor-pointer items-baseline gap-2 px-2 text-left outline-none after:absolute after:inset-0"
			>
				<span className="min-w-0 flex-1 truncate text-base font-medium">
					{row.name}
				</span>
				{[note, row.ticker].map((text) =>
					text === null ? null : (
						<span
							key={text}
							className="shrink-0 font-monospace text-xs text-muted-foreground"
						>
							{text}
						</span>
					),
				)}
			</button>
			<dl className={cn(FIGURES, "font-monospace text-xs")}>
				{columns.map((column) => (
					<div key={column.field}>
						<dt className="sr-only">{column.label}</dt>
						{/* A margin such as `−1114166.7%` breaks, so it never runs into the next figure. */}
						<dd className={cn("wrap-anywhere", cellInk(column, row))}>
							{cellText(column, row)}
						</dd>
					</div>
				))}
			</dl>
		</li>
	);
}

export { ScreenerList, type ScreenerListProps };
