import { ArrowDown, ArrowUp } from "lucide-react";
import type * as React from "react";

import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { ScreenerRow } from "@/lib/screener/source";
import { cn } from "@/lib/utils";

import {
	COLUMN_COUNT,
	COLUMN_GROUPS,
	NUMBER_COLUMNS,
	type NumberColumn,
	cellInk,
	cellText,
	companyDetail,
	headerName,
} from "./ScreenerTable.logic";
import { MISSING, MISSING_INK } from "./format";
import type { NumericRowField, SortConfig } from "./screener.logic";

/** The empty-state line, shared with the page's card list. */
const NO_MATCHES = "No companies match these filters.";

/** The number of rows in the skeleton of a loading table. */
const SKELETON_ROWS = 8;

interface ScreenerTableProps
	extends Omit<React.ComponentProps<"div">, "onSelect" | "children"> {
	/** The rows, already filtered and sorted. */
	rows: readonly ScreenerRow[];
	/** The active sort, or `null` for the input order. */
	sortConfig: SortConfig | null;
	/** Called when the reader activates a column header. */
	onSort: (field: NumericRowField) => void;
	/** The CIK of the row whose preview is open, if any. */
	selectedCik?: string | null;
	/** Called with a row's CIK when the reader selects the row. */
	onSelect: (cik: string) => void;
	/** Whether the rows are still loading. The body then shows a skeleton of its rows. */
	loading?: boolean;
}

/**
 * The screener's results table with the default columns of DESIGN.md §7. The
 * columns sit in groups, so the reader compares each block as a unit. The
 * company cell shows the name, then the ticker and the latest quarter end in
 * mono. Numbers are right-aligned in mono, and a missing value reads as a
 * dimmed `—`. Revenue growth and free cash flow take `positive` or `negative`
 * by sign. Every other figure keeps the `foreground` ink.
 *
 * Each number header sorts its column (ascending, descending, off) and carries
 * `aria-sort`. The sorted column takes a 40% `accent` tint, so it stands apart
 * from both the plain and the striped rows. A row is selected by a click
 * anywhere on it, or with Enter on the company button. The selected row
 * carries a thin accent mark on its left edge. In a frame narrower than its
 * minimum width, the table scrolls sideways inside the frame. While `loading`
 * is set, the table is busy and its body shows a skeleton of eight rows.
 */
function ScreenerTable({
	rows,
	sortConfig,
	onSort,
	selectedCik = null,
	onSelect,
	loading = false,
	className,
	...props
}: ScreenerTableProps) {
	const isSorted = (field: NumericRowField) => sortConfig?.field === field;

	return (
		<div data-slot="screener-table" className={className} {...props}>
			<Table
				aria-busy={loading || undefined}
				className="min-w-[960px] table-fixed text-base"
			>
				<colgroup>
					<col style={{ width: 200 }} />
					{NUMBER_COLUMNS.map((column) => (
						<col key={column.field} style={{ width: column.width }} />
					))}
				</colgroup>
				<TableHeader>
					<TableRow>
						{COLUMN_GROUPS.map((group, index) => (
							<th
								// biome-ignore lint/suspicious/noArrayIndexKey: the group row is positional
								key={index}
								colSpan={group.span}
								scope="colgroup"
								className={cn(
									"px-2 pt-2.5 text-left text-xs font-medium tracking-widest text-muted-foreground uppercase first:px-4",
									index > 0 && "border-l border-border",
								)}
							>
								{group.label}
							</th>
						))}
					</TableRow>
					<TableRow>
						<TableHead scope="col" className="px-4 text-muted-foreground">
							Company
						</TableHead>
						{NUMBER_COLUMNS.map((column) => (
							<SortableHead
								key={column.field}
								column={column}
								sortConfig={sortConfig}
								onSort={onSort}
							/>
						))}
					</TableRow>
				</TableHeader>
				<TableBody>
					{loading ? (
						<SkeletonRows />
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
							const detail = companyDetail(row);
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
									className="cursor-pointer"
								>
									<TableCell className="px-4 py-2.5">
										<button
											type="button"
											aria-haspopup="dialog"
											onClick={(event) => {
												event.stopPropagation();
												onSelect(row.cik);
											}}
											className="flex max-w-full cursor-pointer flex-col items-start gap-0.5 rounded-sm text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
										>
											<span className="max-w-full truncate text-lg font-medium">
												{row.name}
											</span>
											<span
												className={cn(
													"font-monospace text-muted-foreground",
													detail === MISSING && MISSING_INK,
												)}
											>
												{detail}
											</span>
										</button>
									</TableCell>
									{NUMBER_COLUMNS.map((column) => (
										<TableCell
											key={column.field}
											className={cn(
												"px-1.5 text-right font-monospace",
												column.group && "border-l border-border",
												isSorted(column.field) && !isSelected && "bg-accent/40",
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

/** Placeholder rows in the shape of the company cell and the number cells. */
function SkeletonRows() {
	return Array.from({ length: SKELETON_ROWS }, (_, index) => (
		<TableRow
			// biome-ignore lint/suspicious/noArrayIndexKey: the skeleton rows are positional
			key={index}
			data-slot="screener-skeleton-row"
			className="hover:bg-transparent"
		>
			<TableCell className="px-4 py-2.5">
				<div className="flex flex-col gap-1.5">
					<Skeleton className="h-5 w-36" />
					<Skeleton className="h-4 w-24" />
				</div>
			</TableCell>
			{NUMBER_COLUMNS.map((column) => (
				<TableCell
					key={column.field}
					className={cn("px-1.5", column.group && "border-l border-border")}
				>
					<Skeleton className="ml-auto h-4 w-12" />
				</TableCell>
			))}
		</TableRow>
	));
}

/** A number column header that sorts on activation and reports `aria-sort`. */
function SortableHead({
	column,
	sortConfig,
	onSort,
}: {
	column: NumberColumn;
	sortConfig: SortConfig | null;
	onSort: (field: NumericRowField) => void;
}) {
	const direction =
		sortConfig?.field === column.field ? sortConfig.direction : null;

	return (
		<TableHead
			scope="col"
			aria-sort={
				direction === "asc"
					? "ascending"
					: direction === "desc"
						? "descending"
						: undefined
			}
			className={cn(
				"px-1.5 text-right",
				column.group && "border-l border-border",
				direction && "bg-accent/40",
			)}
		>
			<button
				type="button"
				aria-label={headerName(column)}
				onClick={() => onSort(column.field)}
				className={cn(
					"inline-flex cursor-pointer items-center gap-1 rounded-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
					direction
						? "text-foreground"
						: "text-muted-foreground hover:text-foreground",
				)}
			>
				{column.short}
				{direction === "asc" ? (
					<ArrowUp className="size-3" aria-hidden="true" />
				) : direction === "desc" ? (
					<ArrowDown className="size-3" aria-hidden="true" />
				) : null}
			</button>
		</TableHead>
	);
}

export { NO_MATCHES, ScreenerTable, type ScreenerTableProps };
