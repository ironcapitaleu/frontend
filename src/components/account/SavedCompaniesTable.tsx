import { X } from "lucide-react";
import { Link } from "react-router";

import {
	amountFormat,
	CHANGE_TONE_CLASS,
	changeTone,
	formatRatio,
	formatSignedRatio,
	MISSING,
	MISSING_INK,
} from "@/components/screener/format";
import { companyNote } from "@/components/screener/ScreenerTable.logic";
import { Button } from "@/components/ui/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/company/dates";
import { companyPath } from "@/lib/company/search";
import type { IsoDate } from "@/lib/company/types";
import {
	entryName,
	type SavedCompanyEntry,
} from "@/lib/savedItems/companyEntries";
import type { ScreenerRow } from "@/lib/screener/source";
import { cn } from "@/lib/utils";

/**
 * A table of saved companies with their figures of the last twelve months, the
 * date of the latest filing, and "Remove". The cell of the name leads to the company
 * page. A missing figure reads as `—`. A company without a row shows its CIK and no
 * link.
 *
 * Below 640 px, the ticker, the note of `companyNote`, the revenue, and the growth
 * stand under the name, and the other figures do not show.
 */
export function SavedCompaniesTable({
	entries,
	removing,
	onRemove,
}: {
	entries: readonly SavedCompanyEntry[];
	/** The CIK of each company whose removal runs. Its button is off. */
	removing: ReadonlySet<string>;
	/** Called with the entry and the button that the user pressed. */
	onRemove: (entry: SavedCompanyEntry, button: HTMLElement) => void;
}) {
	return (
		<Table aria-label="Saved companies">
			<TableHeader>
				<TableRow>
					<TableHead scope="col">Company</TableHead>
					{["Revenue", "Growth", "Net margin", "Latest filing"].map((title) => (
						<TableHead key={title} scope="col" className={FIGURE}>
							{title}
						</TableHead>
					))}
					<TableHead scope="col" className="text-right">
						<span className="sr-only">Action</span>
					</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{entries.map((entry) => {
					const { cik } = entry.company;
					const figures = figuresOf(entry.row);
					return (
						<TableRow key={cik}>
							<TableHead
								scope="row"
								className="relative py-2 whitespace-normal wrap-anywhere"
							>
								<CompanyName entry={entry} />
								{entry.row && <PhoneFigures row={entry.row} />}
							</TableHead>
							{Object.entries(figures).map(([key, { text, ink }]) => (
								<TableCell
									key={key}
									className={cn("font-monospace", FIGURE, ink)}
								>
									{text}
								</TableCell>
							))}
							<TableCell className="text-right">
								<Button
									variant="ghost"
									className={cn(
										"max-sm:size-11 pointer-coarse:min-h-11",
										// .btn-tactile sits outside the Tailwind layers, so a disabled button leaves it off.
										removing.has(cik)
											? "pointer-events-none opacity-50"
											: "btn-tactile",
									)}
									aria-label={`Remove ${entryName(entry)}`}
									disabled={removing.has(cik)}
									// Without this prop, the button loses the focus when the removal starts.
									focusableWhenDisabled
									onClick={(event) => onRemove(entry, event.currentTarget)}
								>
									<X aria-hidden className="sm:hidden" />
									<span className="max-sm:hidden">Remove</span>
								</Button>
							</TableCell>
						</TableRow>
					);
				})}
			</TableBody>
		</Table>
	);
}

/** The class of a column of figures, which a phone has no room for. */
const FIGURE = "hidden text-right sm:table-cell";

function CompanyName({ entry }: { entry: SavedCompanyEntry }) {
	const { row } = entry;
	if (row === null) {
		return (
			<>
				<span className="font-monospace">{entryName(entry)}</span>
				<div className="text-xs font-normal text-muted-foreground">
					We have no figures for this company today.
				</div>
			</>
		);
	}
	const { cik, name, ticker } = row;
	return (
		<Link
			to={companyPath({ cik, name, tickers: ticker === null ? [] : [ticker] })}
			// The pseudo-element spreads over the cell, so a tap beside the name counts too.
			className="flex items-baseline gap-2 rounded-sm underline-offset-4 outline-none after:absolute after:inset-0 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
		>
			<span>{name}</span>
			{/* The ticker stands first for the eye. The name comes first in the
			    accessible name, because it says more to a listener. */}
			{ticker && (
				<span className="-order-1 w-14 shrink-0 font-monospace text-xs font-normal text-muted-foreground max-sm:hidden">
					{ticker}
				</span>
			)}
		</Link>
	);
}

/** The lines under the name on a phone, which has no room for the columns. */
function PhoneFigures({ row }: { row: ScreenerRow }) {
	const { revenue, growth } = figuresOf(row);
	const marks = [row.ticker, companyNote(row)].filter((mark) => mark !== null);
	return (
		<div className="text-xs font-normal text-muted-foreground sm:hidden">
			{marks.length > 0 && (
				<div className="font-monospace">{marks.join(" · ")}</div>
			)}
			<div>
				Revenue{" "}
				<span className={cn("font-monospace", revenue.ink)}>
					{revenue.text}
				</span>{" "}
				· Growth{" "}
				<span className={cn("font-monospace", growth.ink)}>{growth.text}</span>
			</div>
		</div>
	);
}

interface FigureText {
	readonly text: string;
	readonly ink?: string;
}

/** The figures of `row` in the order of the columns. */
function figuresOf(row: ScreenerRow | null) {
	const write = (
		value: number | null | undefined,
		format: (value: number) => string,
	): FigureText =>
		value == null
			? { text: MISSING, ink: MISSING_INK }
			: { text: format(value) };
	const growth = row?.revenueGrowthTtm ?? null;
	return {
		revenue: write(row?.revenueTtm, amountFormat(row?.currency ?? "USD")),
		growth: {
			ink: CHANGE_TONE_CLASS[changeTone(growth && growth * 100)],
			...write(growth, formatSignedRatio),
		},
		netMargin: write(row?.netMarginTtm, formatRatio),
		latestFiling: row?.latestFiled
			? { text: formatDate(row.latestFiled as IsoDate) }
			: { text: MISSING, ink: MISSING_INK },
	} satisfies Record<string, FigureText>;
}
