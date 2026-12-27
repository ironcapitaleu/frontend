import type { ValueFacts } from "../../../components/company/ValueFactsSheet";
import type {
	CompanyFile,
	CompanyOrigins,
	DimensionalFact,
	FiledShareCount,
	ShareCount,
	ValueRule,
} from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import { FULL_COUNT } from "./chartSeries";
import type { ShareChoice } from "./shareChoices";
import { factRows, originRows } from "./valueFacts";

/** Writes the ratio of a split, such as `0.05`. */
const RATIO = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 12 });

/** The largest distance to a whole number that comes from the arithmetic alone. */
const ROUNDING_NOISE = 0.001;

/** The filed fact behind a share count, and the rules that choose it. */
interface CountOrigin {
	readonly fact: DimensionalFact;
	/** The ratio of the splits after the filing of the fact. */
	readonly laterSplits: number;
	readonly rules: readonly ValueRule[];
}

/**
 * Returns the filed fact and the calculation behind the shares outstanding on
 * `endsOn`, or `null` without a count on that date. The count is the total of
 * the company, or the one of the class `choice`. The calculation multiplies the
 * filed number by the splits after the filing. A count without a known fact has
 * the origin `null`.
 */
export function shareFacts(
	file: CompanyFile,
	known: CompanyOrigins,
	endsOn: string,
	choice?: ShareChoice,
): Nullable<ValueFacts> {
	const count = (choice?.counts ?? file.shares).find(
		({ period }) => period.endsOn === endsOn,
	);
	if (count === undefined) return null;
	const value = writeCount(count.sharesOutstanding);
	const origin =
		choice?.filed === undefined
			? totalOrigin(known, endsOn)
			: classOrigin(known, choice.filed, count);
	if (origin === null) {
		const name = "Shares outstanding";
		return {
			value,
			facts: [],
			parts: [{ name, operator: "+", value, origin: null }],
		};
	}
	const { fact, laterSplits, rules } = origin;
	const calculation = {
		rules,
		add: [fact],
		subtract: [],
		leftOut: [],
	} as const;
	const filed = {
		name: "Shares as filed",
		operator: "+",
		value: writeFiled(fact.value),
	} as const;
	const exact = fact.value * laterSplits;
	return {
		value,
		facts: factRows(file, [calculation], writeFiled),
		parts: [{ ...filed, origin: originRows(calculation, writeFiled) }],
		...(laterSplits !== 1 && {
			lines: [
				filed,
				{
					name: "Stock splits after the filing",
					operator: "×",
					value: RATIO.format(laterSplits),
				},
			],
		}),
		...(Math.abs(exact - Math.round(exact)) > ROUNDING_NOISE && {
			notes: ["We round the result to a whole share."],
		}),
	};
}

/** Returns the origin of the total of the company on `endsOn`, or `null` when it is not known. */
function totalOrigin(
	{ shares }: CompanyOrigins,
	endsOn: string,
): Nullable<CountOrigin> {
	const origin = shares.find(
		(entry) => entry.member === null && entry.endsOn === endsOn,
	);
	return origin === undefined
		? null
		: {
				fact: origin.fact,
				laterSplits: origin.laterSplits,
				rules: [origin.rule],
			};
}

/** Returns the origin of `count` of a class, or `null` when it is not known. A count of a class copies its fact, so it has no rule. */
function classOrigin(
	{ shareCounts }: CompanyOrigins,
	{ concept, place, member, values }: FiledShareCount,
	{ period: { endsOn }, splitFactor }: ShareCount,
): Nullable<CountOrigin> {
	const value = values.find((entry) => entry.endsOn === endsOn)?.value;
	const origin = shareCounts.find(
		(entry) =>
			entry.concept === concept &&
			entry.place === place &&
			entry.member === member &&
			entry.fact.endsOn === endsOn,
	);
	return origin === undefined || value === undefined
		? null
		: {
				fact: { ...origin.fact, value },
				laterSplits: splitFactor,
				rules: [],
			};
}

/** Writes a number of shares as the filing holds it, such as `4,283,939,000`. */
function writeFiled(shares: number): string {
	return FULL_COUNT.format(shares);
}

/** Writes a count of the card as a whole number, such as `17,135,756,000`. */
function writeCount(shares: number): string {
	return FULL_COUNT.format(Math.round(shares));
}
