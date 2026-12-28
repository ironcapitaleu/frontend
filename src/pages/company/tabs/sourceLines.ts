import type { FiledReport, ReportForm } from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";

/** What one drawn value of a chart rests on. */
export interface DrawnSource {
	/** The accession numbers of the filings behind the value, or `null` when one of its amounts has no known filing. */
	readonly filings: Nullable<readonly string[]>;
	/** Whether we calculate the value from several filed amounts, such as a margin. */
	readonly isCalculated: boolean;
}

/** The sources of a chart of filed amounts and amounts that we calculate, such as the parts of the liabilities, when no filing is known. */
export const SOME_CALCULATED: readonly DrawnSource[] = [
	{ filings: null, isCalculated: true },
	{ filings: null, isCalculated: false },
];

/** The lines at the foot of a saved chart that say where its numbers come from. */
export interface SourceLines {
	/** Names the filings, such as `Source: 10 annual reports (10-K) filed with the SEC, 2017 to 2026`. */
	readonly source: string;
	/** Says that we calculated values, or `null` when the chart draws only filed amounts. */
	readonly note: Nullable<string>;
	/** The address of the page, after `Check each number:` when the page names the filing of every value. */
	readonly address: string;
}

/** The first line for a chart with a value whose filing is not known. */
export const UNKNOWN_SOURCE = "Source: SEC filings";

/** A filed report. Its form can be one that no company file lists, such as `20-F`. */
interface NamedReport extends Pick<FiledReport, "accessionNumber" | "filedOn"> {
	readonly form: string;
}

/** A form that a company file can list, without its amendments. */
type ListedForm = Exclude<ReportForm, `${string}/A`>;

/** The word for each form, without its amendments. The type demands a word for every {@link ListedForm}. */
const FORM_WORDS: Readonly<Record<ListedForm | "20-F" | "40-F", string>> = {
	"10-K": "annual",
	"10-Q": "quarterly",
	"10-KT": "transition",
	"10-QT": "transition",
	"20-F": "annual",
	"40-F": "annual",
};

/**
 * Writes the lines at the foot of a saved chart from the filings behind its
 * drawn values. It counts each filing once. The years are those in which the
 * reports were filed. If one drawn value has no known filing, the first line
 * reads {@link UNKNOWN_SOURCE}, so it never claims a count that the data does
 * not prove.
 *
 * @param address - The address of the page, without the scheme.
 */
export function sourceLines(
	drawn: readonly DrawnSource[],
	reports: readonly NamedReport[],
	address: string,
): SourceLines {
	const note = calculatedNote(drawn);
	const numbers = new Set(drawn.flatMap(({ filings }) => filings ?? []));
	const found = [...numbers].map((number) =>
		reports.find(({ accessionNumber }) => accessionNumber === number),
	);
	const known = found.filter((report) => report !== undefined);
	if (
		known.length === 0 ||
		known.length < found.length ||
		drawn.some(({ filings }) => filings === null)
	) {
		return { source: UNKNOWN_SOURCE, note, address };
	}
	const forms = known.map(({ form }) => form);
	const years = known.map(({ filedOn }) => filedOn.slice(0, 4)).sort();
	return {
		source: `Source: ${reportsText(forms)} filed with the SEC${yearsText(years)}`,
		note,
		address: `Check each number: ${address}`,
	};
}

/** Counts the reports of each form, most first, such as `9 quarterly (10-Q) and 3 annual reports (10-K)`. */
function reportsText(forms: readonly string[]): string {
	const counts = new Map<string, number>();
	for (const form of forms) counts.set(form, (counts.get(form) ?? 0) + 1);
	const kinds = [...counts].sort(
		([firstForm, first], [secondForm, second]) =>
			second - first || firstForm.localeCompare(secondForm),
	);
	const texts = kinds.map(([form, count], index) => {
		const noun = count === 1 ? "report" : "reports";
		const isLast = index === kinds.length - 1;
		return `${count} ${formWord(form)} ${isLast ? `${noun} ` : ""}(${form})`;
	});
	return new Intl.ListFormat("en-US").format(texts);
}

/** The word for a form, such as `annual` for `10-K` and `amended annual` for `10-K/A`. A form without a word reads "other". */
function formWord(form: string): string {
	const base = form.replace(/\/A$/, "");
	const words: Readonly<Record<string, string>> = FORM_WORDS;
	const word = words[base] ?? "other";
	return base === form ? word : `amended ${word}`;
}

/** Writes the span of the sorted `years`, such as `, 2017 to 2026`, or ` in 2026` for one year. */
function yearsText(years: readonly string[]): string {
	const first = years[0];
	const last = years[years.length - 1];
	return first === last ? ` in ${last}` : `, ${first} to ${last}`;
}

function calculatedNote(drawn: readonly DrawnSource[]): Nullable<string> {
	if (!drawn.some(({ isCalculated }) => isCalculated)) return null;
	return drawn.every(({ isCalculated }) => isCalculated)
		? "Arkadic calculated the values from the filings."
		: "Arkadic calculated some of the values from the filings.";
}
