import type {
	PartRow,
	ValueFacts,
} from "../../../components/company/ValueFactsSheet";
import type {
	CompanyFile,
	SegmentAxis,
	SegmentOrigin,
} from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import { formatPercent } from "./chartSeries";
import {
	chartParts,
	productsIn,
	type SegmentPart,
	type SegmentSortField,
	segmentMargin,
} from "./segmentCards";
import type { DrawnSource } from "./sourceLines";
import {
	type Calculation,
	exactAmount,
	factRows,
	memberName,
	originRows,
} from "./valueFacts";

/** The name of each measure that a company files per segment. */
const MEASURE_NAMES = {
	revenue: "Revenue",
	operatingIncome: "Operating income",
} as const;

type FiledMeasure = keyof typeof MEASURE_NAMES;

/** One amount of a segment in one year, with the calculation behind it. */
interface SegmentAmount {
	readonly name: string;
	readonly measure: FiledMeasure;
	readonly value: number;
	/** `null` when the facts of the amount are not known. */
	readonly calculation: Nullable<Calculation>;
}

/** The parts and the measure that a segment chart draws. */
interface DrawnChart {
	readonly axis: SegmentAxis;
	/** The business segment whose parts the chart shows, or `null`. */
	readonly parent: Nullable<string>;
	readonly measure: SegmentSortField;
}

/**
 * Returns the filings behind each value that a segment chart draws, one entry
 * per value. A value that adds or divides several filed amounts is calculated.
 */
export function segmentSources(
	file: CompanyFile,
	known: readonly SegmentOrigin[],
	chart: DrawnChart,
): DrawnSource[] {
	const { years, parts } = chartParts(file, chart.axis, chart.parent);
	return parts.flatMap((part) =>
		years.flatMap(({ endsOn }, index) => {
			if (drawnValue(part, chart.measure, index) === null) return [];
			const calculations = filedMeasures(chart.measure)
				.flatMap((filed) =>
					amountsOf(file, part, filed, known, chart.axis, endsOn),
				)
				.map(({ calculation }) => calculation);
			const filings = calculations.flatMap((calculation) =>
				(calculation?.add ?? []).map(({ accessionNumber }) => accessionNumber),
			);
			return {
				filings: calculations.includes(null) ? null : filings,
				isCalculated: calculations.length > 1,
			};
		}),
	);
}

/**
 * Returns the filed facts and the calculation behind one value of a segment
 * chart. The value is the one of the part `key` in the fiscal year that ends on
 * `endsOn`. Returns `null` when the chart has no value there. A margin divides
 * the operating income by the revenue. The part "Other" adds the segments that
 * it folds, and a product adds the business segments that report it. An amount
 * without an entry in `known` has the origin `null`.
 */
export function segmentFacts(
	file: CompanyFile,
	known: readonly SegmentOrigin[],
	chart: DrawnChart,
	key: string,
	endsOn: string,
): ValueFacts | null {
	const { years, parts } = chartParts(file, chart.axis, chart.parent);
	const index = years.findIndex((year) => year.endsOn === endsOn);
	const part = parts.find((entry) => entry.key === key);
	if (index === -1 || part === undefined) return null;
	const { measure } = chart;
	const value = drawnValue(part, measure, index);
	if (value === null) return null;
	const amount = exactAmount(file.company.currency);
	const measures = filedMeasures(measure);
	const amounts = measures.flatMap((filed) =>
		amountsOf(file, part, filed, known, chart.axis, endsOn),
	);
	return {
		value: measure === "margin" ? formatPercent(value) : amount(value),
		facts: factRows(
			file,
			amounts.flatMap(({ calculation }) => calculation ?? []),
			amount,
		),
		parts: amounts.map(
			({ name, measure: filed, value: filedValue, calculation }): PartRow => ({
				name,
				operator: operatorOf(filed, measure),
				value: amount(filedValue),
				origin: calculation && originRows(calculation, amount),
			}),
		),
		...(measure === "margin" &&
			(part.folded !== undefined || amounts.length > measures.length) && {
				// The sums divide, not the last segment of the list.
				lines: measures.map((filed) => ({
					name: `${MEASURE_NAMES[filed]} of all segments in "${part.name}"`,
					operator: operatorOf(filed, measure),
					value: amount(part[filed][index] ?? 0),
				})),
			}),
	};
}

/** Returns the value that a chart of `measure` draws for `part` in the year at `index`. */
function drawnValue(
	part: SegmentPart,
	measure: SegmentSortField,
	index: number,
): Nullable<number> {
	return measure === "margin"
		? segmentMargin(part.revenue[index], part.operatingIncome[index])
		: part[measure][index];
}

/** Returns the filed measures that give `measure`. */
function filedMeasures(measure: SegmentSortField): readonly FiledMeasure[] {
	return measure === "margin" ? ["operatingIncome", "revenue"] : [measure];
}

/** Returns the sign of an amount: the revenue divides in a margin, and every other amount adds. */
function operatorOf(filed: FiledMeasure, shown: SegmentSortField) {
	return shown === "margin" && filed === "revenue" ? "÷" : "+";
}

/**
 * Returns the amounts that give `measure` of `part` in one year: its own, one per
 * segment that it folds, or one per business segment that reports the product.
 */
function amountsOf(
	file: CompanyFile,
	part: SegmentPart,
	measure: FiledMeasure,
	known: readonly SegmentOrigin[],
	axis: SegmentAxis,
	yearEnd: string,
): readonly SegmentAmount[] {
	return (part.folded ?? [part]).flatMap((segment) => {
		const entries = entriesOf(file, segment, axis, yearEnd, measure);
		return entries.map(({ entry, value }) => {
			const origin = known.find(
				(candidate) =>
					candidate.axis === axis &&
					candidate.member === entry.member &&
					candidate.parentMember === entry.parentMember &&
					candidate.measure === measure &&
					candidate.yearEnd === yearEnd,
			);
			const names = [
				MEASURE_NAMES[measure],
				part.folded && memberName(file, entry.member, yearEnd),
				entries.length > 1 &&
					entry.parentMember !== null &&
					memberName(file, entry.parentMember, yearEnd),
			];
			return {
				name: names.filter(Boolean).join(", "),
				measure,
				value,
				calculation:
					origin === undefined
						? null
						: {
								rules: [origin.rule],
								add: [origin.fact],
								subtract: [],
								leftOut: [],
							},
			};
		});
	});
}

/** Returns the entries of the file that add up to `measure` of `segment` in one year, each with its value. */
function entriesOf(
	{ segments: { fiscalYears, segments } }: CompanyFile,
	segment: SegmentPart,
	axis: SegmentAxis,
	yearEnd: string,
	measure: FiledMeasure,
) {
	const year = fiscalYears.findIndex(({ endsOn }) => endsOn === yearEnd);
	const ofAxis = segments.filter((entry) => entry.axis === axis);
	const counted =
		axis === "product"
			? productsIn(ofAxis, year)
			: ofAxis.filter((entry) => entry.parentMember === segment.parentMember);
	return counted
		.filter((entry) => entry.member === segment.key)
		.flatMap((entry) => {
			const value = entry[measure][year];
			return value === null ? [] : [{ entry, value }];
		});
}
