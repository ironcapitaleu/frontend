import type { CompanyFile } from "../../../lib/company/companyFile";
import { BUCKETS, bucketLabel, latestYear } from "./capitalStructureCards";
import { type FactsFigure, factsFigures, rowFigure } from "./valueFacts";

/** An amount that card 5.1 draws, with the figure that opens its filed facts. */
export interface LadderFigure extends FactsFigure {
	/** The name of the amount, such as `Debt due in FY2027`. */
	readonly label: string;
	readonly value: number;
}

/** The name of the amount at the dashed line of card 5.1. */
const CASH = "Cash and short-term investments";

/**
 * Returns the amounts that card 5.1 draws at the end of the fiscal year at `year`,
 * the latest when left out. The buckets with a value come first, nearest first.
 * The cash of the dashed line comes last. The key of a bucket is its concept.
 */
export function ladderFigures(
	file: CompanyFile,
	year: number = latestYear(file),
): readonly LadderFigure[] {
	const { annual } = file.financials;
	const period = annual.periods[year];
	if (period === undefined) return [];
	const lineAt = (concept: string, label: string): LadderFigure[] => {
		const value = annual.line(concept)[year] ?? null;
		return value === null
			? []
			: [{ ...rowFigure({ key: concept, label }), label, value }];
	};
	const cash = annual.metrics.cashAndInvestments[year] ?? null;
	return [
		...BUCKETS.flatMap((bucket) =>
			lineAt(bucket.concept, bucketName(bucket, period.label)),
		),
		// The metric has no value without cash. The dashed line then draws the investments alone.
		...(cash === null
			? lineAt("ShortTermInvestments", "Short-term investments")
			: factsFigures([{ key: "cashAndInvestments" }]).map((figure) => ({
					...figure,
					label: CASH,
					value: cash,
				}))),
	];
}

/** Returns the name of `bucket` in a ladder of the fiscal year `label`, such as `Debt due after FY2031`. */
function bucketName(bucket: (typeof BUCKETS)[number], label: string): string {
	if (bucket.years !== null) return `Debt due in ${bucketLabel(bucket, label)}`;
	const lastDated = BUCKETS[BUCKETS.length - 2];
	return `Debt due after ${bucketLabel(lastDated, label)}`;
}
