import type * as React from "react";

import type { ScreenerRow } from "@/lib/screener/source";
import { cn } from "@/lib/utils";

import {
	COLUMNS,
	type NumberColumn,
	cellInk,
	cellText,
	companyDetail,
} from "./ScreenerTable.logic";
import { MISSING, MISSING_INK } from "./format";

/** The four figures of DESIGN.md §7, "Columns", for a card on a phone. */
const CARD_COLUMNS: readonly NumberColumn[] = [
	COLUMNS.revenueTtm,
	COLUMNS.revenueGrowthTtm,
	COLUMNS.operatingMarginTtm,
	COLUMNS.freeCashFlowTtm,
];

/** Props for {@link ScreenerResultCard}. */
interface ScreenerResultCardProps
	extends Omit<React.ComponentProps<"div">, "onSelect" | "children"> {
	/** The result the card shows. */
	row: ScreenerRow;
	/** Whether this card's preview is the one open. */
	selected?: boolean;
	/** Called with the row's CIK when the reader selects the card. */
	onSelect: (cik: string) => void;
}

/**
 * One screener result on a phone, in place of a table row. The card shows the
 * company name, the ticker and the latest quarter end in mono, and four
 * figures: revenue, revenue growth, operating margin, and free cash flow. The
 * figures take the inks of the table, so growth and free cash flow read in
 * `positive` or `negative` by sign.
 *
 * A tap anywhere on the card opens the company preview, and the company name
 * is the button that gives keyboard access. The open card carries the same
 * thin accent mark as the selected table row (DESIGN.md §7). Separators
 * between cards belong to the list.
 */
function ScreenerResultCard({
	row,
	selected = false,
	onSelect,
	className,
	...props
}: ScreenerResultCardProps) {
	const detail = companyDetail(row);

	return (
		// The company button gives keyboard access. The card click is a larger
		// touch target for the same action. A drag that selects text to copy
		// does not count as a tap.
		// biome-ignore lint/a11y/useKeyWithClickEvents: the company button handles the keyboard
		// biome-ignore lint/a11y/noStaticElementInteractions: see the comment above
		<div
			{...props}
			data-slot="screener-result-card"
			data-state={selected ? "selected" : undefined}
			onClick={(event) => {
				props.onClick?.(event);
				if (window.getSelection()?.toString()) return;
				onSelect(row.cik);
			}}
			className={cn(
				"flex w-full cursor-pointer flex-col gap-3 px-3 py-4 data-[state=selected]:bg-muted/70 data-[state=selected]:shadow-[inset_3px_0_0_var(--color-primary)]",
				className,
			)}
		>
			<button
				type="button"
				aria-haspopup="dialog"
				onClick={(event) => {
					event.stopPropagation();
					onSelect(row.cik);
				}}
				className="flex max-w-full cursor-pointer flex-col items-start gap-0.5 rounded-sm text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
			>
				<span className="max-w-full truncate text-xl font-medium">
					{row.name}
				</span>
				<span
					className={cn(
						"font-monospace text-base text-muted-foreground",
						detail === MISSING && MISSING_INK,
					)}
				>
					{detail}
				</span>
			</button>
			{/* Deviation from DESIGN.md §7: the figures read left, each under its
			    label, as a card's columns do. A table's right edge does not exist
			    here to align them to. */}
			<dl className="grid w-full grid-cols-2 gap-x-2 gap-y-3">
				{CARD_COLUMNS.map((column) => (
					<div key={column.field} className="flex flex-col gap-0.5">
						<dt className="truncate text-sm text-muted-foreground">
							{column.label}
						</dt>
						<dd className={cn("font-monospace text-lg", cellInk(column, row))}>
							{cellText(column, row)}
						</dd>
					</div>
				))}
			</dl>
		</div>
	);
}

export { ScreenerResultCard, type ScreenerResultCardProps };
