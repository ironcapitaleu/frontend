import type { FiledReport, ReportForm } from "../../../lib/company/companyFile";
import type { IsoDate, Nullable } from "../../../lib/company/types";

/** The archive of filings on SEC EDGAR. */
const EDGAR_ARCHIVE = "https://www.sec.gov/Archives/edgar/data";

/** An accession number as EDGAR writes it, such as `0000320193-26-000026`. */
const ACCESSION_NUMBER = /^\d{10}-\d{2}-\d{6}$/;

/** A CIK of one to ten digits, such as `0000320193`. */
const CIK = /^\d{1,10}$/;

/** One row of card 5.1: a filing as the table prints it. */
export interface FilingRow {
	readonly accessionNumber: string;
	readonly form: ReportForm;
	/** Such as `FY2026` or `Q3 FY2026`. `null` when the file names no fiscal year or period. */
	readonly fiscalPeriod: Nullable<string>;
	readonly periodOfReport: Nullable<IsoDate>;
	readonly filedOn: IsoDate;
	/** The filing index on SEC EDGAR, or `null` when the CIK or the accession number is malformed. */
	readonly edgarUrl: Nullable<string>;
}

/** One chip of card 5.1: a form and the number of filings of that form. */
export interface FormCount {
	readonly form: ReportForm;
	readonly count: number;
}

/**
 * Builds the rows of card 5.1 from the filings of the company file with the
 * CIK `cik`. The rows run newest first by filing date, then by accession
 * number. A filing that the file lists twice gives one row.
 */
export function filingRows(
	cik: string,
	filings: readonly FiledReport[],
): FilingRow[] {
	const unique = new Map<string, FiledReport>();
	for (const filing of filings) {
		if (!unique.has(filing.accessionNumber)) {
			unique.set(filing.accessionNumber, filing);
		}
	}
	return [...unique.values()]
		.sort(
			(first, second) =>
				second.filedOn.localeCompare(first.filedOn) ||
				second.accessionNumber.localeCompare(first.accessionNumber),
		)
		.map((filing) => ({
			accessionNumber: filing.accessionNumber,
			form: filing.form,
			fiscalPeriod: fiscalPeriodLabel(filing),
			periodOfReport: filing.periodOfReport,
			filedOn: filing.filedOn,
			edgarUrl: edgarFilingIndexUrl(cik, filing.accessionNumber),
		}));
}

/**
 * Counts the rows of each form, in the order of the form names, so `10-K`
 * comes before `10-K/A` and `10-Q`. A form with no row gets no chip.
 */
export function formCounts(rows: readonly FilingRow[]): FormCount[] {
	const counts = new Map<ReportForm, number>();
	for (const { form } of rows) counts.set(form, (counts.get(form) ?? 0) + 1);
	return [...counts]
		.map(([form, count]) => ({ form, count }))
		.sort((first, second) => first.form.localeCompare(second.form));
}

/**
 * Returns the rows of `form`, or every row when `form` is `null`. The rows
 * keep their order.
 */
export function rowsOfForm(
	rows: readonly FilingRow[],
	form: Nullable<ReportForm>,
): readonly FilingRow[] {
	return form === null ? rows : rows.filter((row) => row.form === form);
}

/**
 * Builds the link to the filing index on SEC EDGAR, such as
 * `https://www.sec.gov/Archives/edgar/data/320193/000032019326000026/0000320193-26-000026-index.htm`.
 * It reads only the CIK and the accession number. It returns `null` when
 * either is malformed, so the page never links to a wrong address.
 */
export function edgarFilingIndexUrl(
	cik: string,
	accessionNumber: string,
): Nullable<string> {
	if (!CIK.test(cik) || !ACCESSION_NUMBER.test(accessionNumber)) return null;
	const folder = accessionNumber.replaceAll("-", "");
	return `${EDGAR_ARCHIVE}/${Number(cik)}/${folder}/${accessionNumber}-index.htm`;
}

/**
 * Labels the fiscal period that a filing names, such as `FY2026` or
 * `Q3 FY2026`, as the period labels of the page read. Returns `null` when the
 * file names no fiscal year or no fiscal period.
 */
function fiscalPeriodLabel({
	fiscalYear,
	fiscalPeriod,
}: FiledReport): Nullable<string> {
	if (fiscalYear === null || fiscalPeriod === null) return null;
	return fiscalPeriod === "FY"
		? `FY${fiscalYear}`
		: `${fiscalPeriod} FY${fiscalYear}`;
}
