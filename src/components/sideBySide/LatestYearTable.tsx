import * as React from "react";
import { Link } from "react-router";

import { formatInUnit, WRAPPED_ROW_LABEL } from "@/components/company/format";
import { MISSING, MISSING_INK } from "@/components/screener/format";
import {
	FADE_TRANSITION,
	FADED_CLASS,
	useSeriesFocus,
} from "@/components/ui/chart";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	TableSortHead,
} from "@/components/ui/table";
import type {
	ComparisonCompany,
	ComparisonMetric,
} from "@/lib/sideBySide/series";
import {
	type ColumnSort,
	nextColumnSort,
	sortByNullable,
} from "@/lib/sort/sortByNullable";
import { cn } from "@/lib/utils";
import { dayOf, formatAmount, slotColor } from "./comparisonChart";

/** One company of the table and the color slot it draws in. */
export interface LatestYearCompany {
	readonly company: ComparisonCompany;
	/** The color slot, `1` to `5`. */
	readonly slot: number;
}

/** The value columns of the table, in order, with the unit each one writes. */
const COLUMNS: readonly {
	readonly metric: ComparisonMetric;
	readonly label: string;
	readonly percent: boolean;
}[] = [
	{ metric: "revenue", label: "Revenue", percent: false },
	{ metric: "revenue-growth", label: "Growth", percent: true },
	{ metric: "operating-income", label: "Operating income", percent: false },
	{ metric: "operating-margin", label: "Operating margin", percent: true },
	{ metric: "net-income", label: "Net income", percent: false },
	{ metric: "free-cash-flow", label: "Free cash flow", percent: false },
	{
		metric: "capital-expenditures",
		label: "Capital expenditures",
		percent: false,
	},
];

/** A column that sorts the table: the end of the fiscal year, or a metric. */
export type LatestYearField = "period-end" | ComparisonMetric;

/** The sort of the table, or `null` for the order of the companies. */
export type LatestYearSort = ColumnSort<LatestYearField> | null;

/**
 * Returns the companies in the order of `sort`. The end of the fiscal year
 * sorts by date. A company with no value in the sorted column goes last, and
 * companies with equal values keep their order. With no sort, the order of
 * `companies` holds.
 */
export function sortLatestYear(
	companies: readonly LatestYearCompany[],
	sort: LatestYearSort,
): LatestYearCompany[] {
	if (sort === null) return [...companies];
	return sortByNullable(
		companies,
		({ company }) => latestOf(company, sort.field),
		sort.direction,
	);
}

/** Returns the number a company sorts by in `field`, or `null` when it has none. */
function latestOf(
	company: ComparisonCompany,
	field: LatestYearField,
): number | null {
	const annual = company.series.annual;
	const latest = annual.revenue.length - 1;
	if (field === "period-end") {
		const end = annual.revenue[latest]?.periodEnd;
		return end === undefined ? null : dayOf(end);
	}
	return annual[field][latest]?.value ?? null;
}

/** The shared classes of the company column: it stays in place while a phone scrolls the table sideways. */
const FIXED_COLUMN = "max-md:sticky max-md:left-0 max-md:z-10 bg-inherit";

/**
 * The "Latest Fiscal Year" table of Side by Side (DESIGN.md §9, region 7).
 * One row per company, each at its own latest annual period, in the order of
 * `companies` until a header sorts the table. Each header but "Company" sorts
 * its column: descending, ascending, then off. The name links to the company
 * page. A missing value is a dimmed `—`. Below 768 px the table scrolls
 * sideways and the company column stays in place. A long company name wraps.
 * The rows follow the focus of an outer `SeriesFocusProvider`.
 */
export function LatestYearTable({
	companies,
}: {
	companies: readonly LatestYearCompany[];
}) {
	const focus = useSeriesFocus(companies.map(({ company }) => company.ticker));
	const [sort, setSort] = React.useState<LatestYearSort>(null);
	const sortHead = (field: LatestYearField, label: string) => (
		<TableSortHead
			key={field}
			label={label}
			direction={sort?.field === field ? sort.direction : null}
			onSort={() => setSort(nextColumnSort(sort, field))}
		/>
	);
	const cellClass = (field: LatestYearField) =>
		cn("text-right font-monospace", sort?.field === field && "bg-accent/40");
	return (
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead scope="col" className={FIXED_COLUMN}>
						Company
					</TableHead>
					{sortHead("period-end", "Fiscal year end")}
					{COLUMNS.map(({ metric, label }) => sortHead(metric, label))}
				</TableRow>
			</TableHeader>
			<TableBody>
				{sortLatestYear(companies, sort).map(({ company, slot }) => {
					const latest = company.series.annual.revenue.length - 1;
					return (
						<TableRow
							key={company.ticker}
							className={cn(
								FADE_TRANSITION,
								// This class replaces the `transition-opacity` of `FADE_TRANSITION`, so the hover fill still eases next to the fade.
								"transition-[opacity,background-color]",
								focus.isFaded(company.ticker) && FADED_CLASS,
							)}
						>
							<TableHead scope="row" className={FIXED_COLUMN}>
								<Link
									to={`/companies/${company.ticker}`}
									className="flex items-center gap-2 underline-offset-4 hover:underline"
								>
									<span
										aria-hidden="true"
										className="size-2.5 shrink-0 rounded-xs"
										style={{ backgroundColor: slotColor(slot) }}
									/>
									<span className={WRAPPED_ROW_LABEL}>{company.name}</span>
								</Link>
							</TableHead>
							<TableCell className={cellClass("period-end")}>
								<ValueText
									text={company.series.annual.revenue[latest]?.periodEnd}
								/>
							</TableCell>
							{COLUMNS.map(({ metric, percent }) => {
								const value = company.series.annual[metric][latest]?.value;
								return (
									<TableCell key={metric} className={cellClass(metric)}>
										<ValueText
											text={
												value === null || value === undefined
													? undefined
													: percent
														? formatInUnit(value, "percent")
														: formatAmount(value, company.currency)
											}
										/>
									</TableCell>
								);
							})}
						</TableRow>
					);
				})}
			</TableBody>
		</Table>
	);
}

/** Writes a cell, or a dimmed `—` that a screen reader reads as "no value". */
function ValueText({ text }: { text: string | undefined }) {
	if (text !== undefined) return text;
	return (
		<>
			<span aria-hidden="true" className={MISSING_INK}>
				{MISSING}
			</span>
			<span className="sr-only">no value</span>
		</>
	);
}
