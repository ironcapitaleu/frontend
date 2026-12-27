import type { ChartSeriesProps } from "../../../components/company/ChartCard";
import type { ValueBounds } from "../../../components/company/periodChart";
import type {
	CompanyFile,
	FiscalPeriod,
	Segment,
	SegmentAxis,
	SegmentsHistory,
} from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import {
	type ColumnSort,
	sortByNullable,
} from "../../../lib/sort/sortByNullable";
import {
	amountFormat,
	cardText,
	formatPercent,
	formatPercentTick,
	periodSpan,
	toChartPeriod,
} from "./chartSeries";

/**
 * A chart shows five parts at most. With more segments, the fifth and later
 * fold into {@link OTHER_NAME} (DESIGN.md §3 "Chart colors").
 */
export const MAX_PARTS = 5;

/** The name of the part that holds the folded segments. */
export const OTHER_NAME = "Other";

/**
 * The margins that card 3.4 draws to scale, −100% to 100%. A margin below
 * −100% means the losses exceed the revenue, and it draws on the bound.
 */
export const MARGIN_BOUNDS: ValueBounds = { low: -1, high: 1 };

/** The key of the {@link OTHER_NAME} part. A member name carries a prefix such as `us-gaap:`, so it never equals this key. */
export const OTHER_KEY = "__other";

/**
 * The axes in the order of the switch: business first, the default. The
 * `subsegment` axis has no place in the switch: a subsegment is a part of one
 * business segment, and the page never shows it next to the segments.
 */
const AXES: readonly SwitchAxis[] = ["business", "geographic", "product"];

/** An axis of the switch: every axis but `subsegment`. */
export type SwitchAxis = Exclude<SegmentAxis, "subsegment">;

/** The word that names one entry of an axis in the card titles, such as `3.1 Revenue by Product`. */
export const ENTRY_NOUN: Record<SegmentAxis, string> = {
	business: "Segment",
	geographic: "Segment",
	product: "Product",
	subsegment: "Business Line",
};

/** Returns the text of the button that opens the parts of a business segment, such as `4 business lines`. */
export function partsLink(count: number): string {
	return count === 1 ? "1 business line" : `${count} business lines`;
}

/** The note under cards 3.2, 3.3, and 3.4 of parts that hold no operating income. */
export const NO_PART_INCOME =
	"The company reports no operating income for these business lines.";

/** The note under cards 3.2, 3.3, and 3.4 of the products: companies report revenue only per product. */
export const NO_PRODUCT_INCOME =
	"Companies report no operating income per product.";

/** The word that names each axis on the switch above the cards. */
export const AXIS_LABELS: Record<SwitchAxis, string> = {
	business: "Business",
	geographic: "Geographic",
	product: "Product",
};

/** One part of the segment charts: a segment, or the fold of the smallest segments. */
export interface SegmentPart {
	readonly key: string;
	readonly name: string;
	/** The business segment that holds the part, or `null` when the file names none. */
	readonly parentMember?: Nullable<string>;
	/** The parts that the fold adds. Only the {@link OTHER_NAME} part has them. */
	readonly folded?: readonly SegmentPart[];
	/** One value per fiscal year of the window. */
	readonly revenue: readonly Nullable<number>[];
	readonly operatingIncome: readonly Nullable<number>[];
}

/** One chart card of Segments, ready to draw. */
export interface SegmentChartCard {
	/** The number of the card, such as `3.1`. */
	readonly number: string;
	readonly title: string;
	/** What the chart shows of each part. */
	readonly measure: SegmentSortField;
	/** Names the fiscal years and the unit, such as `FY2015 to FY2026 · USD`. */
	readonly caption: string;
	/** Names the chart for a screen reader, such as `Revenue by segment, FY2015 to FY2026`. */
	readonly label: string;
	readonly form: "stacked" | "grouped" | "lines";
	/** Writes a value tick, such as `25%`. `undefined` leaves the chart its compact number. */
	readonly formatTick?: (value: number) => string;
	/** The values that a line chart draws to scale. `undefined` draws every value to scale. */
	readonly bounds?: ValueBounds;
	/** A muted line under the chart, such as {@link NO_PRODUCT_INCOME}. */
	readonly note?: string;
	readonly data: ChartSeriesProps;
}

/** One row of card 3.3: a part in the latest fiscal year, its figures written. */
export interface SegmentTableRow {
	readonly key: string;
	readonly name: string;
	/** The written figure, or `null` for a missing one. */
	readonly revenue: Nullable<string>;
	readonly operatingIncome: Nullable<string>;
	readonly margin: Nullable<string>;
	/** The figures as numbers, for the sort of card 3.3. */
	readonly values: Readonly<Record<SegmentSortField, Nullable<number>>>;
}

/** A column of card 3.3 that the reader can sort by. */
export type SegmentSortField = "revenue" | "operatingIncome" | "margin";

/** The figure columns of card 3.3, in their order. */
const FIGURE_FIELDS: readonly SegmentSortField[] = [
	"revenue",
	"operatingIncome",
	"margin",
];

/** The column of card 3.3 that the rows are sorted by, and the direction. */
export type SegmentSort = ColumnSort<SegmentSortField>;

/** Card 3.3, the table of the latest fiscal year. */
export interface SegmentTableCard {
	readonly number: string;
	readonly title: string;
	/** Names the fiscal year and the unit, such as `FY2026 · USD`. */
	readonly caption: string;
	/** The heading of the name column, such as `Segment` or `Product`. */
	readonly rowHeading: string;
	/** A muted line under the table, such as {@link NO_PRODUCT_INCOME}. */
	readonly note?: string;
	/** The figure columns in their order. A column in which no row holds a figure is not one of them. */
	readonly columns: readonly SegmentSortField[];
	/** One row per part with a figure in the latest fiscal year. Empty when no part has one. */
	readonly rows: readonly SegmentTableRow[];
}

/** Cards 3.1 to 3.4 of one axis, in the order of DESIGN.md §8 "Segments". */
export interface SegmentCards {
	readonly charts: readonly [SegmentChartCard, SegmentChartCard];
	readonly table: SegmentTableCard;
	readonly margins: SegmentChartCard;
}

/** Returns the axes on which the company reports a segment, business first. */
export function segmentAxes(history: SegmentsHistory): SwitchAxis[] {
	return AXES.filter((axis) =>
		history.segments.some((segment) => segment.axis === axis),
	);
}

/**
 * Returns the operating margin of a segment: the operating income over the
 * revenue. It is `null` when a value is missing or the revenue is not above
 * zero.
 */
export function segmentMargin(
	revenue: Nullable<number>,
	operatingIncome: Nullable<number>,
): Nullable<number> {
	if (revenue === null || operatingIncome === null || revenue <= 0) return null;
	return operatingIncome / revenue;
}

/**
 * Returns the fiscal years from the first to the last year in which a segment
 * of `axis` holds a value. A year between them with no value stays, so it
 * shows as a gap. The result is `null` when no segment of `axis` holds a value.
 */
export function segmentWindow(
	history: SegmentsHistory,
	axis: SegmentAxis,
): { readonly from: number; readonly to: number } | null {
	const filled = history.fiscalYears
		.map((_, year) => year)
		.filter((year) =>
			history.segments.some(
				(segment) => segment.axis === axis && hasValueIn(segment, year),
			),
		);
	if (filled.length === 0) return null;
	return { from: filled[0], to: filled[filled.length - 1] + 1 };
}

/**
 * Returns the parts of `axis` within `window`, in the order of the legend. A
 * segment that reports a revenue in a later year comes first, and between two
 * that report in the same year, the larger revenue comes first. So the
 * segments the company reports now lead, largest first. {@link foldParts}
 * folds the parts after the first four when there are more than five.
 */
export function segmentParts(
	history: SegmentsHistory,
	axis: SegmentAxis,
	window: { readonly from: number; readonly to: number },
): SegmentPart[] {
	const parts = history.segments
		.filter((segment) => segment.axis === axis)
		.map((segment) => ({
			key: segment.member,
			name: segment.name,
			parentMember: segment.parentMember,
			revenue: segment.revenue.slice(window.from, window.to),
			operatingIncome: segment.operatingIncome.slice(window.from, window.to),
		}))
		.sort((a, b) => compareLatest(b.revenue, a.revenue));
	return foldParts(parts);
}

/**
 * Keeps the first four parts and folds the fifth and later into one
 * {@link OTHER_NAME} part, when there are more than {@link MAX_PARTS}. In a
 * year, the fold sums the parts that hold a value in that year. Its revenue
 * or its operating income is `null` when one of those parts misses that
 * value, so a margin of the fold never divides the sums of different parts.
 */
export function foldParts(parts: readonly SegmentPart[]): SegmentPart[] {
	if (parts.length <= MAX_PARTS) return [...parts];
	const kept = parts.slice(0, MAX_PARTS - 1);
	const folded = parts.slice(MAX_PARTS - 1);
	const years = folded[0].revenue.length;
	const sum = (field: "revenue" | "operatingIncome", year: number) => {
		const active = folded.filter(
			(part) =>
				part.revenue[year] !== null || part.operatingIncome[year] !== null,
		);
		const values = active.map((part) => part[field][year]);
		if (values.length === 0 || values.includes(null)) return null;
		return (values as number[]).reduce((total, value) => total + value, 0);
	};
	const yearsOf = (field: "revenue" | "operatingIncome") =>
		Array.from({ length: years }, (_, year) => sum(field, year));
	return [
		...kept,
		{
			key: OTHER_KEY,
			name: OTHER_NAME,
			folded,
			revenue: yearsOf("revenue"),
			operatingIncome: yearsOf("operatingIncome"),
		},
	];
}

/**
 * Returns the fiscal years that the charts of `axis` show, and their parts, with
 * one value per year. With `parent`, the parts are those of that business segment.
 */
export function chartParts(
	file: CompanyFile,
	axis: SegmentAxis,
	parent: Nullable<string>,
): {
	readonly years: readonly FiscalPeriod[];
	readonly parts: readonly SegmentPart[];
} {
	const history = partsOf(file.segments, parent);
	const window = segmentWindow(history, axis) ?? { from: 0, to: 0 };
	return {
		years: history.fiscalYears.slice(window.from, window.to),
		parts: segmentParts(history, axis, window),
	};
}

/**
 * Returns cards 3.1 to 3.4 of Segments for the segments of `axis`
 * (DESIGN.md §8 "Segments"). On the `subsegment` axis, `parent` names the
 * business segment whose parts the cards show. The titles name a product on
 * the `product` axis, a business line on the `subsegment` axis, and a segment on the
 * others. Cards 3.2, 3.3, and 3.4 of the products carry
 * {@link NO_PRODUCT_INCOME}, and those of parts with no operating income carry
 * {@link NO_PART_INCOME}. The charts show the fiscal years of
 * {@link segmentWindow}. Card 3.3 shows the latest of those years. Card 3.1
 * stacks the revenue, and sets it side by side when a revenue is negative,
 * since only parts that cannot be negative stack.
 */
export function segmentCards(file: CompanyFile, axis: SwitchAxis): SegmentCards;
export function segmentCards(
	file: CompanyFile,
	axis: "subsegment",
	parent: string,
): SegmentCards;
export function segmentCards(
	file: CompanyFile,
	axis: SegmentAxis,
	parent: Nullable<string> = null,
): SegmentCards {
	const { years, parts } = chartParts(file, axis, parent);
	const span = periodSpan(years);
	const currency = file.company.currency;
	const formatAmount = amountFormat(currency);
	const periods = years.map(toChartPeriod);
	const noun = ENTRY_NOUN[axis];
	const lowerNoun = noun.toLowerCase();
	const incomeNote =
		axis === "product"
			? { note: NO_PRODUCT_INCOME }
			: axis === "subsegment" &&
					parts.length > 0 &&
					parts.every((part) =>
						part.operatingIncome.every((value) => value === null),
					)
				? { note: NO_PART_INCOME }
				: {};
	const card = (
		source: Omit<SegmentChartCard, "caption" | "label" | "data">,
		unit: string,
		name: string,
		values: (part: SegmentPart) => readonly Nullable<number>[],
		format: (value: number) => string,
	): SegmentChartCard => ({
		...source,
		...cardText(span, name, unit),
		data: {
			periods,
			series: parts.map((part) => ({
				key: part.key,
				name: part.name,
				points: values(part).map((value) => ({ value })),
				format,
			})),
		},
	});
	return {
		charts: [
			card(
				{
					number: "3.1",
					measure: "revenue",
					title: `Revenue by ${noun}`,
					form: parts.some(({ revenue }) =>
						revenue.some((value) => value !== null && value < 0),
					)
						? "grouped"
						: "stacked",
				},
				currency,
				`Revenue by ${lowerNoun}`,
				(part) => part.revenue,
				formatAmount,
			),
			card(
				{
					number: "3.2",
					measure: "operatingIncome",
					title: `Operating Income by ${noun}`,
					form: "grouped",
					...incomeNote,
				},
				currency,
				`Operating income by ${lowerNoun}`,
				(part) => part.operatingIncome,
				formatAmount,
			),
		],
		table: { ...latestYearTable(years, parts, currency, noun), ...incomeNote },
		margins: card(
			{
				number: "3.4",
				measure: "margin",
				title: `Operating Margin by ${noun}`,
				form: "lines",
				formatTick: formatPercentTick,
				bounds: MARGIN_BOUNDS,
				...incomeNote,
			},
			"share of revenue",
			`Operating margin by ${lowerNoun}`,
			(part) =>
				part.revenue.map((revenue, year) =>
					segmentMargin(revenue, part.operatingIncome[year]),
				),
			formatPercent,
		),
	};
}

/**
 * Returns the business segments that hold parts, the parent members of the
 * `subsegment` entries. Each comes with the count of its parts that hold a
 * value in the latest fiscal year of the parts. A segment whose parts hold no
 * value has no entry.
 */
export function segmentsWithParts(
	history: SegmentsHistory,
): ReadonlyMap<string, number> {
	const parents = new Set(
		history.segments
			.filter((segment) => segment.axis === "subsegment")
			.map((segment) => segment.parentMember)
			.filter((member): member is string => member !== null),
	);
	return new Map(
		[...parents].flatMap((parent) => {
			const parts = partsOf(history, parent);
			const window = segmentWindow(parts, "subsegment");
			if (window === null) return [];
			const count = parts.segments.filter(
				(part) => part.axis === "subsegment" && hasValueIn(part, window.to - 1),
			).length;
			return [[parent, count] as const];
		}),
	);
}

/**
 * Returns the entries that the charts can add up. It keeps the `subsegment`
 * entries of `parent` and drops the others. With a `null` parent, it keeps them
 * all. Each product has one entry, as {@link productTotals} says.
 */
export function partsOf(
	history: SegmentsHistory,
	parent: Nullable<string>,
): SegmentsHistory {
	const { segments } = history;
	return {
		...history,
		segments: [
			...segments.filter(
				({ axis, parentMember }) =>
					axis !== "product" &&
					(axis !== "subsegment" || parent === null || parentMember === parent),
			),
			...productTotals(segments.filter(({ axis }) => axis === "product")),
		],
	};
}

/**
 * Returns one entry per product. A company can file a product for the whole
 * company, and again inside each business segment. In a year with a product of
 * the whole company, only those products count, because the two lists overlap.
 * In another year, a product is the sum over the business segments. A product
 * without a value has no entry.
 */
function productTotals(products: readonly Segment[]): readonly Segment[] {
	const members = [...new Set(products.map(({ member }) => member))];
	return members
		.map((member): Segment => {
			const entries = products.filter((entry) => entry.member === member);
			const totals = (field: "revenue" | "operatingIncome") =>
				entries[0][field].map((_, year) => {
					const values = productsIn(products, year)
						.filter((entry) => entry.member === member)
						.map((entry) => entry[field][year])
						.filter((value) => value !== null);
					return values.length === 0
						? null
						: values.reduce((total, value) => total + value, 0);
				});
			return {
				...entries[0],
				parentMember: null,
				revenue: totals("revenue"),
				operatingIncome: totals("operatingIncome"),
			};
		})
		.filter((entry) =>
			entry.revenue.some((_, year) => hasValueIn(entry, year)),
		);
}

/** Returns the entries of `products` that count in `year`: those of the whole company, or without one, those of the segments. */
export function productsIn(
	products: readonly Segment[],
	year: number,
): readonly Segment[] {
	const usesCompany = products.some(
		(entry) => entry.parentMember === null && hasValueIn(entry, year),
	);
	return products.filter(
		({ parentMember }) => (parentMember === null) === usesCompany,
	);
}

/**
 * Returns the entries of `products` that count in `year`: the products of the
 * whole company, or those of the business segments. The segments count when only
 * they hold a revenue. A zero is no revenue here: a company can file one zero
 * for the whole company and its real products inside the segments.
 */
function productsIn(
	products: readonly Segment[],
	year: number,
): readonly Segment[] {
	const ofCompany = products.filter(
		({ parentMember }) => parentMember === null,
	);
	const ofSegments = products.filter(
		({ parentMember }) => parentMember !== null,
	);
	const hasRevenue = ({ revenue }: Segment) => (revenue[year] ?? 0) !== 0;
	return !ofCompany.some(hasRevenue) && ofSegments.some(hasRevenue)
		? ofSegments
		: ofCompany;
}

/**
 * Returns the rows of card 3.3 in the order of `sort`. A missing figure goes
 * last in both directions. Rows with equal figures keep their order. The
 * {@link OTHER_NAME} row sums several segments, so it stays last in every
 * sort. Without a sort, the rows keep the order of the charts.
 */
export function sortSegmentRows(
	rows: readonly SegmentTableRow[],
	sort: Nullable<SegmentSort>,
): SegmentTableRow[] {
	if (sort === null) return [...rows];
	const named = rows.filter(({ key }) => key !== OTHER_KEY);
	const other = rows.filter(({ key }) => key === OTHER_KEY);
	return [
		...sortByNullable(named, (row) => row.values[sort.field], sort.direction),
		...other,
	];
}

/**
 * Builds card 3.3 from the last of `years`, which holds a value by the rule of
 * {@link segmentWindow}. `noun` names one entry, such as `Product`.
 */
function latestYearTable(
	years: readonly FiscalPeriod[],
	parts: readonly SegmentPart[],
	currency: string,
	noun: string,
): SegmentTableCard {
	const latest = years.length - 1;
	const formatAmount = amountFormat(currency);
	const written = (
		value: Nullable<number> | undefined,
		format: (value: number) => string,
	) => (value === null || value === undefined ? null : format(value));
	const rows = parts
		.filter(
			(part) =>
				(part.revenue[latest] ?? null) !== null ||
				(part.operatingIncome[latest] ?? null) !== null,
		)
		.map((part) => {
			const revenue = part.revenue[latest] ?? null;
			const operatingIncome = part.operatingIncome[latest] ?? null;
			const margin = segmentMargin(revenue, operatingIncome);
			return {
				key: part.key,
				name: part.name,
				revenue: written(revenue, formatAmount),
				operatingIncome: written(operatingIncome, formatAmount),
				margin: written(margin, formatPercent),
				values: { revenue, operatingIncome, margin },
			};
		});
	return {
		number: "3.3",
		title: `Latest Fiscal Year by ${noun}`,
		rowHeading: noun,
		caption: [years[latest]?.label ?? "", currency]
			.filter((part) => part !== "")
			.join(" · "),
		columns: FIGURE_FIELDS.filter((field) =>
			rows.some(({ values }) => values[field] !== null),
		),
		rows,
	};
}

/** `true` when the segment holds a revenue or an operating income in the year at `year`. */
function hasValueIn(segment: Segment, year: number): boolean {
	return (
		segment.revenue[year] !== null || segment.operatingIncome[year] !== null
	);
}

/**
 * Compares two revenue columns by their latest value: a value in a later year
 * is greater, and in the same year the larger value is greater. A column with
 * no value is the least.
 */
function compareLatest(
	a: readonly Nullable<number>[],
	b: readonly Nullable<number>[],
): number {
	const lastA = lastValueIndex(a);
	const lastB = lastValueIndex(b);
	if (lastA !== lastB) return lastA - lastB;
	if (lastA === -1) return 0;
	return (a[lastA] ?? 0) - (b[lastB] ?? 0);
}

/** Returns the index of the last value that is not `null`, or `-1` when none is. */
function lastValueIndex(values: readonly Nullable<number>[]): number {
	for (let index = values.length - 1; index >= 0; index -= 1) {
		if (values[index] !== null) return index;
	}
	return -1;
}
