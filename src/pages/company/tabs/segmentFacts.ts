import type {
	PartRow,
	ValueFacts,
} from "../../../components/company/ValueFactsSheet";
import type {
	CompanyFile,
	FiscalPeriod,
	SegmentAxis,
	SegmentOrigin,
} from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import { formatPercent } from "./chartSeries";
import {
	chartParts,
	type SegmentPart,
	type SegmentSortField,
	segmentMargin,
} from "./segmentCards";
import {
	type Calculation,
	exactAmount,
	factRows,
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

/**
 * Returns the filed facts and the calculation behind one value of a segment
 * chart. The value is the one of the part `key` in the fiscal year that ends on
 * `endsOn`. Returns `null` when the chart has no value there. A margin divides the operating
 * income by the revenue. The part "Other" adds the segments that it folds. An
 * amount has the origin `null` when no entry in `known` holds the same value for it.
 */
export function segmentFacts(
	file: CompanyFile,
	known: readonly SegmentOrigin[],
	chart: {
		readonly axis: SegmentAxis;
		/** The business segment whose parts the chart shows, or `null`. */
		readonly parent: Nullable<string>;
		readonly measure: SegmentSortField;
	},
	key: string,
	endsOn: string,
): ValueFacts | null {
	const { years, parts } = chartParts(file, chart.axis, chart.parent);
	const index = years.findIndex((year) => year.endsOn === endsOn);
	const part = parts.find((entry) => entry.key === key);
	if (index === -1 || part === undefined) return null;
	const { measure } = chart;
	const value =
		measure === "margin"
			? segmentMargin(part.revenue[index], part.operatingIncome[index])
			: part[measure][index];
	if (value === null) return null;
	const amount = exactAmount(file.company.currency);
	const measures: readonly FiledMeasure[] =
		measure === "margin" ? ["operatingIncome", "revenue"] : [measure];
	const amounts = measures.flatMap((filed) =>
		amountsOf(part, filed, known, chart.axis, years[index], index),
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
			part.folded !== undefined && {
				// The sums divide, not the last segment of the list.
				lines: measures.map((filed) => ({
					name: `${MEASURE_NAMES[filed]} of all segments in "${part.name}"`,
					operator: operatorOf(filed, measure),
					value: amount(part[filed][index] ?? 0),
				})),
			}),
	};
}

/** Returns the sign of an amount: the revenue divides in a margin, and every other amount adds. */
function operatorOf(filed: FiledMeasure, shown: SegmentSortField) {
	return shown === "margin" && filed === "revenue" ? "÷" : "+";
}

/** Returns the amounts that give `measure` of `part` in one year: its own, or one per segment that it folds. */
function amountsOf(
	part: SegmentPart,
	measure: FiledMeasure,
	known: readonly SegmentOrigin[],
	axis: SegmentAxis,
	year: FiscalPeriod,
	index: number,
): readonly SegmentAmount[] {
	const { folded } = part;
	return (folded ?? [part]).flatMap((segment) => {
		const value = segment[measure][index];
		if (value === null) return [];
		const origin = known.find(
			(entry) =>
				entry.axis === axis &&
				entry.member === segment.key &&
				entry.parentMember === segment.parentMember &&
				entry.measure === measure &&
				entry.yearEnd === year.endsOn &&
				// A product can add up its segments next to a filed zero of the whole company.
				entry.fact.value === value,
		);
		const name = MEASURE_NAMES[measure];
		return [
			{
				name: folded === undefined ? name : `${name}, ${segment.name}`,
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
			},
		];
	});
}
