import type {
	ChartSeries,
	ChartSeriesProps,
} from "../../../components/company/ChartCard";
import { formatInUnit } from "../../../components/company/format";
import type { FinancialsBlock } from "../../../lib/company/companyFile";
import { derivedQuarters } from "../../../lib/company/derivedQuarters";
import type { PeriodView } from "../../../lib/company/tabs";
import type { Nullable } from "../../../lib/company/types";
import { type Bridge, Running } from "./cashBridge";
import { toChartPeriod, windowStart } from "./chartSeries";

/** Reads the value of a line in one period, or `null` when the period lacks it. */
type LineReader = (line: string) => Nullable<number>;

/**
 * The parts of the income statement of one period that cards 2.3 and 2.4
 * read. A part is `null` when the file lacks the lines it needs.
 */
export interface IncomeParts {
	readonly revenue: number;
	readonly costOfRevenue: Nullable<number>;
	readonly grossProfit: Nullable<number>;
	readonly researchDevelopment: Nullable<number>;
	/** Gross profit minus R&D and operating income: SG&A and the other operating expenses. */
	readonly sgaAndOther: Nullable<number>;
	readonly operatingIncome: Nullable<number>;
	/** The rest of net income before tax, such as interest. */
	readonly otherIncome: number;
	readonly incomeTax: Nullable<number>;
	readonly netIncome: number;
}

/** The lines of the income statement that the parts read. */
const INCOME_READS = [
	"Revenue",
	"CostOfRevenue",
	"GrossProfit",
	"ResearchDevelopment",
	"OperatingIncome",
	"IncomeTaxExpense",
	"NetIncome",
] as const;

/**
 * Returns the parts of one period, or `null` when the file lacks revenue or
 * net income. Gross profit and cost of revenue each fill in from the other.
 * SG&A and other is the rest of gross profit after R&D and operating income,
 * so it holds every other operating expense. Other income is the rest of net
 * income after the operating income and the tax.
 */
export function incomeParts(read: LineReader): IncomeParts | null {
	const revenue = read("Revenue");
	const netIncome = read("NetIncome");
	if (revenue === null || netIncome === null) return null;
	const reported = read("GrossProfit");
	const cost = read("CostOfRevenue");
	const grossProfit = reported ?? (cost === null ? null : revenue - cost);
	const costOfRevenue =
		cost ?? (grossProfit === null ? null : revenue - grossProfit);
	const researchDevelopment = read("ResearchDevelopment");
	const operatingIncome = read("OperatingIncome");
	const beforeOperating = (grossProfit ?? revenue) - (researchDevelopment ?? 0);
	const incomeTax = read("IncomeTaxExpense");
	return {
		revenue,
		costOfRevenue,
		grossProfit,
		researchDevelopment,
		sgaAndOther:
			operatingIncome === null ? null : beforeOperating - operatingIncome,
		operatingIncome,
		otherIncome:
			netIncome + (incomeTax ?? 0) - (operatingIncome ?? beforeOperating),
		incomeTax,
		netIncome,
	};
}

/**
 * Returns the income bridge of the period at `index`, or `null` when the file
 * lacks revenue or net income there. It runs from total revenue, minus cost
 * of revenue, to gross profit, minus R&D and SG&A and other, to operating
 * income, plus other income, minus income tax, to net income. A part that the
 * file lacks takes no row, and so does a total that it lacks. The key of each
 * row is the key of its row in card 2.1.
 */
export function incomeBridge(
	block: FinancialsBlock,
	view: PeriodView,
	index: number,
): Bridge | null {
	const period = block.periods[index];
	const parts = incomeParts((line) => block.line(line)[index] ?? null);
	if (period === undefined || parts === null) return null;
	const steps = new Running();
	const step = (key: string, label: string, value: Nullable<number>) =>
		value === null ? [] : [steps.step(key, label, "income", value)];
	const total = (key: string, label: string, value: Nullable<number>) =>
		value === null ? [] : [steps.total(key, label, "income", value)];
	const minus = (value: Nullable<number>) => (value === null ? null : -value);
	const rows = [
		...total("Revenue", "Total revenue", parts.revenue),
		...step("CostOfRevenue", "Cost of revenue", minus(parts.costOfRevenue)),
		...total("GrossProfit", "Gross profit", parts.grossProfit),
		...step("ResearchDevelopment", "R&D", minus(parts.researchDevelopment)),
		...step("SellingGeneralAdmin", "SG&A and other", minus(parts.sgaAndOther)),
		...total("OperatingIncome", "Operating income", parts.operatingIncome),
		...step("otherIncome", "Other income", parts.otherIncome),
		...step("IncomeTaxExpense", "Income tax", minus(parts.incomeTax)),
		...total("NetIncome", "Net income", parts.netIncome),
	];
	const derived =
		view === "quarterly" &&
		derivedQuarters(block, INCOME_READS)[index] === true;
	return {
		period,
		derived,
		sections: [{ key: "income", label: null, total: parts.netIncome, rows }],
		closing: [],
		...steps.extent(),
	};
}

/** The costs of card 2.4, each with the lines whose derived quarters make its share derived. */
const COSTS = [
	{
		key: "costOfRevenue",
		name: "Cost of revenue",
		reads: ["Revenue", "CostOfRevenue", "GrossProfit"],
	},
	{
		key: "researchDevelopment",
		name: "R&D",
		reads: ["Revenue", "ResearchDevelopment"],
	},
	{
		key: "sgaAndOther",
		name: "SG&A and other",
		reads: ["Revenue", "GrossProfit", "ResearchDevelopment", "OperatingIncome"],
	},
] as const;

/**
 * Returns card 2.4 of the income statement: cost of revenue, R&D, and SG&A
 * and other as a share of revenue, as lines over the periods of the window of
 * `view`. A share is `null` where the part is missing or revenue is not above
 * zero. A cost with no share in the window takes no line.
 */
export function costShares(
	block: FinancialsBlock,
	view: PeriodView,
	phone = false,
): ChartSeriesProps {
	const from = windowStart(block, view, phone);
	const indexes = block.periods.map((_, index) => index).slice(from);
	const parts = indexes.map((index) =>
		incomeParts((line) => block.line(line)[index] ?? null),
	);
	const series: ChartSeries[] = COSTS.map(({ key, name, reads }) => {
		const derived = view === "quarterly" ? derivedQuarters(block, reads) : [];
		return {
			key,
			name,
			points: parts.map((part, at) => ({
				value: share(part, key),
				derived: derived[from + at] === true,
			})),
			format: (value: number) => formatInUnit(value, "percent"),
		};
	});
	return {
		periods: block.periods.slice(from).map(toChartPeriod),
		series: series.filter(({ points }) =>
			points.some(({ value }) => value !== null),
		),
	};
}

function share(
	parts: IncomeParts | null,
	key: (typeof COSTS)[number]["key"],
): Nullable<number> {
	const cost = parts?.[key] ?? null;
	if (parts === null || cost === null || parts.revenue <= 0) return null;
	return cost / parts.revenue;
}
