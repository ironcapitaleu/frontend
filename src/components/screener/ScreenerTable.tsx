import { memo, useEffect, useMemo, useRef, useState } from "react";
import type * as React from "react";

import { BrandLoader } from "@/components/ui/brand-loader";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	TableSortHead,
} from "@/components/ui/table";
import { useMinWidth } from "@/hooks/useMinWidth";
import type { ScreenerRow } from "@/lib/screener/source";
import { selectsText } from "@/lib/selectsText";
import { cn } from "@/lib/utils";

import { ColumnDistribution } from "./ColumnDistribution";
import {
	DEFAULT_COLUMNS,
	cellInk,
	cellText,
	companyNote,
	headerName,
	type NumberColumn,
	tableWidths,
} from "./ScreenerTable.logic";
import { MISSING, MISSING_INK } from "./format";
import {
	comparableValue,
	type FilterState,
	median,
	type NumericRowField,
	type Range,
	type SortConfig,
	type SortField,
} from "./screener.logic";

/** Shows the loader only after 300 ms, so a fast load shows no flash of it. */
const LATE_FADE_IN =
	"animate-in fade-in-0 fill-mode-both delay-300 duration-300";

/**
 * The company cells stay at the left edge. A border of a collapsed table does
 * not move with a sticky cell, so a pseudo-element draws the hairline while the
 * table scrolls sideways.
 */
const COMPANY_CELL =
	"sticky left-0 z-10 bg-inherit px-3 group-data-[scrolls]/screener-table:after:absolute group-data-[scrolls]/screener-table:after:inset-y-0 group-data-[scrolls]/screener-table:after:right-0 group-data-[scrolls]/screener-table:after:w-px group-data-[scrolls]/screener-table:after:bg-border";

interface ScreenerTableProps
	extends Omit<React.ComponentProps<"div">, "onSelect" | "children"> {
	/** The rows to show, already filtered and sorted. */
	rows: readonly ScreenerRow[];
	/** Every row that matches, for the medians and the ink of the distributions. It can hold more rows than `rows`. */
	matched: readonly ScreenerRow[];
	/** The companies that the screener shows before any filter, for the grey bars of the distributions. */
	companies: readonly ScreenerRow[];
	/** The number columns to show, from left to right. */
	columns?: readonly NumberColumn[];
	/** The filters in force. */
	filters: FilterState;
	/** Called with the new range of a column. Two open ends remove its filter. */
	onRangeChange: (field: NumericRowField, range: Range) => void;
	/** The active sort. */
	sortConfig: SortConfig;
	/** Called when the reader activates a column header. */
	onSort: (field: SortField) => void;
	/** The CIK of the row whose preview is open, if any. */
	selectedCik?: string | null;
	/** Called with a row's CIK when the reader selects the row. */
	onSelect: (cik: string) => void;
	/** Whether the rows are still loading. The body then shows the brand loader. */
	loading?: boolean;
	/** What the body shows when `rows` is empty. It defaults to one line. */
	noMatches?: React.ReactNode;
}

/**
 * The screener's results table, one line per company. It shows the number
 * columns of `columns`. A column that joins scrolls into view. The company cell
 * shows the ticker in mono, the name, and a note if the company reports in
 * another currency or stopped filing. Numbers are right-aligned in mono, and a
 * missing value reads as a dimmed `—`. Revenue growth and free cash flow take `positive` or `negative` by
 * sign. Every other figure keeps the `foreground` ink.
 *
 * Each number column holds its distribution under its name, and a drag across
 * the bars sets the range of the column. A pointer on a row marks the value of
 * that company in each distribution.
 *
 * Under the column heads, one row holds the median of each column over
 * `matched`, in `muted-foreground` with no color by sign. A median of money
 * covers the companies in US dollars. The company column
 * stays in view while the table scrolls sideways. If every column fits, the
 * header and the medians stay in view while the page scrolls.
 *
 * Each header sorts its column and carries `aria-sort`. A sorted number
 * column takes a 40% `accent` tint, except on the selected row. The company
 * column takes no tint, because its opaque fill covers the figures that scroll
 * under it. A row is selected by a click anywhere on it, or with Enter on the
 * company button. The selected row carries a thin accent mark on its left
 * edge. While `loading` is set, the table is busy and its body shows the brand
 * loader.
 */
function ScreenerTable({
	rows,
	matched,
	companies,
	columns = DEFAULT_COLUMNS,
	filters,
	onRangeChange,
	sortConfig,
	onSort,
	selectedCik = null,
	onSelect,
	loading = false,
	noMatches = "No company meets every filter.",
	className,
	...props
}: ScreenerTableProps) {
	const [pointedCik, setPointedCik] = useState<string | null>(null);
	const pointed = rows.find((row) => row.cik === pointedCik) ?? null;
	const medians = useMemo(
		() =>
			columns.map((column) => ({
				column,
				value: median(matched.map((row) => comparableValue(row, column.field))),
			})),
		[columns, matched],
	);
	const widths = tableWidths(columns.length);
	const isScreenWide = useMinWidth(widths.screen);
	const fits = isScreenWide && widths.fitsPage;
	const headRow = useRef<HTMLTableRowElement>(null);
	const columnsBefore = useRef(columns);
	useEffect(() => {
		const joined = columns.findIndex(
			(column) => !columnsBefore.current.includes(column),
		);
		columnsBefore.current = columns;
		if (joined === -1) return;
		// The company column stands first.
		headRow.current?.cells[joined + 1]?.scrollIntoView({
			block: "nearest",
			inline: "nearest",
			behavior: "instant",
		});
	}, [columns]);

	return (
		<div
			data-slot="screener-table"
			data-scrolls={fits ? undefined : ""}
			className={cn("group/screener-table", className)}
			{...props}
		>
			<Table
				aria-busy={loading || undefined}
				containerClassName={fits ? "overflow-visible" : undefined}
				className="table-fixed"
				style={{ minWidth: widths.table }}
			>
				<colgroup>
					{/* The company takes what the numbers leave. */}
					<col />
					{columns.map((column) => (
						<col
							key={column.field}
							style={{ width: `${widths.numberShare}%` }}
						/>
					))}
				</colgroup>
				{/* A sticky header drops the borders of a collapsed table, so shadows draw its rules. */}
				<TableHeader className="sticky top-0 z-20 border-0 [&>tr:first-child>th]:shadow-[inset_0_2px_0_var(--color-foreground),inset_0_-1px_0_var(--color-foreground)] [&>tr:last-child>*]:shadow-[inset_0_-1px_0_var(--color-border)]">
					<TableRow ref={headRow}>
						<TableSortHead
							label="Company"
							direction={
								sortConfig.field === "name" ? sortConfig.direction : null
							}
							onSort={() => onSort("name")}
							className={cn(
								COMPANY_CELL,
								"h-auto pt-2 pb-2 text-left align-top",
							)}
						/>
						{columns.map((column) => (
							<TableSortHead
								key={column.field}
								label={column.short}
								buttonLabel={headerName(column)}
								direction={
									sortConfig.field === column.field
										? sortConfig.direction
										: null
								}
								onSort={() => onSort(column.field)}
								// The company column covers the left 250 px, so a head stops beside it.
								className="h-auto scroll-ml-[250px] pt-2 pb-1 pl-0 align-top"
							>
								<ColumnDistribution
									field={column.field}
									rows={companies}
									matched={matched}
									filters={filters}
									onRangeChange={(range) => onRangeChange(column.field, range)}
									marked={
										pointed === null
											? null
											: comparableValue(pointed, column.field)
									}
									disabled={loading}
								/>
							</TableSortHead>
						))}
					</TableRow>
					{matched.length === 0 ? null : (
						<TableRow className="h-[36px] text-muted-foreground hover:bg-background">
							<TableHead scope="row" className={cn(COMPANY_CELL, "h-[36px]")}>
								<span className="font-normal">Median of these companies</span>
							</TableHead>
							{medians.map(({ column, value }) => (
								<TableCell
									key={column.field}
									className={cn(
										"py-0 text-right font-monospace",
										sortConfig.field === column.field && "bg-accent/40",
										value === null && MISSING_INK,
									)}
								>
									{value === null ? MISSING : column.format(value)}
								</TableCell>
							))}
						</TableRow>
					)}
				</TableHeader>
				<TableBody onPointerLeave={() => setPointedCik(null)}>
					{loading ? (
						<LoadingRow columnCount={1 + columns.length} />
					) : rows.length === 0 ? (
						<TableRow className="hover:bg-transparent">
							<TableCell
								colSpan={1 + columns.length}
								className="py-10 text-base"
							>
								{noMatches}
							</TableCell>
						</TableRow>
					) : (
						<CompanyRows
							rows={rows}
							columns={columns}
							selectedCik={selectedCik}
							sortField={sortConfig.field}
							onSelect={onSelect}
							onPoint={setPointedCik}
						/>
					)}
				</TableBody>
			</Table>
		</div>
	);
}

interface CompanyRowsProps {
	rows: readonly ScreenerRow[];
	columns: readonly NumberColumn[];
	selectedCik: string | null;
	sortField: SortField;
	onSelect: (cik: string) => void;
	/** Called with the CIK of the row that the pointer enters. */
	onPoint: (cik: string) => void;
}

/** One row per company. It is memoized, so a pointer that moves to another row draws only the column heads again. */
const CompanyRows = memo(function CompanyRows({
	rows,
	columns,
	selectedCik,
	sortField,
	onSelect,
	onPoint,
}: CompanyRowsProps) {
	return rows.map((row) => {
		const isSelected = row.cik === selectedCik;
		const note = companyNote(row);
		return (
			<TableRow
				key={row.cik}
				data-state={isSelected ? "selected" : undefined}
				onPointerEnter={(event) => {
					// A finger does not hover, so its mark has no end.
					if (event.pointerType !== "touch") onPoint(row.cik);
				}}
				// The company button gives keyboard access. The row click is a
				// larger mouse target for the same action.
				onClick={() => {
					if (!selectsText()) onSelect(row.cik);
				}}
				className="h-[38px] cursor-pointer pointer-coarse:h-11"
			>
				<TableCell className={cn(COMPANY_CELL, "py-0")}>
					<button
						type="button"
						aria-haspopup="dialog"
						onClick={(event) => {
							event.stopPropagation();
							onSelect(row.cik);
						}}
						className="-mx-2 flex h-[38px] w-[calc(100%+1rem)] px-2 scroll-mt-36 pointer-coarse:scroll-mt-48 cursor-pointer items-center gap-2 rounded-sm text-left outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50 pointer-coarse:h-11"
					>
						<span title={row.name} className="min-w-0 truncate font-medium">
							{row.name}
						</span>
						{/* The ticker stands first for the eye. The name comes first in the
							    accessible name, because it says more to a listener. */}
						<span
							aria-hidden={row.ticker === null || undefined}
							className={cn(
								"-order-1 w-11 shrink-0 truncate font-monospace text-xs text-muted-foreground",
								row.ticker === null && MISSING_INK,
							)}
						>
							{row.ticker ?? MISSING}
						</span>
						{note === null ? null : (
							<span className="shrink-0 font-monospace text-xs text-muted-foreground">
								{note}
							</span>
						)}
					</button>
				</TableCell>
				{columns.map((column) => (
					<TableCell
						key={column.field}
						className={cn(
							"py-0 text-right font-monospace",
							sortField === column.field && !isSelected && "bg-accent/40",
							cellInk(column, row),
						)}
					>
						{cellText(column, row)}
					</TableCell>
				))}
			</TableRow>
		);
	});
});

/**
 * One row across the table that holds the brand loader while the rows load. It
 * is as high as 25 rows of 38 px, so the lines below the table move little when
 * the companies arrive.
 */
function LoadingRow({ columnCount }: { columnCount: number }) {
	return (
		<TableRow className="hover:bg-transparent">
			<TableCell
				colSpan={columnCount}
				className="h-[950px] py-16 text-center align-top"
			>
				<BrandLoader label="Loading companies" className={LATE_FADE_IN} />
			</TableCell>
		</TableRow>
	);
}

export { LATE_FADE_IN, ScreenerTable, type ScreenerTableProps };
