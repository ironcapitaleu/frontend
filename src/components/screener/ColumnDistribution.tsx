import * as React from "react";

import type { ScreenerRow } from "@/lib/screener/source";
import { cn } from "@/lib/utils";

import { Distribution } from "./Distribution";
import { type FilterMenuProps, RangePicker } from "./FilterMenu";
import { FilterPopover } from "./FilterPopover";
import { fieldDefinition } from "./filterMenu.logic";
import {
	describeActiveFilters,
	fieldLabel,
	type Range,
} from "./screener.logic";

/** A range with two open ends. */
const OPEN_RANGE: Range = { min: null, max: null };

/** Props for the {@link ColumnDistribution} component. */
export interface ColumnDistributionProps
	extends Omit<FilterMenuProps, "onOpen"> {
	/** The companies that match every filter. */
	matched: readonly ScreenerRow[];
	/** The value of one company to mark, such as the row under the pointer. */
	marked?: number | null;
}

/**
 * The part of a column head below its name: the distribution of the column, and
 * a button that names the range, or "Any". The button opens the larger
 * distribution with the fields "From" and "To", so the keyboard sets every range
 * that a drag sets.
 */
export function ColumnDistribution({
	field,
	rows,
	matched,
	filters,
	onRangeChange,
	marked = null,
	disabled = false,
}: ColumnDistributionProps) {
	const [open, setOpen] = React.useState(false);
	const active = describeActiveFilters(filters).find(
		(filter) => filter.field === field,
	);

	return (
		<div className="mt-1.5 flex flex-col items-end gap-1 font-normal">
			<Distribution
				field={field}
				rows={rows}
				matched={matched}
				range={filters.ranges[field] ?? OPEN_RANGE}
				onRangeChange={onRangeChange}
				marked={marked}
				className={cn("w-full", disabled && "pointer-events-none")}
			/>
			<FilterPopover
				compact
				label={fieldLabel(field)}
				value={
					active ? <span className="font-monospace">{active.value}</span> : null
				}
				title={fieldLabel(field)}
				description={fieldDefinition(field)}
				disabled={disabled}
				open={open}
				onOpenChange={setOpen}
			>
				<RangePicker
					withBars
					field={field}
					rows={rows}
					filters={filters}
					onRangeChange={onRangeChange}
					onDone={() => setOpen(false)}
				/>
			</FilterPopover>
		</div>
	);
}
