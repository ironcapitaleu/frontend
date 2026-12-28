import type {
	CompanyFile,
	FiledShareCount,
	FiledShareValue,
	ShareCount,
	ShareSplit,
} from "../../../lib/company/companyFile";

/** The line of card 1.6 that says why its chart has no total at the latest quarter. */
export const CLASSES_ONLY_NOTE =
	"The company files no total for the latest quarter, only its classes";

/** The key of the choice that holds the total of the company. */
export const TOTAL_KEY = "total";

/** One count that the reader can pick on card 4.1. */
export interface ShareChoice {
	readonly key: string;
	/** The text of the button, such as `Class A`. */
	readonly name: string;
	/** The count at each quarter end, oldest first, adjusted for splits. */
	readonly counts: readonly ShareCount[];
	/** The filed counts of the class. Missing for the total, whose `counts` come from `CompanyFile.shares`. */
	readonly filed?: FiledShareCount;
}

/**
 * Returns the classes of common shares that card 4.1 offers, or `null` when
 * the company files a total as late as its classes. The class with the
 * largest latest count comes first, and a class without a count at the latest
 * date comes after the others. A total that ends before the classes comes
 * last. The choices add up no classes, because two classes can hold the same
 * share.
 */
export function shareChoices(file: CompanyFile): readonly ShareChoice[] | null {
	const classes = file.filedShareCounts
		.filter(
			({ kind, measure, place }) =>
				kind === "common" && measure === "outstanding" && place === "class",
		)
		.map((count) => ({
			key: `${count.concept}/${count.member}`,
			name: count.name ?? "",
			counts: quarterCounts(count, file),
			filed: count,
		}))
		.filter(({ counts }) =>
			counts.some(({ sharesOutstanding }) => sharesOutstanding > 0),
		);
	const total = lastDate(file.shares);
	const latest = classes
		.map(({ counts }) => lastDate(counts))
		.sort()
		.pop();
	if (latest === undefined || total >= latest) return null;
	const sizeAtLatest = ({ counts }: ShareChoice) =>
		counts.find(({ period }) => period.endsOn === latest)?.sharesOutstanding ??
		-1;
	const sorted = [...classes].sort((a, b) => sizeAtLatest(b) - sizeAtLatest(a));
	return file.shares.length === 0
		? sorted
		: [
				...sorted,
				{ key: TOTAL_KEY, name: "All common shares", counts: file.shares },
			];
}

/** Returns the values of `count` at the quarter ends of the file, on the basis of the latest split. */
function quarterCounts(
	count: FiledShareCount,
	file: CompanyFile,
): readonly ShareCount[] {
	return file.financials.quarterly.periods.flatMap((period) => {
		const filed = count.values.find(({ endsOn }) => endsOn === period.endsOn);
		if (filed === undefined) return [];
		const splitFactor = factorAfter(filed, file.shareSplits);
		return [
			{ period, sharesOutstanding: filed.value * splitFactor, splitFactor },
		];
	});
}

/** Returns the product of the splits that a filing after the one of `value` shows first. */
function factorAfter(
	{ filedOn }: FiledShareValue,
	splits: readonly ShareSplit[],
): number {
	return splits
		.filter((split) => split.filedOn > filedOn)
		.reduce((product, { ratio }) => product * ratio, 1);
}

function lastDate(counts: readonly ShareCount[]): string {
	return counts[counts.length - 1]?.period.endsOn ?? "";
}
