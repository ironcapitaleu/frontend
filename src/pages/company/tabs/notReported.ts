import type { CompanyFile } from "../../../lib/company/companyFile";
import type { StatementLayout } from "../../../lib/company/statementLayouts";
import type { Nullable, StatementKey } from "../../../lib/company/types";

/** The note of card 1.2 when the latest annual report has no operating income. */
export const NO_OPERATING_MARGIN_NOTE =
	"The latest annual report shows no operating income, so the year of that report has no operating margin.";

/**
 * Returns the accession number of the annual report that proves that the
 * company does not report `concept`, or `null` when the file holds no proof.
 */
export function notReportedIn(
	{ notReported }: CompanyFile,
	concept: string,
): Nullable<string> {
	return (
		notReported.find((entry) => entry.concept === concept)?.accessionNumber ??
		null
	);
}

/** The lines of a statement that the latest annual report provably does not report. */
export interface NotReportedLines {
	/** The names of the lines, top to bottom, such as `Cash and equivalents`. Holds at least one. */
	readonly labels: readonly string[];
	/** The accession number of the annual report. */
	readonly accessionNumber: string;
}

/** The lines per share of the income statement, which no layout holds. */
const PER_SHARE_LINES = [
	{ concept: "EarningsPerShareBasic", label: "Basic EPS" },
	{ concept: "EarningsPerShareDiluted", label: "Diluted EPS" },
];

/**
 * Returns the lines of `statement` that card 2.1 names under the table, or
 * `null` when the file proves none. A line without a row in the statement is
 * left out, such as the operating income of a bank. One report proves every
 * line, because the file reads only the latest annual report.
 */
export function notReportedLines(
	file: CompanyFile,
	layout: StatementLayout,
	statement: StatementKey,
): Nullable<NotReportedLines> {
	const rows = [
		...layout[statement].filter(({ kind }) => kind === "concept"),
		...(statement === "income" ? PER_SHARE_LINES : []),
	].filter(({ concept }) => notReportedIn(file, concept) !== null);
	const accessionNumber =
		rows[0] === undefined ? null : notReportedIn(file, rows[0].concept);
	return accessionNumber === null
		? null
		: { labels: rows.map(({ label }) => label), accessionNumber };
}
