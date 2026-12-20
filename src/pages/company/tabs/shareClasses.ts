import type { ChartSeries } from "../../../components/company/ChartCard";
import type { CompanyFile, ShareClass } from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import type { CapitalCard } from "./capitalStructureCards";
import { cardText, FULL_COUNT, periodSpan, toChartPeriod } from "./chartSeries";

/** What card 5.6 counts, under its "?". */
export const SHARE_CLASSES_TEXT =
	'The shares outstanding of each class of common shares on each date, adjusted for splits. A class with no count on a date draws no part, so the bar of that date is lower than all the shares. The "Data" table adds all the shares outstanding.';

/** The most classes that card 5.6 draws, the last of them the fold of the rest (DESIGN.md §3 "Chart colors"). */
const MAX_CLASSES = 5;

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
			"quarter ends · adjusted for splits",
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
