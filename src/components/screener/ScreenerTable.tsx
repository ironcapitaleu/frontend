import { useMemo } from "react";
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
import type { ScreenerRow } from "@/lib/screener/source";
import { cn } from "@/lib/utils";

import {
	COLUMN_COUNT,
	NUMBER_COLUMNS,
	cellInk,
	cellText,
	companyNote,
	headerName,
	TABLE_MIN_WIDTH,
} from "./ScreenerTable.logic";
import { MISSING, MISSING_INK } from "./format";
import { median, type SortConfig, type SortField } from "./screener.logic";

/** The empty-state line, shared with the page's card list. */
const NO_MATCHES = "No companies match these filters.";

<<<<<<< HEAD
/** Shows the loader only after 300 ms, so a fast load shows no flash of it. */
const LATE_FADE_IN =
	"animate-in fade-in-0 fill-mode-both delay-300 duration-300";

=======
>>>>>>> origin/dev
/**
 * The company cells stay at the left edge. A border of a collapsed table does
 * not move with a sticky cell, so a pseudo-element draws the hairline.
 */
const COMPANY_CELL =
	"sticky left-0 z-10 bg-inherit px-3 max-xl:after:absolute max-xl:after:inset-y-0 max-xl:after:right-0 max-xl:after:w-px max-xl:after:bg-border";

interface ScreenerTableProps
	extends Omit<React.ComponentProps<"div">, "onSelect" | "children"> {
	/** The rows to show, already filtered and sorted. */
	rows: readonly ScreenerRow[];
	/** Every row that matches, for the medians. It can hold more rows than `rows`. */
	matched: readonly ScreenerRow[];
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
}

/**
 * The screener's results table with the default columns of DESIGN.md §7, one
 * line per company. The company cell shows the ticker in mono, the name, and
 * a note if the company reports in another currency or stopped filing.
 * Numbers are right-aligned in mono, and a missing value reads as a dimmed
 * `—`. Revenue growth and free cash flow take `positive` or `negative` by
 * sign. Every other figure keeps the `foreground` ink.
 *
 * Under the column names, one row holds the median of each column over
 * `matched`, in `muted-foreground` with no color by sign. The company column
 * stays in view while the table scrolls sideways. From 1280 px, where every
 * column fits, the header and the medians stay in view while the page scrolls.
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
	sortConfig,
	onSort,
	selectedCik = null,
	onSelect,
	loading = false,
	className,
	...props
}: ScreenerTableProps) {
	const medians = useMemo(
		() =>
			NUMBER_COLUMNS.map((column) => ({
				column,
				value: median(matched.map((row) => row[column.field])),
			})),
		[matched],
	);

	return (
		<div data-slot="screener-table" className={className} {...props}>
			<Table
				aria-busy={loading || undefined}
				containerClassName="xl:overflow-visible"
				className="table-fixed"
				style={{ minWidth: TABLE_MIN_WIDTH }}
			>
				<colgroup>
					<col style={{ width: "21%" }} />
					{NUMBER_COLUMNS.map((column) => (
						<col key={column.field} />
					))}
				</colgroup>
				{/* A sticky header drops the borders of a collapsed table, so shadows draw its rules. */}
				<TableHeader className="sticky top-0 z-20 border-0 [&>tr:first-child>th]:shadow-[inset_0_2px_0_var(--color-foreground),inset_0_-1px_0_var(--color-foreground)] [&>tr:last-child>*]:shadow-[inset_0_-1px_0_var(--color-border)]">
					<TableRow>
						<TableSortHead
							label="Company"
							direction={
								sortConfig.field === "name" ? sortConfig.direction : null
							}
							onSort={() => onSort("name")}
							className={cn(COMPANY_CELL, "text-left")}
						/>
						{NUMBER_COLUMNS.map((column) => (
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
								className="pl-0"
							/>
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
				<TableBody>
					{loading ? (
						<LoadingRow />
					) : rows.length === 0 ? (
						<TableRow className="hover:bg-transparent">
							<TableCell
								colSpan={COLUMN_COUNT}
								className="py-16 text-center text-lg text-muted-foreground"
							>
								{NO_MATCHES}
							</TableCell>
						</TableRow>
					) : (
						rows.map((row) => {
							const isSelected = row.cik === selectedCik;
							const note = companyNote(row);
							return (
								<TableRow
									key={row.cik}
									data-state={isSelected ? "selected" : undefined}
									// The company button gives keyboard access. The row click is a
									// larger mouse target for the same action. A drag that selects
									// text to copy does not count as a click.
									onClick={() => {
										if (window.getSelection()?.toString()) return;
										onSelect(row.cik);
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
											className="-mx-2 flex h-[38px] w-[calc(100%+1rem)] px-2 scroll-mt-20 cursor-pointer items-center gap-2 rounded-sm text-left outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50 pointer-coarse:h-11"
										>
											<span
												title={row.name}
												className="min-w-0 truncate font-medium"
											>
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
									{NUMBER_COLUMNS.map((column) => (
										<TableCell
											key={column.field}
											className={cn(
												"py-0 text-right font-monospace",
												sortConfig.field === column.field &&
													!isSelected &&
													"bg-accent/40",
												cellInk(column, row),
											)}
										>
											{cellText(column, row)}
										</TableCell>
									))}
								</TableRow>
							);
						})
					)}
				</TableBody>
			</Table>
		</div>
	);
}

/**
 * One row across the table that holds the brand loader while the rows load. It
 * is as high as 25 companies, so the page keeps its height when they arrive.
 */
function LoadingRow() {
	return (
		<TableRow className="hover:bg-transparent">
			<TableCell
				colSpan={COLUMN_COUNT}
				className="h-[950px] py-16 text-center align-top"
			>
				<BrandLoader label="Loading companies" className={LATE_FADE_IN} />
			</TableCell>
		</TableRow>
	);
}

export { LATE_FADE_IN, NO_MATCHES, ScreenerTable, type ScreenerTableProps };
