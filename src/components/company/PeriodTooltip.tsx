import type * as React from "react";

import { cn } from "@/lib/utils";
import type { ChartPeriod } from "./ChartCard";
import type { TooltipRow } from "./periodChart";

/** Props for {@link PeriodTooltip}. */
export interface PeriodTooltipProps extends React.ComponentProps<"div"> {
	/** The period that the tooltip shows. */
	period: ChartPeriod;
	/** One row per series, in the order of the legend. `tooltipRows` builds them. */
	rows: readonly TooltipRow[];
}

/**
 * The tooltip of a period chart (DESIGN.md §3 "Tooltip"). It shows one period:
 * the label and the end date first, then one row per series. A row shows a
 * short line in the series color, the name in `muted-foreground`, and the
 * value in mono `foreground`. A missing value reads "no value", and a derived
 * value adds "derived". The bar chart and the line chart both show it, so a
 * reader meets the same tooltip on every chart.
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
			<div className="font-monospace text-foreground">
				{period.label}, ended {period.end}
			</div>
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
		</div>
	);
}

function RowValue({ row }: { row: TooltipRow }) {
	if (row.text === null) {
		return <span className="text-muted-foreground">no value</span>;
	}
	return (
		<>
			<span className="font-monospace text-foreground">{row.text}</span>
			{row.derived && <span className="text-muted-foreground"> derived</span>}
		</>
	);
}
