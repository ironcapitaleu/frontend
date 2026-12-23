import { ArrowDown, ArrowUp } from "lucide-react";
import type * as React from "react";

import type { SortDirection } from "@/lib/sort/sortByNullable";
import { cn } from "@/lib/utils";

/**
 * A data table, set as in print. A 2 px ink rule opens the header, a 1 px ink
 * rule closes it, and a 1 px ink rule closes the table. Every second body row
 * takes a `stripe` fill in place of hairlines. The container scrolls sideways
 * when the table is wider than the page (DESIGN.md §6).
 */
function Table({
	className,
	containerClassName,
	...props
}: React.ComponentProps<"table"> & {
	/**
	 * Extra classes of the container, such as `xl:overflow-visible`. A sticky
	 * header follows the page only while the container does not scroll.
	 */
	containerClassName?: string;
}) {
	return (
		<div
			data-slot="table-container"
			className={cn("relative w-full overflow-x-auto", containerClassName)}
		>
			<table
				data-slot="table"
				className={cn(
					"w-full caption-bottom border-b border-foreground text-sm",
					className,
				)}
				{...props}
			/>
		</div>
	);
}

/**
 * The header rows, between a 2 px ink rule above and a 1 px ink rule below.
 * It has no fill. Its labels are `muted-foreground` in semibold.
 */
function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
	return (
		<thead
			data-slot="table-header"
			className={cn(
				"border-t-2 border-b border-foreground [&>tr:hover]:bg-background [&_th]:font-semibold [&_th]:text-muted-foreground",
				className,
			)}
			{...props}
		/>
	);
}

/**
 * The body rows. Every second row takes the `stripe` fill. A striped row that
 * is selected, or under the pointer on a device that can hover, takes `accent`.
 */
function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
	return (
		<tbody
			data-slot="table-body"
			className={cn(
				"[&>tr:nth-child(even)]:bg-stripe [&>tr:nth-child(even)[data-state=selected]]:bg-accent [@media(hover:hover)]:[&>tr:nth-child(even):hover]:bg-accent",
				className,
			)}
			{...props}
		/>
	);
}

/** Summary rows, such as totals, under a 1 px ink rule. */
function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
	return (
		<tfoot
			data-slot="table-footer"
			className={cn("border-t border-foreground font-medium", className)}
			{...props}
		/>
	);
}

/**
 * A row. Set `data-state="selected"` to mark it: the row takes the `accent`
 * fill and a 2 px `primary` mark at its start. A row has an opaque fill, so a
 * sticky cell with `bg-inherit` keeps the stripe, hover, and selected fills.
 */
function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
	return (
		<tr
			data-slot="table-row"
			className={cn(
				"bg-background hover:bg-accent data-[state=selected]:bg-accent data-[state=selected]:[&>:first-child]:shadow-[inset_2px_0_0_var(--color-primary)] transition-colors",
				className,
			)}
			{...props}
		/>
	);
}

/** A header cell: a column label in the header, or a row label in the body. */
function TableHead({ className, ...props }: React.ComponentProps<"th">) {
	return (
		<th
			data-slot="table-head"
			className={cn(
				"text-foreground h-10 px-2 text-left align-middle font-medium whitespace-nowrap [&:has([role=checkbox])]:pr-0",
				className,
			)}
			{...props}
		/>
	);
}

/**
 * A column header that sorts its column on a press and reports `aria-sort`.
 * The header of the sorted column takes a 40% `accent` tint and an arrow for
 * its direction. The cells of the sorted column take the same tint from the
 * caller. With `children`, the header takes its name from `buttonLabel`, or
 * from a `label` that is text.
 */
function TableSortHead({
	label,
	direction,
	onSort,
	buttonLabel,
	className,
	children,
}: {
	/** The visible text of the header. */
	label: React.ReactNode;
	/** The direction of the sort of this column, or `null` if another column or none sorts. */
	direction: SortDirection | null;
	/** Called on a press of the header. */
	onSort: () => void;
	/** The accessible name of the button, when the visible text is short. */
	buttonLabel?: string;
	/** Extra classes of the header cell. */
	className?: string;
	/** What the header shows below the button, such as a small chart of the column. */
	children?: React.ReactNode;
}) {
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
			// A screen reader reads the name of the header with each cell, so the name
			// leaves out what stands below the button.
			aria-label={
				children === undefined
					? undefined
					: (buttonLabel ?? (typeof label === "string" ? label : undefined))
			}
			className={cn("text-right", direction && "bg-accent/40", className)}
		>
			<button
				type="button"
				aria-label={buttonLabel}
				onClick={onSort}
				className={cn(
					"btn-tactile inline-flex cursor-pointer items-center gap-1 rounded-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:min-h-11",
					direction
						? "text-foreground"
						: "text-muted-foreground hover:text-foreground",
				)}
			>
				{label}
				{direction === "asc" ? (
					<ArrowUp className="size-3" aria-hidden="true" />
				) : direction === "desc" ? (
					<ArrowDown className="size-3" aria-hidden="true" />
				) : null}
			</button>
			{children}
		</TableHead>
	);
}

/** A body cell. Right-align numbers and set them in `font-monospace`. */
function TableCell({ className, ...props }: React.ComponentProps<"td">) {
	return (
		<td
			data-slot="table-cell"
			className={cn(
				"p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0",
				className,
			)}
			{...props}
		/>
	);
}

/** A caption under the table, in `muted-foreground`. */
function TableCaption({
	className,
	...props
}: React.ComponentProps<"caption">) {
	return (
		<caption
			data-slot="table-caption"
			className={cn("text-muted-foreground mt-4 text-sm", className)}
			{...props}
		/>
	);
}

export {
	Table,
	TableHeader,
	TableBody,
	TableFooter,
	TableHead,
	TableSortHead,
	TableRow,
	TableCell,
	TableCaption,
};
