import type * as React from "react";

import { cn } from "@/lib/utils";
import type { ChartPeriod } from "./ChartCard";
import { periodDetail, type TooltipRow } from "./periodChart";

/** Props for {@link PeriodTooltip}. */
export interface PeriodTooltipProps extends React.ComponentProps<"div"> {
	/** The period that the tooltip shows. */
	period: ChartPeriod;
	/** The rows to show, in the order of the legend. `tooltipRows` builds them. */
	rows: readonly TooltipRow[];
}

/**
 * The tooltip of a period chart (DESIGN.md §3 "Tooltip"). It shows rows of
 * one period: one row for the bar under the pointer, or one row per series
 * on a line chart and when the keyboard moves through the periods. A row shows a short line in
 * the color of the mark, the name in `muted-foreground`, and the value in mono
 * `foreground`, or `muted-foreground` for a series that the legend focus
 * fades. A missing value reads "no value", and a derived value adds
 * "derived". A row with a detail adds it after the value in
 * `muted-foreground`. A quiet line under the rows names the period and its months, such as
 * `FY2025 · Oct 2024 – Sep 2025`. If the period has a `detail`, the line shows that
 * text in place of the months.
 * `PeriodBarChart` and `PeriodLineChart` show it.
 */
export function PeriodTooltip({
	period,
	rows,
	className,
	...props
}: PeriodTooltipProps) {
	return (
		<div
			data-slot="period-tooltip"
			className={cn(
				"grid min-w-40 gap-1.5 rounded-lg bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg ring-1 ring-foreground/10",
				className,
			)}
			{...props}
		>
			<dl className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1">
				{rows.map((row) => (
					<div key={row.key} className="contents">
						<dt className="flex items-center gap-2 text-muted-foreground">
							<span
								aria-hidden="true"
								className="h-0.5 w-3 shrink-0"
								style={{ backgroundColor: row.color }}
							/>
							{row.name}
						</dt>
						<dd className="text-right">
							<RowValue row={row} />
						</dd>
					</div>
				))}
			</dl>
			<div className="text-muted-foreground">
				{period.label} · {periodDetail(period)}
			</div>
		</div>
	);
}

function RowValue({ row }: { row: TooltipRow }) {
	if (row.text === null) {
		return <span className="text-muted-foreground">no value</span>;
	}
	return (
		<>
			<span
				className={cn(
					"font-monospace",
					row.faded ? "text-muted-foreground" : "text-foreground",
				)}
			>
				{row.text}
			</span>
			{row.derived && <span className="text-muted-foreground"> derived</span>}
			{row.detail && (
				<span className="font-monospace text-muted-foreground">
					{" "}
					· {row.detail}
				</span>
			)}
		</>
	);
}
