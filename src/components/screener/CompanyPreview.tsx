import { ChevronDown, ChevronUp } from "lucide-react";
import { useId, useMemo, useRef } from "react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetBody,
	SheetContent,
	SheetDescription,
	SheetTitle,
} from "@/components/ui/sheet";
import type { ScreenerRow } from "@/lib/screener/source";
import { cn } from "@/lib/utils";

import { placeIn, type Standing, standingsOf } from "./CompanyPreview.logic";
import { MarkedDistribution } from "./Distribution";
import { comparableRows, type FilterState } from "./screener.logic";

/** Props for {@link CompanyPreview}. */
interface CompanyPreviewProps {
	/**
	 * The company to preview. `null` renders nothing. Keep the row set until
	 * the close transition ends, or the panel disappears without its exit
	 * animation and focus does not return to the row.
	 */
	row: ScreenerRow | null;
	/**
	 * Whether `/companies/:symbol` shows this company, or `null` while that is
	 * not known yet. Without a page, the footer shows the link as unavailable
	 * instead of leading to the missing state.
	 */
	hasCompanyPage: boolean | null;
	/** The companies of the screener. The preview compares with the active ones only. */
	companies: readonly ScreenerRow[];
	/** The companies that match every filter, in the order of the table. The buttons step through them. */
	results: readonly ScreenerRow[];
	/** Called with the CIK of the company to preview when the reader steps. */
	onStep: (cik: string) => void;
	/** The filters of the screener. The line of a figure names its range. */
	filters: FilterState;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

/**
 * A side sheet that previews one company from the result list.
 *
 * The first line names the place of the company in the results, with a button
 * for the previous and the next one. The last company leads to the first one.
 * The name is the one serif title in the sheet (`font-classic`). Below it, a
 * mono line names the ticker, the CIK, and the end of the TTM period. "Against
 * all active companies" holds one line per default column of the table: the
 * distribution with a marker at this company, the share of companies that sit
 * lower, the value, and the range of an active filter. An amount compares with
 * the companies in the same currency. The footer links to the
 * company page, or shows a disabled button and "Company page coming soon" when
 * the company has no page. While `hasCompanyPage` is `null`, the button is
 * disabled and has no caption.
 */
function CompanyPreview({
	row,
	hasCompanyPage,
	companies,
	results,
	onStep,
	filters,
	open,
	onOpenChange,
}: CompanyPreviewProps) {
	const unavailableId = useId();
	const nextButton = useRef<HTMLButtonElement>(null);
	if (!row) return null;
	const place = placeIn(results, row.cik);

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				// Enter then walks down the results. Without the button, the sheet
				// picks its first control.
				initialFocus={() => nextButton.current}
			>
				<SheetBody className="flex flex-col gap-0 p-0">
					<header className="flex flex-col gap-1 border-b border-border p-6 pt-4">
						{/* The line is as high as the close button beside it. */}
						<div className="mb-1 flex min-h-9 items-center justify-between gap-3 pr-12 pointer-coarse:min-h-11">
							{place === null ? null : (
								<p
									aria-live="polite"
									aria-atomic="true"
									className="text-left text-sm text-muted-foreground"
								>
									<span className="sr-only">{row.name}, </span>
									<span className="font-monospace">
										{place.position.toLocaleString("en-US")}
									</span>{" "}
									of{" "}
									<span className="font-monospace">
										{place.total.toLocaleString("en-US")}
									</span>
								</p>
							)}
							{place === null || place.total === 1 ? null : (
								<div className="flex gap-2">
									<Button
										variant="outline"
										size="icon-lg"
										className="btn-tactile pointer-coarse:size-11"
										aria-label="Previous company"
										onClick={() => onStep(place.previous.cik)}
									>
										<ChevronUp aria-hidden="true" />
									</Button>
									<Button
										ref={nextButton}
										variant="outline"
										size="icon-lg"
										className="btn-tactile pointer-coarse:size-11"
										aria-label="Next company"
										onClick={() => onStep(place.next.cik)}
									>
										<ChevronDown aria-hidden="true" />
									</Button>
								</div>
							)}
						</div>
						<SheetTitle className="font-classic text-4xl font-medium">
							{row.name}
						</SheetTitle>
						<SheetDescription className="text-left font-monospace text-base">
							{identityLine(row)}
						</SheetDescription>
					</header>
					<Standings row={row} companies={companies} filters={filters} />
				</SheetBody>
				<footer className="border-t border-border p-6">
					{hasCompanyPage && row.ticker !== null ? (
						// `Button` renders the router link, so the element keeps its
						// link role. Passing `nativeButton={false}` here gives it the
						// button role instead.
						<Button
							variant="inverted"
							className="btn-tactile h-11 w-full text-lg"
							render={<Link to={`/companies/${row.ticker}`} />}
						>
							Open company page
						</Button>
					) : (
						<div className="flex flex-col gap-2">
							{/* No `.btn-tactile` here: it carries `cursor-pointer` and a
							    hover lift, and `:hover` still matches a disabled button. */}
							<Button
								variant="inverted"
								className="h-11 w-full text-lg"
								disabled
								aria-describedby={
									hasCompanyPage === null ? undefined : unavailableId
								}
							>
								Open company page
							</Button>
							{hasCompanyPage === false && (
								<p
									id={unavailableId}
									className="text-center text-base text-muted-foreground"
								>
									Company page coming soon
								</p>
							)}
						</div>
					)}
				</footer>
			</SheetContent>
		</Sheet>
	);
}

/** The part "Against all active companies". It counts only while the sheet is open. */
function Standings({
	row,
	companies,
	filters,
}: Pick<CompanyPreviewProps, "companies" | "filters"> & { row: ScreenerRow }) {
	const standingsId = useId();
	const activeCompanies = useMemo(
		() => companies.filter((company) => company.active),
		[companies],
	);

	return (
		<section aria-labelledby={standingsId} className="p-6">
			<h3 id={standingsId} className="font-sans-serif text-base font-semibold">
				Against all active companies
			</h3>
			<p className="text-left text-sm text-muted-foreground">
				The marker is this company. The percentage counts the companies that
				report the figure. An amount compares within one currency only.
				{row.currency === "USD"
					? null
					: ` Amounts are in ${row.currency} and not converted.`}
			</p>
			<ul className="mt-2">
				{standingsOf(row, activeCompanies, filters).map((standing) => (
					<StandingLine
						key={standing.field}
						standing={standing}
						companies={comparableRows(
							activeCompanies,
							standing.field,
							row.currency,
						)}
						value={row[standing.field]}
					/>
				))}
			</ul>
		</section>
	);
}

/** One figure of the company: its name and share, the distribution, and the value. */
function StandingLine({
	standing: { field, label, text, ink, note, filter },
	companies,
	value,
}: {
	standing: Standing;
	companies: readonly ScreenerRow[];
	value: number | null;
}) {
	return (
		<li className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_6rem] items-end gap-3 border-b border-border py-2">
			<div>
				<p className="text-left text-sm leading-snug">{label}</p>
				<p className="text-left text-xs text-muted-foreground">{note}</p>
			</div>
			<MarkedDistribution field={field} rows={companies} marked={value} />
			<div className="text-right">
				<p className={cn("text-right font-monospace text-sm font-medium", ink)}>
					{text}
				</p>
				{filter === null ? null : (
					<p className="text-right text-xs text-muted-foreground">
						filter {filter}
					</p>
				)}
			</div>
		</li>
	);
}

/**
 * The mono line under the name, such as
 * `AAPL · CIK 0000320193 · TTM to 2026-09-27`. A missing ticker or quarter
 * end leaves its part out.
 */
export function identityLine(row: ScreenerRow): string {
	return [
		row.ticker,
		`CIK ${row.cik}`,
		row.latestQuarterEnd === null ? null : `TTM to ${row.latestQuarterEnd}`,
	]
		.filter((part) => part !== null)
		.join(" · ");
}

export { CompanyPreview, type CompanyPreviewProps };
