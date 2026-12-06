import { Link } from "react-router";

import { formatInUnit } from "@/components/company/format";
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
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type {
	ComparisonCompany,
	ComparisonMetric,
} from "@/lib/sideBySide/series";
import { formatAmount, slotColor } from "./comparisonChart";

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

/** The shared classes of the company column: it stays in place while a phone scrolls the table sideways. */
const FIXED_COLUMN = "max-md:sticky max-md:left-0 max-md:z-10 bg-inherit";

/**
 * The "Latest Fiscal Year" table of Side by Side (DESIGN.md §9, region 7).
 * One row per company, in the order of `companies`, each at its own latest
 * annual period. The name links to the company page. A missing value is a dimmed `—`. Below 768 px
 * the table scrolls sideways and the company column stays in place. The rows
 * follow the focus of an outer `SeriesFocusProvider`.
 */
export function LatestYearTable({
	companies,
}: {
	companies: readonly LatestYearCompany[];
}) {
	const focus = useSeriesFocus(companies.map(({ company }) => company.ticker));
	return (
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead scope="col" className={FIXED_COLUMN}>
						Company
					</TableHead>
					<TableHead scope="col" className="text-right">
						Fiscal year end
					</TableHead>
					{COLUMNS.map(({ metric, label }) => (
						<TableHead key={metric} scope="col" className="text-right">
							{label}
						</TableHead>
					))}
				</TableRow>
			</TableHeader>
			<TableBody>
				{companies.map(({ company, slot }) => {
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
									{company.name}
								</Link>
							</TableHead>
							<TableCell className="text-right font-monospace">
								<ValueText
									text={company.series.annual.revenue[latest]?.periodEnd}
								/>
							</TableCell>
							{COLUMNS.map(({ metric, percent }) => {
								const value = company.series.annual[metric][latest]?.value;
								return (
									<TableCell key={metric} className="text-right font-monospace">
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
