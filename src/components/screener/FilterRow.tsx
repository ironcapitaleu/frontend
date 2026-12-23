import { useState } from "react";

import { FilterChip } from "@/components/ui/filter-chip";
import type { ScreenerRow } from "@/lib/screener/source";

import { FilterMenu } from "./FilterMenu";
import {
	clearFilter,
	FIELD_ORDER,
	type FilterState,
	type NumericRowField,
	setRange,
} from "./screener.logic";

/** The fields whose button always shows. A filter on another field joins while it is set. */
const STANDING_FIELDS: ReadonlySet<NumericRowField> = new Set([
	"revenueTtm",
	"revenueGrowthTtm",
	"operatingMarginTtm",
	"freeCashFlowMarginTtm",
	"netDebt",
	"sharesChange1y",
]);

/** Props for the {@link FilterRow} component. */
export interface FilterRowProps {
	/** The companies that the screener shows, before any filter. `null` while the data loads. */
	rows: readonly ScreenerRow[] | null;
	/** The filters in force. */
	filters: FilterState;
	/** Called with a function that gives the new filters from the previous ones. */
	onFiltersChange: (update: (previous: FilterState) => FilterState) => void;
	/** Called right before the chip of the search goes, so the page can keep the focus. */
	onChipRemove?: () => void;
}

/** The most characters of a search that its chip shows, so the × stays in view on a phone. */
const MAX_QUERY_LENGTH = 20;

/** Stands in for the rows while the data loads. */
const NO_ROWS: readonly ScreenerRow[] = [];

/**
 * The filters of the screener, one button with a menu per field, in the order
 * of the columns. Six fields always show. Another field joins the row
 * while its filter is set. If its filter goes, it stays until another menu
 * opens. A search in force shows as a chip in front. While the data loads,
 * the buttons are out of use, and no chip shows.
 *
 * Below 768 px, the row scrolls sideways.
 */
export function FilterRow({
	rows,
	filters,
	onFiltersChange,
	onChipRemove,
}: FilterRowProps) {
	// The button of the last menu stays until another menu opens. Without it, a
	// filter cleared in its own menu takes the open menu and the focus with it.
	const [lastOpened, setLastOpened] = useState<NumericRowField | null>(null);
	const fields = FIELD_ORDER.filter(
		(field) =>
			STANDING_FIELDS.has(field) ||
			filters.ranges[field] !== undefined ||
			field === lastOpened,
	);
	const query = filters.search.trim();

	return (
		<fieldset className="-mx-4 flex min-w-0 items-center gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
			<legend className="sr-only">Filters</legend>
			{query === "" || rows === null ? null : (
				<FilterChip
					className="h-[36px] shrink-0 pointer-coarse:h-11"
					label="Search"
					inverted
					value={
						query.length > MAX_QUERY_LENGTH
							? `${query.slice(0, MAX_QUERY_LENGTH)}…`
							: query
					}
					onRemove={() => {
						onChipRemove?.();
						onFiltersChange((previous) => clearFilter(previous, "search"));
					}}
				/>
			)}
			{fields.map((field) => (
				<FilterMenu
					key={field}
					field={field}
					rows={rows ?? NO_ROWS}
					filters={filters}
					disabled={rows === null}
					onOpen={() => setLastOpened(field)}
					onRangeChange={(range) =>
						onFiltersChange((previous) => setRange(previous, field, range))
					}
				/>
			))}
		</fieldset>
	);
}
