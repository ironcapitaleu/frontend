import type { ChartSeries } from "../../../components/company/ChartCard";
import { MISSING } from "../../../components/screener/format";
import type { CompanyFile, ShareClass } from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import type { CapitalCard, LeadFigure } from "./capitalStructureCards";
import { cardText, FULL_COUNT, periodSpan, toChartPeriod } from "./chartSeries";
import { countSpacing } from "./shareCounts";

/** What card 5.6 counts, under its "?". */
export const SHARE_CLASSES_TEXT =
	'The shares outstanding of each class of common shares at each balance sheet date, adjusted for splits. A class with no count on a date draws no part, so the bar of that date is lower than all the shares. The figures above the chart give each class at the end of the chosen fiscal year, with its share of all the classes when every class has a count. The "Data" table adds all the shares outstanding.';

/** The most classes that card 5.6 draws, the last of them the fold of the rest (DESIGN.md §3 "Chart colors"). */
export const MAX_CLASSES = 5;

/**
 * Returns card 5.6, the shares outstanding of each class at each date of
 * `shares`, as stacked bars. The dates run from the first to the last date
 * with a count of any class. A class with no count on a date is `null`
 * there and draws no part. Past five classes, the fifth and later fold into
 * "Other classes". The "Data" table adds all the shares outstanding.
 * Returns `null` when the file holds fewer than two classes, or no count of
 * any class.
 */
export function shareClassesCard(file: CompanyFile): CapitalCard | null {
	if (file.shareClasses.length < 2) return null;
	const counted = file.shares.map((_, index) =>
		file.shareClasses.some(
			({ sharesOutstanding }) => sharesOutstanding[index] !== null,
		),
	);
	const first = counted.indexOf(true);
	if (first === -1) return null;
	const end = counted.lastIndexOf(true) + 1;
	const dates = file.shares.slice(first, end);
	const span = periodSpan(dates.map(({ period }) => period));
	const series = (
		key: string,
		name: string,
		values: readonly Nullable<number>[],
	): ChartSeries => ({
		key,
		name,
		points: values.slice(first, end).map((value) => ({ value })),
		format: (value) => FULL_COUNT.format(value),
	});
	return {
		number: "5.6",
		title: "Share Classes",
		...cardText(
			span,
			"Shares outstanding by class",
			`${countSpacing(file).period} ends · adjusted for splits`,
		),
		layout: "stacked",
		data: {
			periods: dates.map(({ period }) => toChartPeriod(period)),
			series: foldClasses(file.shareClasses).map(
				({ member, name, sharesOutstanding }) =>
					series(member, name, sharesOutstanding),
			),
		},
		tableSeries: [
			series(
				"sharesOutstanding",
				"All shares outstanding",
				file.shares.map(({ sharesOutstanding }) => sharesOutstanding),
			),
		],
	};
}

/** Writes a share count in short form, such as `2.19B`. */
export const SHORT_COUNT = new Intl.NumberFormat("en-US", {
	notation: "compact",
	maximumFractionDigits: 2,
});

/** Writes the share of a class in all the classes, such as `86.4%`. */
const CLASS_SHARE = new Intl.NumberFormat("en-US", {
	style: "percent",
	minimumFractionDigits: 1,
	maximumFractionDigits: 1,
});

/** The least share that {@link CLASS_SHARE} writes as a number, 0.1%. */
const LEAST_SHOWN_SHARE = 0.001;

/**
 * Writes a share, such as `13.6%`. A share above zero that rounds to zero
 * reads `<0.1%`, and a share below one that rounds to one reads `>99.9%`.
 */
function classShareText(share: number): string {
	if (share > 0 && share < LEAST_SHOWN_SHARE) {
		return `<${CLASS_SHARE.format(LEAST_SHOWN_SHARE)}`;
	}
	if (share < 1 && share > 1 - LEAST_SHOWN_SHARE) {
		return `>${CLASS_SHARE.format(1 - LEAST_SHOWN_SHARE)}`;
	}
	return CLASS_SHARE.format(share);
}

/**
 * Returns the figures above card 5.6 at the end of the fiscal year at
 * `year`: the shares outstanding of each class, folded as the chart folds
 * them, and its share of the sum of the classes, such as `61.2% at FY2026`.
 * A class gives a share only when every class has a count on that date. A
 * class with no count reads `—`. Returns `null` when the file holds fewer
 * than two classes, or when `shares` holds no date at the end of the fiscal
 * year.
 */
export function classFigures(
	file: CompanyFile,
	year: number,
): readonly LeadFigure[] | null {
	if (file.shareClasses.length < 2) return null;
	const period = file.financials.annual.periods[year];
	if (period === undefined) return null;
	const index = file.shares.findIndex(
		(count) => count.period.endsOn === period.endsOn,
	);
	if (index === -1) return null;
	const classes = foldClasses(file.shareClasses);
	const counts = classes.map(
		({ sharesOutstanding }) => sharesOutstanding[index],
	);
	const sum = counts.reduce<number>((total, count) => total + (count ?? 0), 0);
	const complete = sum > 0 && counts.every((count) => count !== null);
	return classes.map(({ name }, position) => {
		const count = counts[position];
		if (count === null) {
			return {
				label: name,
				value: MISSING,
				note: `No count at ${period.label}`,
			};
		}
		return {
			label: name,
			value: SHORT_COUNT.format(count),
			note: complete
				? `${classShareText(count / sum)} at ${period.label}`
				: `At ${period.label}`,
		};
	});
}

/**
 * Returns `classes` with the fifth and later folded into one class named
 * "Other classes" when there are more than {@link MAX_CLASSES}. The fold
 * adds the counts of the folded classes on a date. It is `null` where any
 * folded class has no count, so it draws no part, as a shown class does.
 */
export function foldClasses(
	classes: readonly ShareClass[],
): readonly ShareClass[] {
	if (classes.length <= MAX_CLASSES) return classes;
	const kept = classes.slice(0, MAX_CLASSES - 1);
	const folded = classes.slice(MAX_CLASSES - 1);
	const dates = folded[0].sharesOutstanding.length;
	return [
		...kept,
		{
			member: "otherClasses",
			name: "Other classes",
			sharesOutstanding: Array.from({ length: dates }, (_, index) =>
				folded.reduce<Nullable<number>>((sum, { sharesOutstanding }) => {
					const count = sharesOutstanding[index];
					return sum === null || count === null ? null : sum + count;
				}, 0),
			),
		},
	];
}
