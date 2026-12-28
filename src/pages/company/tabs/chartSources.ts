import type { ValueFacts } from "../../../components/company/ValueFactsSheet";
import type { CompanyFile } from "../../../lib/company/companyFile";
import type { DrawnSource } from "../../../lib/company/sourceLines";
import type { Nullable } from "../../../lib/company/types";
import { edgarFilingIndexUrl } from "./filingsTable";

/** The values that a chart draws: one point of each series in each period. */
export interface DrawnValues {
	readonly periods: readonly { readonly end: string }[];
	readonly series: readonly {
		readonly key: string;
		readonly points: readonly {
			readonly value: Nullable<number>;
			/** `true` when the value rests on a derived quarter. */
			readonly derived?: boolean;
		}[];
	}[];
}

/**
 * Returns the filings behind each value that a chart draws, one entry per
 * value. `factsOf` gives the filed facts of the series `key` in the period that
 * ends on `end`. A value without known facts has the filings `null`. A value of
 * a derived quarter counts as calculated, even when its facts are not known.
 */
export function chartSources(
	file: CompanyFile,
	{ periods, series }: DrawnValues,
	factsOf: (key: string, end: string) => Nullable<ValueFacts>,
): DrawnSource[] {
	const filingAt = new Map(
		file.filings.map(({ accessionNumber }) => [
			edgarFilingIndexUrl(file.company.cik, accessionNumber),
			accessionNumber,
		]),
	);
	return series.flatMap(({ key, points }) =>
		periods.flatMap(({ end }, index) => {
			const { value, derived = false } = points[index];
			if (value === null) return [];
			const facts = factsOf(key, end);
			return {
				filings: facts && filingsOf(facts, filingAt),
				isCalculated: derived || (facts !== null && isCalculated(facts)),
			};
		}),
	);
}

/**
 * Returns the filings of the facts that count. Returns `null` when our data
 * lacks an amount or its fact, or when the file does not list a filing.
 */
function filingsOf(
	{ facts, parts, lacksAmount = false }: ValueFacts,
	filingAt: ReadonlyMap<Nullable<string>, string>,
): Nullable<string[]> {
	if (lacksAmount || parts.some(({ origin }) => origin === null)) return null;
	const steps = parts.flatMap(({ origin }) => origin?.steps ?? []);
	// A row does not say whether its fact counts. The steps hold only facts that count.
	const counted = facts.filter((row) =>
		steps.some(
			(step) =>
				step.period === row.period &&
				step.facts.some(
					({ name, value }) => name === row.name && value === row.value,
				),
		),
	);
	const filings = counted.flatMap(({ url }) => filingAt.get(url) ?? []);
	return filings.length === 0 || filings.length < counted.length
		? null
		: filings;
}

/** Whether a value rests on more than one filed amount, such as a margin or a fourth quarter, or on a split. */
function isCalculated({
	parts,
	lines,
	lacksAmount = false,
}: ValueFacts): boolean {
	const amounts = parts.flatMap(
		({ origin }) => origin?.steps.flatMap(({ facts }) => facts) ?? [],
	);
	return (
		lacksAmount || lines !== undefined || parts.length > 1 || amounts.length > 1
	);
}
