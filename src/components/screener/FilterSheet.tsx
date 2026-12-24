import { SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button/variants";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import { usePhone } from "@/hooks/usePhone";
import type { ScreenerRow } from "@/lib/screener/source";
import { cn } from "@/lib/utils";

import { RangeButton } from "./ColumnDistribution";
import { Distribution } from "./Distribution";
import { DistributionTicks } from "./FilterMenu";
import { countMissing } from "./filterMenu.logic";
import { ALL_COLUMNS, DEFAULT_COLUMNS } from "./ScreenerTable.logic";
import {
	type FilterState,
	fieldLabel,
	type NumericRowField,
	OPEN_RANGE,
	type Range,
} from "./screener.logic";

/** Props for the {@link FilterSheet} component. */
export interface FilterSheetProps {
	/** The companies that the screener shows, before any filter. */
	rows: readonly ScreenerRow[];
	/** The companies that match every filter. */
	matched: readonly ScreenerRow[];
	/** The filters in force. */
	filters: FilterState;
	/** How many filters are in force, for the button. */
	activeCount: number;
	/** Called with the new range of a field. Two open ends remove its filter. */
	onRangeChange: (field: NumericRowField, range: Range) => void;
	/** Called when the reader takes every filter away. */
	onClearAll: () => void;
	/** Whether the button is out of use, as while the data loads. */
	disabled?: boolean;
}

/**
 * The button "Filters" and its sheet, for a phone. The sheet holds the
 * distributions of the default columns of the table, and of each other figure
 * that has a filter as the sheet opens. A drag across the bars sets a range at
 * once, and the button beside the name opens the fields "From" and "To". Below
 * the bars, one line says how many companies report no value.
 *
 * "Show" closes the sheet and names the number of companies that match. "Clear
 * all" takes every filter away and leaves the sheet open. The sheet closes when
 * the screen grows to 768 px, as after a turn of the phone. From that width on,
 * a press on the button opens nothing, so hide it there.
 */
export function FilterSheet({
	activeCount,
	disabled = false,
	...props
}: FilterSheetProps) {
	const phone = usePhone();
	const [open, setOpen] = useState(false);
	if (open && !phone) {
		setOpen(false);
	}

	return (
		<Sheet open={open} onOpenChange={(next) => setOpen(next)}>
			<SheetTrigger
				disabled={disabled}
				className={cn(
					buttonVariants({ variant: activeCount > 0 ? "inverted" : "outline" }),
					"btn-tactile h-11 cursor-pointer px-3",
				)}
			>
				<SlidersHorizontal aria-hidden="true" className="max-[389px]:hidden" />
				Filters
				{activeCount > 0 ? (
					<span className="font-monospace">{activeCount}</span>
				) : null}
			</SheetTrigger>
			<SheetContent
				side="bottom"
				// The sheet dims while the sheet of one range is open over it.
				className="h-[85dvh] after:pointer-events-none after:absolute after:inset-0 after:rounded-t-xl after:bg-black/0 after:transition-colors after:duration-200 data-nested-dialog-open:after:bg-black/20"
			>
				<SheetFields {...props} />
			</SheetContent>
		</Sheet>
	);
}

/** The content of the sheet. It mounts with the sheet, so a closed one counts nothing. */
function SheetFields({
	rows,
	matched,
	filters,
	onRangeChange,
	onClearAll,
}: Omit<FilterSheetProps, "activeCount" | "disabled">) {
	// The list holds until the sheet closes, so a figure stays when its filter goes.
	const [columns] = useState(() =>
		ALL_COLUMNS.filter(
			(column) =>
				DEFAULT_COLUMNS.includes(column) ||
				filters.ranges[column.field] !== undefined,
		),
	);
	// A drag draws the sheet at each bar, and the rows stay the same.
	const figures = useMemo(
		() =>
			columns.map(({ field }) => ({
				field,
				missingCount: countMissing(rows, field),
			})),
		[columns, rows],
	);

	return (
		<>
			<div className="flex min-h-[76px] items-center justify-between border-b border-border pr-20 pl-4">
				<SheetTitle className="font-sans text-xl font-semibold">
					Filters
				</SheetTitle>
				<Button
					variant="link"
					className="h-11 px-0 text-base underline"
					onClick={onClearAll}
				>
					Clear all
				</Button>
			</div>
			<ul
				aria-label="Figures"
				className="min-h-0 flex-1 divide-y divide-border overflow-y-auto px-6"
			>
				{figures.map(({ field, missingCount }) => (
					<li key={field} className="flex flex-col gap-1 py-4">
						<div className="flex min-h-11 items-center justify-between gap-3">
							<span className="text-base font-medium">{fieldLabel(field)}</span>
							<RangeButton
								field={field}
								rows={rows}
								filters={filters}
								onRangeChange={(range) => onRangeChange(field, range)}
							/>
						</div>
						<Distribution
							field={field}
							rows={rows}
							matched={matched}
							range={filters.ranges[field] ?? OPEN_RANGE}
							onRangeChange={(range) => onRangeChange(field, range)}
							className="h-[64px]"
						/>
						<DistributionTicks field={field} />
						<MissingNote count={missingCount} />
					</li>
				))}
			</ul>
			<div className="border-t border-border p-4">
				<SheetClose
					className={cn(
						buttonVariants({ variant: "default" }),
						"btn-tactile h-12 w-full cursor-pointer text-base",
					)}
				>
					<span aria-live="polite">
						Show{" "}
						<span className="font-monospace">
							{matched.length.toLocaleString("en-US")}
						</span>{" "}
						{matched.length === 1 ? "company" : "companies"}
					</span>
				</SheetClose>
			</div>
		</>
	);
}

/** How many companies report no value, so a filter on the figure leaves them out. */
function MissingNote({ count }: { count: number }) {
	return (
		<p className="text-left text-sm text-muted-foreground">
			{count === 0 ? (
				"Every company reports it."
			) : (
				<>
					<span className="font-monospace">
						{count.toLocaleString("en-US")}
					</span>{" "}
					{count === 1 ? "company reports" : "companies report"} no value.
				</>
			)}
		</p>
	);
}
