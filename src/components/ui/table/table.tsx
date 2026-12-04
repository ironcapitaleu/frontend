import type * as React from "react";

import { cn } from "@/lib/utils";

/**
 * A data table, set as in print. A 2 px ink rule opens the header, a 1 px ink
 * rule closes it, and a 1 px ink rule closes the table. Every second body row
 * takes a `muted` stripe in place of hairlines. The container scrolls sideways
 * when the table is wider than the page (DESIGN.md §6).
 */
function Table({ className, ...props }: React.ComponentProps<"table">) {
	return (
		<div
			data-slot="table-container"
			className="relative w-full overflow-x-auto"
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
 * The body rows. Every second row takes the `muted` stripe. A striped row that
 * is selected, or under the pointer on a device that can hover, takes `accent`.
 */
function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
	return (
		<tbody
			data-slot="table-body"
			className={cn(
				"[&>tr:nth-child(even)]:bg-muted [&>tr:nth-child(even)[data-state=selected]]:bg-accent [@media(hover:hover)]:[&>tr:nth-child(even):hover]:bg-accent",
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
	TableRow,
	TableCell,
	TableCaption,
};
