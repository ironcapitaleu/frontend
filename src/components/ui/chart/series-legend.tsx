import type * as React from "react";

import { cn } from "@/lib/utils";

/** One series that a {@link SeriesLegend} names. */
export interface SeriesLegendEntry {
	/** A key that is unique in the legend. */
	readonly key: string;
	readonly name: string;
	/** The color of the swatch, a CSS color such as `var(--chart-1)`. */
	readonly color: string;
}

/** Props for {@link SeriesLegend}. */
export interface SeriesLegendProps extends React.ComponentProps<"ul"> {
	/** The series in the order of the chart. */
	entries: readonly SeriesLegendEntry[];
	/** The mark that the swatch mirrors: a square for `bar`, a short line for `line`. */
	mark: "bar" | "line";
	/** Entries after the series that name no series, such as "Derived quarter". Each is an `li`. */
	children?: React.ReactNode;
}

/**
 * The legend above the plot of a chart (DESIGN.md §3 "Legend and labels").
 * It is left-aligned, in `muted-foreground`, in the order of the series. A
 * swatch in the series color mirrors the mark of the chart. The chart passes
 * no entry for a single series, and the legend then shows its other entries
 * alone, or nothing.
 */
export function SeriesLegend({
	entries,
	mark,
	children,
	className,
	...props
}: SeriesLegendProps) {
	if (entries.length === 0 && !children) return null;
	return (
		<ul
			data-slot="series-legend"
			className={cn(
				"flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground",
				className,
			)}
			{...props}
		>
			{entries.map(({ key, name, color }) => (
				<li key={key} className="flex items-center gap-1.5">
					<span
						aria-hidden="true"
						className={mark === "bar" ? "size-2.5" : "h-0.5 w-3"}
						style={{ backgroundColor: color }}
					/>
					{name}
				</li>
			))}
			{children}
		</ul>
	);
}
