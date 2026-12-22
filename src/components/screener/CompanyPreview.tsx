import { useId } from "react";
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

import { keyFigures, whyItMatched } from "./CompanyPreview.logic";
import type { FilterState } from "./screener.logic";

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
	/** The filters of the screener. Each active filter adds a line to "Why it matched". */
	filters: FilterState;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

/**
 * A side sheet that previews one company from the result list.
 *
 * The name is the one serif title in the sheet (`font-classic`). Below it, a
 * mono line names the ticker, the CIK, and the end of the TTM period. "Why it
 * matched" lists each active filter with the value of the company and the
 * bound, and does not show while no filter is active. The key figures show
 * the 15 gold columns of the table in a three-column grid. The footer links to the company page, or shows a disabled button and "Company
 * page coming soon" when the company has no page. While `hasCompanyPage` is
 * `null`, the button is disabled and has no caption.
 */
function CompanyPreview({
	row,
	hasCompanyPage,
	filters,
	open,
	onOpenChange,
}: CompanyPreviewProps) {
	const unavailableId = useId();
	const whyId = useId();
	const figuresId = useId();
	if (!row) return null;
	const reasons = whyItMatched(row, filters);

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent side="right">
				<SheetBody className="flex flex-col gap-0 p-0">
					<header className="flex flex-col gap-1 border-b border-border p-6 pr-16">
						<SheetTitle className="font-classic text-4xl font-medium">
							{row.name}
						</SheetTitle>
						<SheetDescription className="text-left font-monospace text-base">
							{identityLine(row)}
						</SheetDescription>
					</header>
					<div className="flex flex-col gap-6 p-6">
						{reasons.length > 0 && (
							<section aria-labelledby={whyId} className="flex flex-col gap-2">
								<h2
									id={whyId}
									className="font-sans-serif text-sm font-medium tracking-wider uppercase"
								>
									Why it matched
								</h2>
								<ul className="flex flex-col gap-1 text-base">
									{reasons.map((reason) => (
										<li key={reason.label}>
											{reason.label}{" "}
											<span className="font-monospace">{reason.value}</span>,
											filter{" "}
											<span className="font-monospace">{reason.bound}</span>
										</li>
									))}
								</ul>
							</section>
						)}
						<section
							aria-labelledby={figuresId}
							className="flex flex-col gap-3 border-t-2 border-foreground pt-2"
						>
							<h2
								id={figuresId}
								className="font-sans-serif text-sm font-medium tracking-wider uppercase"
							>
								Key figures
							</h2>
							<p className="text-sm text-muted-foreground">
								Flows over the TTM period, balances at the latest quarter end.
							</p>
							<dl className="grid grid-cols-3 gap-x-3 gap-y-3 sm:gap-x-4">
								{keyFigures(row).map((figure) => (
									<div key={figure.field} className="flex flex-col">
										<dt className="text-sm text-muted-foreground">
											{figure.label}
										</dt>
										<dd
											className={cn(
												"font-monospace text-sm font-medium sm:text-base",
												figure.ink,
											)}
										>
											{figure.text}
										</dd>
									</div>
								))}
							</dl>
						</section>
					</div>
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
