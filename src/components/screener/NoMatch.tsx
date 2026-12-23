import { Button } from "@/components/ui/button";
import type { ScreenerRow } from "@/lib/screener/source";

import { type FilterKey, type FilterState, waysBack } from "./screener.logic";

/** Props for the {@link NoMatch} component. */
export interface NoMatchProps {
	/** The companies that the screener shows, before any filter. */
	rows: readonly ScreenerRow[];
	/** The filters in force. No company of `rows` meets them all. */
	filters: FilterState;
	/** Called with the filter that the reader takes away. */
	onClear: (field: FilterKey) => void;
	/** Called when the reader takes every filter away. */
	onClearAll: () => void;
}

/**
 * Says that no company meets every filter, and offers the ways back: one
 * button per filter whose removal brings companies back, with their number,
 * and one that clears all. If no single removal helps, only the last button
 * shows.
 */
export function NoMatch({ rows, filters, onClear, onClearAll }: NoMatchProps) {
	const ways = waysBack(rows, filters);

	return (
		<div className="flex flex-col items-start gap-4 text-left text-base whitespace-normal text-foreground">
			<div className="flex flex-col gap-1">
				<p className="font-classic text-2xl">No company meets every filter.</p>
				{ways.length > 0 ? (
					<p className="text-base text-muted-foreground">
						Take one filter away to see more:
					</p>
				) : null}
			</div>
			{ways.map((way) => (
				<Button
					key={way.field}
					variant="outline"
					className="btn-tactile h-[44px] max-w-full px-4 text-base"
					onClick={() => onClear(way.field)}
				>
					<span className="truncate">
						Without {way.label}{" "}
						<span className="font-monospace">{way.value}</span>
					</span>
					<span className="font-monospace text-muted-foreground">
						{way.count.toLocaleString("en-US")}
					</span>
				</Button>
			))}
			<Button
				variant="link"
				className="h-[44px] px-0 text-base underline"
				onClick={onClearAll}
			>
				Clear all filters
			</Button>
		</div>
	);
}
