import type { CompanyFile } from "@/lib/company/companyFile";
import { formatDate } from "@/lib/company/dates";
import { filingRows } from "@/pages/company/tabs/filingsTable";
import { CompanyMasthead } from "./CompanyMasthead";
import { type LastYear, lastYearOf } from "./CompanySummary.logic";

/** The number of filings that the summary lists. */
const FILING_COUNT = 5;

const SECTION_TITLE = "border-t-2 border-foreground pt-3 text-24";

/**
 * The company page before the app runs: the masthead, the key figures of the last fiscal year, and
 * the links to the newest SEC filings. The function of the company pages writes it into the HTML,
 * so a reader without JavaScript gets the facts of the page. The app replaces it when it starts.
 *
 * An empty bar has the height of the site header, so the masthead keeps its place when the app
 * takes over. The component uses no hook and no context, because the function renders it once to
 * text.
 */
function CompanySummary({ file }: { file: CompanyFile }) {
	const lastYear = lastYearOf(file);
	return (
		<>
			<div
				aria-hidden="true"
				className="h-16 box-content border-b-2 border-border"
			/>
			<main className="w-full max-w-6xl mx-auto px-4 py-10 flex flex-col gap-6">
				<CompanyMasthead company={file.company} />
				{lastYear !== null && (
					<KeyFigures lastYear={lastYear} currency={file.company.currency} />
				)}
				<NewestFilings file={file} />
			</main>
		</>
	);
}

/** The figures of one fiscal year, under a caption that names the year and the currency. */
function KeyFigures({
	lastYear: { period, figures },
	currency,
}: {
	lastYear: LastYear;
	currency: string;
}) {
	return (
		<section className="flex flex-col gap-3">
			<h2 className={SECTION_TITLE}>Key figures</h2>
			<p className="text-sm text-muted-foreground">
				{period.label}, the fiscal year to {formatDate(period.endsOn)}, in{" "}
				{currency}
			</p>
			<dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
				{figures.map(({ name, value }) => (
					<div key={name} className="flex flex-col gap-1">
						<dt className="text-sm text-muted-foreground">{name}</dt>
						<dd className="font-monospace text-xl tabular-nums">{value}</dd>
					</div>
				))}
			</dl>
		</section>
	);
}

/** The links to the newest filings on SEC EDGAR. A company without a filing has no section. */
function NewestFilings({ file: { company, filings } }: { file: CompanyFile }) {
	const rows = filingRows(company.cik, filings).slice(0, FILING_COUNT);
	if (rows.length === 0) {
		return null;
	}
	return (
		<section className="flex flex-col gap-3">
			<h2 className={SECTION_TITLE}>Newest SEC filings</h2>
			<ul className="m-0 flex list-none flex-col gap-2 p-0 font-monospace text-sm">
				{rows.map(
					({ accessionNumber, form, fiscalPeriod, filedOn, edgarUrl }) => {
						const label = [
							form,
							fiscalPeriod,
							`filed on ${formatDate(filedOn)}`,
						]
							.filter((part) => part !== null)
							.join(", ");
						return (
							<li key={accessionNumber}>
								{edgarUrl === null ? (
									label
								) : (
									<a
										href={edgarUrl}
										className="underline underline-offset-4 hover:text-primary"
									>
										{label}
									</a>
								)}
							</li>
						);
					},
				)}
			</ul>
		</section>
	);
}

export { CompanySummary };
