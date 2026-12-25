import { MISSING, MISSING_INK } from "@/components/screener/format";
import type {
	CompanyFile,
	CompanyProfile,
	IndustryCompany,
} from "@/lib/company/companyFile";
import { formatDate } from "@/lib/company/dates";
import { pageSymbol } from "@/lib/company/search";
import { COMPANY_TABS, tabPath } from "@/lib/company/tabs";
import type { TabKey } from "@/lib/company/types";
import { cn } from "@/lib/utils";
import { filingRows } from "@/pages/company/tabs/filingsTable";
import { CompanyMasthead } from "./CompanyMasthead";
import { type LastYear, lastYearOf } from "./CompanySummary.logic";
import { type TabFigures, tabFiguresOf } from "./TabFigures.logic";

/** The number of filings that the summary lists. */
const FILING_COUNT = 5;

const SECTION_TITLE = "border-t-2 border-foreground pt-3 text-24";

/** A link that is at least 44 px high on a phone. */
const LINK =
	"inline-flex min-h-11 items-center underline underline-offset-4 hover:text-primary md:min-h-0";

/**
 * The look of `Table`, written once per table and not once per cell. The function renders this HTML
 * for each request, and the classes of `Table` on every cell make it several times larger and slower.
 */
const TABLE = [
	"w-full border-b border-foreground text-sm",
	"[&_th]:h-10 [&_th]:px-2 [&_th]:text-left [&_th]:whitespace-nowrap",
	"[&_td]:px-2 [&_td]:text-right [&_td]:whitespace-nowrap [&_td]:font-monospace [&_td]:tabular-nums",
	"[&_thead]:border-t-2 [&_thead]:border-b [&_thead]:border-foreground",
	"[&_thead_th]:font-semibold [&_thead_th]:text-muted-foreground",
	"[&_thead_th+th]:text-right [&_thead_th+th]:font-monospace",
	"[&_tbody_th]:font-normal [&_tbody_tr:nth-child(even)]:bg-stripe",
].join(" ");

/**
 * One tab of the company page for a reader without JavaScript, such as a crawler. It shows the
 * masthead, the links to the tabs, and the main figures of the last fiscal years. Overview, Filings,
 * and a tab without figures show the key figures of the last fiscal year and the links to the newest
 * SEC filings. Overview ends with the links to companies of the same industry. The function of the
 * company pages writes it into the HTML.
 *
 * A visitor with JavaScript never sees it. A script in `index.html` puts the class `js` on the
 * document before the first paint, and the class hides the summary. The app then shows the same
 * facts. The component uses no hook and no context, because the function renders it once to text.
 */
function CompanySummary({ file, tab }: { file: CompanyFile; tab: TabKey }) {
	const tables = tabFiguresOf(file, tab);
	return (
		<main className="[.js_&]:hidden w-full max-w-6xl mx-auto px-4 py-10 flex flex-col gap-6">
			<CompanyMasthead company={file.company} />
			<TabLinks company={file.company} current={tab} />
			{tables.length === 0 && <Overview file={file} />}
			{tab === "overview" && <SameIndustry companies={file.sameIndustry} />}
			{tables.map((figures) => (
				<FiguresTable
					key={figures.title}
					figures={figures}
					currency={file.company.currency}
				/>
			))}
		</main>
	);
}

/** The links to the six tabs, as in the tab strip of the app. A crawler finds the tabs through them. */
function TabLinks({
	company,
	current,
}: {
	company: CompanyProfile;
	current: TabKey;
}) {
	const symbol = pageSymbol(company);
	return (
		<nav aria-label="Company sections">
			<ul className="m-0 flex list-none flex-wrap gap-x-6 p-0">
				{COMPANY_TABS.map((tab) => (
					<li key={tab.key}>
						<a
							href={tabPath(symbol, tab)}
							aria-current={tab.key === current ? "page" : undefined}
							className={cn(LINK, "aria-[current=page]:font-medium")}
						>
							{tab.label}
						</a>
					</li>
				))}
			</ul>
		</nav>
	);
}

/** The key figures of the last fiscal year and the newest filings. */
function Overview({ file }: { file: CompanyFile }) {
	const lastYear = lastYearOf(file);
	return (
		<>
			{lastYear !== null && (
				<KeyFigures lastYear={lastYear} currency={file.company.currency} />
			)}
			<NewestFilings file={file} />
		</>
	);
}

/** One table of the main figures, one row per line and one column per fiscal year. */
function FiguresTable({
	figures: { title, years, rows },
	currency,
}: {
	figures: TabFigures;
	currency: string;
}) {
	return (
		<section className="flex flex-col gap-3">
			<h2 className={SECTION_TITLE}>{title}</h2>
			<p className="text-sm text-muted-foreground">
				By fiscal year, in {currency}
			</p>
			<div className="overflow-x-auto">
				<table className={TABLE}>
					<thead>
						<tr>
							<th scope="col">Fiscal year</th>
							{years.map(({ endsOn, label }) => (
								<th key={endsOn} scope="col">
									{label}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{rows.map(({ key, name, values }) => (
							<tr key={key}>
								<th scope="row">{name}</th>
								{years.map(({ endsOn }, year) => (
									<td
										key={endsOn}
										className={
											values[year] === MISSING ? MISSING_INK : undefined
										}
									>
										{values[year]}
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</section>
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
									<a href={edgarUrl} className={LINK}>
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

/** The links to companies of the same industry, as in card 1.9 of the app. */
function SameIndustry({
	companies,
}: {
	companies: readonly IndustryCompany[];
}) {
	if (companies.length === 0) {
		return null;
	}
	return (
		<section className="flex flex-col gap-3">
			<h2 className={SECTION_TITLE}>Companies in the Same Industry</h2>
			<ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm">
				{companies.map(({ ticker, name }) => (
					<li key={ticker}>
						<a href={`/companies/${ticker}`} className={LINK}>
							{name} ({ticker})
						</a>
					</li>
				))}
			</ul>
		</section>
	);
}

export { CompanySummary };
