import { buildFlow, type Flow } from "../../../components/company/flow";
import { seriesColor } from "../../../components/company/periodChart";
import type {
	CompanyFile,
	FiscalPeriod,
	IndustryTemplate,
} from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import { toChartPeriod } from "./chartSeries";
import {
	allocate,
	BALANCE_NAME,
	drawnSum,
	FLOW_KEYS,
	type FlowPart,
	MAX_ROUNDING_SHARE,
	netLinks,
	node,
	partLinks,
	UNASSIGNED_NAME,
} from "./flowLinks";
import type { LineReader } from "./incomeCards";
import type { SegmentFlowCard } from "./segmentFlow";

/** A line of the income statement that joins the revenue or leaves it. */
interface SignedLine {
	readonly key: string;
	readonly name: string;
	/** The name of the node when the amount is below zero, such as `Release of credit losses`. */
	readonly negativeName: string;
	readonly value: number;
}

/** The income statement of a bank or an insurer in one fiscal year. */
export interface IndustryTotal {
	/** The name of the revenue node, such as `Net revenue`. */
	readonly name: string;
	/** The revenue, above zero. */
	readonly revenue: number;
	/** The lines that join into the revenue. A line that the file lacks is left out. */
	readonly sources: readonly SignedLine[];
	/** The interest expense that the interest income pays before the net interest income, or `null` when the file gives no such split. */
	readonly interestExpense: Nullable<number>;
	/** The lines that the revenue pays before the income before tax. A line that the file lacks is left out. */
	readonly costs: readonly SignedLine[];
	/** The income before tax, or `null` when the flow ends at the revenue. */
	readonly pretaxIncome: Nullable<number>;
	readonly incomeTax: Nullable<number>;
	readonly netIncome: Nullable<number>;
	/** Says that the chart computes the income before tax, or `undefined` when it does not. */
	readonly note?: string;
	/** Whether the net interest income of {@link sources} is computed, because the file holds none. */
	readonly computesNetInterest: boolean;
}

/** The nodes and links of a flow up to the revenue. */
interface LeftSide {
	/** The nodes that draw above the revenue or in the columns before it. */
	readonly before: Parameters<typeof buildFlow>[0];
	/** The nodes that draw below the revenue. */
	readonly after: Parameters<typeof buildFlow>[0];
	readonly links: Flow["links"];
}

const COST_COLOR = "var(--muted-foreground)";
const GAIN_COLOR = "var(--positive)";
const LOSS_COLOR = "var(--negative)";

const INTEREST_INCOME = "__interestIncome";
const INTEREST_EXPENSE = "__interestExpense";
const NET_INTEREST_INCOME = "__netInterestIncome";
const OTHER_REVENUE = "__otherRevenue";
const REVENUE_LOSSES = "__revenueLosses";
const OTHER_GAINS = "__otherGains";
const OTHER_COSTS = "__otherCosts";

/**
 * Returns card 3.5 with the flow from the revenue sources, in the fiscal year
 * that ends on `endsOn`, or in the latest year with a source when `endsOn` is
 * `null` or no such year. The result is `null` for a company that is no bank
 * and no insurer, and when no year holds a revenue and one of its sources.
 */
export function revenueSourcesCard(
	file: CompanyFile,
	endsOn: Nullable<string>,
	compact = false,
): SegmentFlowCard | null {
	if (!hasRevenueSources(file)) return null;
	const years = file.financials.annual.periods
		.flatMap((period) => {
			const total = industryTotalOf(file, period);
			return total !== null && total.sources.length > 0
				? [{ period, total }]
				: [];
		})
		.reverse();
	const year = years.find(({ period }) => period.endsOn === endsOn) ?? years[0];
	if (year === undefined) return null;
	const { period, total } = year;
	const notes = [
		...(total.computesNetInterest
			? [
					`The company file holds no net interest income for ${period.label}, so the chart subtracts the interest expense from the interest income.`,
				]
			: []),
		...(total.note === undefined ? [] : [total.note]),
	];
	return {
		title: "Revenue Flow by Source",
		caption: `${period.label} · ${file.company.currency}`,
		label: `Revenue flow by source, ${period.label}`,
		years: years.map((one) => one.period),
		year: toChartPeriod(period),
		whole: total.revenue,
		wholeName: "revenue",
		content: {
			kind: "flow",
			flow: industryFlow(sourcesLeft(total, compact), total),
			...(notes.length > 0 && { note: notes.join(" ") }),
		},
	};
}

/** Whether card 3.5 can show the revenue sources of the company, because its template is a bank or an insurer. */
export function hasRevenueSources({ company }: CompanyFile): boolean {
	return isBankOrInsurer(company.template);
}

/** Whether `template` is that of a bank or an insurer. Their layouts hold no operating income, so cards 2.3, 2.4, and 3.5 draw their statements by other rules. */
export function isBankOrInsurer(template: Nullable<IndustryTemplate>): boolean {
	return template === "bank" || template === "insurer";
}

/**
 * Returns the flow of a bank or an insurer, from `left` through the revenue
 * and the income before tax to the net income. Flow in equals flow out at each
 * node between, and no link is negative:
 *
 * - The revenue pays each cost, and the rest is the income before tax. A cost
 *   below zero, such as a release of the allowance for credit losses, is a
 *   source.
 * - "Other expenses" holds what the named costs leave open. When they hold more
 *   than the file leaves room for, a source "Other income" adds the difference.
 * - A loss before tax is a source that pays for the costs, and a net loss is a
 *   source that pays for the loss before tax.
 * - "Other items" holds what lies between the income before tax less the tax
 *   and the net income, such as discontinued operations.
 */
export function industryFlow(left: LeftSide, total: IndustryTotal): Flow {
	const { costs, revenue, pretaxIncome } = total;
	const isLoss = (pretaxIncome ?? 0) < 0;
	const items =
		total.incomeTax === null ? "Income tax and other items" : "Other items";
	const netLoss = node("netLoss", "Net loss");
	return buildFlow(
		// Within a column, the nodes draw in this order. The links of
		// the revenue sources never cross.
		[
			...left.before,
			...costs
				.filter(({ value }) => value < 0)
				.map(({ key, negativeName }) => ({
					key,
					name: negativeName,
					color: GAIN_COLOR,
				})),
			{ key: OTHER_GAINS, name: "Other income", color: GAIN_COLOR },
			node("revenue", total.name),
			...left.after,
			node("taxBenefit", "Tax benefit"),
			node("otherIncome", items),
			node("operatingIncome", "Income before tax"),
			...(isLoss ? [] : [netLoss]),
			...costs
				.filter(({ value }) => value >= 0)
				.map(({ key, name }) => ({ key, name, color: COST_COLOR })),
			{
				key: OTHER_COSTS,
				name: costs.length === 0 ? "Costs and expenses" : "Other expenses",
				color: COST_COLOR,
			},
			node("operatingLoss", "Loss before tax"),
			node("netIncome", "Net income"),
			node("tax", "Income tax"),
			node("otherExpenses", items),
			...(isLoss ? [netLoss] : []),
		],
		[
			...left.links,
			...costLinks(),
			...netLinks({ ...total, operatingIncome: pretaxIncome }),
		],
	);

	function costLinks(): Flow["links"] {
		if (pretaxIncome === null) return [];
		const rest = revenue - sumOf(costs) - pretaxIncome;
		return allocate(
			[
				...costs.map(({ key, value }) => [key, -value] as const),
				[OTHER_GAINS, -rest],
				[FLOW_KEYS.revenue, revenue],
				[FLOW_KEYS.operatingLoss, -pretaxIncome],
			],
			[
				[FLOW_KEYS.operatingIncome, pretaxIncome],
				...costs.map(({ key, value }) => [key, value] as const),
				[OTHER_COSTS, rest],
			],
			revenue,
		).map((one) => ({
			...one,
			color:
				one.from === FLOW_KEYS.operatingLoss
					? LOSS_COLOR
					: one.to === FLOW_KEYS.operatingIncome
						? GAIN_COLOR
						: COST_COLOR,
		}));
	}
}

/** Returns the left side of a flow that starts at the segments, with the balancing node of card 3.5. */
export function segmentsLeft(
	parts: readonly FlowPart[],
	revenue: number,
): LeftSide {
	return {
		before: parts,
		after: [
			node(
				"balance",
				drawnSum(parts) < revenue ? UNASSIGNED_NAME : BALANCE_NAME,
			),
		],
		links: partLinks(parts, revenue),
	};
}

/**
 * Returns the left side of a flow that starts at the revenue sources. The
 * interest income of a bank pays the interest expense first, and the rest is
 * the net interest income. "Other revenue" holds the revenue that no named
 * source gives. A source below zero, and "Other revenue losses" when the
 * sources add up to more than the revenue, take flow from the other sources.
 *
 * With `compact`, a bank starts at its net interest income, because a phone
 * has no room for one more column.
 */
export function sourcesLeft(total: IndustryTotal, compact = false): LeftSide {
	const { revenue, sources } = total;
	const rest = revenue - sumOf(sources);
	const interest = sources.find(({ key }) => key === NET_INTEREST_INCOME);
	const paid = compact ? null : total.interestExpense;
	const gains = [
		...sources.filter(({ value }) => value > 0),
		{ key: OTHER_REVENUE, name: "Other revenue", value: Math.max(rest, 0) },
	].map((line, index) => ({ ...line, color: seriesColor(index) }));
	const losses = [
		...sources
			.filter(({ value }) => value < 0)
			.map(({ key, negativeName, value }) => ({
				key,
				name: negativeName,
				value: -value,
			})),
		{
			key: REVENUE_LOSSES,
			name: "Other revenue losses",
			value: Math.max(-rest, 0),
		},
	];
	const colorOf = new Map(gains.map(({ key, color }) => [key, color]));
	const interestColor = colorOf.get(NET_INTEREST_INCOME) ?? COST_COLOR;
	const split =
		paid === null || interest === undefined
			? null
			: { expense: paid, net: interest.value };
	return {
		before: [
			...(split === null
				? []
				: [
						{
							key: INTEREST_INCOME,
							name: "Interest income",
							color: interestColor,
						},
					]),
			...gains,
			...(split === null
				? []
				: [
						{
							key: INTEREST_EXPENSE,
							name: "Interest expense",
							color: COST_COLOR,
						},
					]),
		],
		after: losses.map(({ key, name }) => ({ key, name, color: LOSS_COLOR })),
		links: [
			...(split === null
				? []
				: [
						{
							from: INTEREST_INCOME,
							to: NET_INTEREST_INCOME,
							value: split.net,
							color: interestColor,
						},
						{
							from: INTEREST_INCOME,
							to: INTEREST_EXPENSE,
							value: split.expense,
							color: COST_COLOR,
						},
					]),
			...allocate(
				gains.map(({ key, value }) => [key, value] as const),
				[
					[FLOW_KEYS.revenue as string, revenue],
					...losses.map(({ key, value }) => [key, value] as const),
				],
				revenue,
			).map((one) => ({
				...one,
				color:
					one.to === FLOW_KEYS.revenue
						? (colorOf.get(one.from) ?? COST_COLOR)
						: LOSS_COLOR,
			})),
		],
	};
}

/**
 * Returns the income statement of a bank or an insurer in one fiscal year, or
 * `null` when the revenue is missing or not above zero.
 *
 * - Some banks report a revenue before the interest expense. The interest
 *   income is then the source, and the interest expense is a cost. When the
 *   file lacks that expense, the rest of the costs holds it.
 * - When the file lacks the net interest income, it is the interest income less
 *   the interest expense.
 * - When the file lacks the income before tax, it is the net income plus the
 *   income tax, and the note says so.
 */
export function industryTotalOf(
	file: CompanyFile,
	{ endsOn, label }: FiscalPeriod,
): IndustryTotal | null {
	const { annual } = file.financials;
	const at = annual.periods.findIndex((period) => period.endsOn === endsOn);
	const amount = (concept: string) => annual.line(concept)[at] ?? null;
	const revenue = amount("Revenue");
	if (revenue === null || revenue <= 0) return null;
	const incomeTax = amount("IncomeTaxExpense");
	const netIncome = amount("NetIncome");
	const pretaxIncome = amount("PretaxIncome");
	const isComputed =
		pretaxIncome === null && incomeTax !== null && netIncome !== null;
	const statement =
		file.company.template === "bank"
			? bankLines(amount, revenue)
			: insurerLines(amount);
	return {
		...statement,
		revenue,
		pretaxIncome: isComputed ? netIncome + incomeTax : pretaxIncome,
		incomeTax,
		netIncome,
		...(isComputed && {
			note: `The company file holds no income before tax for ${label}, so the chart adds the income tax to the net income.`,
		}),
	};
}

type Statement = Pick<
	IndustryTotal,
	"name" | "sources" | "interestExpense" | "costs" | "computesNetInterest"
>;

/**
 * Whether the interest expense of a bank is a cost: the revenue holds the
 * interest income, and the file has an interest expense above zero. For the
 * name of the revenue, use {@link holdsInterestIncome}.
 */
export function isRevenueBeforeInterest(amount: LineReader): boolean {
	const paid = amount("OperatingInterestExpense");
	return paid !== null && paid > 0 && holdsInterestIncome(amount);
}

/** Whether a bank reports a revenue before the interest expense, but the file lacks that expense. */
export function lacksInterestExpense(amount: LineReader): boolean {
	return (
		amount("OperatingInterestExpense") === null && holdsInterestIncome(amount)
	);
}

/**
 * Whether the revenue of a bank holds the interest income: it is the interest
 * income plus the noninterest income, and not the net interest income plus the
 * noninterest income. The file can lack the interest expense.
 */
export function holdsInterestIncome(amount: LineReader): boolean {
	const revenue = amount("Revenue");
	const earned = amount("OperatingInterestIncome");
	if (revenue === null || earned === null) return false;
	const paid = amount("OperatingInterestExpense");
	const net =
		amount("NetInterestIncome") ?? (paid === null ? null : earned - paid);
	const other = amount("NoninterestIncome") ?? 0;
	return (
		(net === null || !isNear(revenue, net + other, revenue)) &&
		isNear(revenue, earned + other, revenue)
	);
}

/** Whether two amounts are equal but for rounding, relative to the revenue. */
function isNear(one: number, two: number, revenue: number): boolean {
	return Math.abs(one - two) <= Math.abs(revenue) * MAX_ROUNDING_SHARE;
}

function bankLines(amount: LineReader, revenue: number): Statement {
	const earned = amount("OperatingInterestIncome");
	const paid = amount("OperatingInterestExpense");
	const hasInterest = earned !== null && paid !== null && paid > 0;
	const filedNet = amount("NetInterestIncome");
	const net = filedNet ?? (hasInterest ? earned - paid : null);
	const holdsInterest = holdsInterestIncome(amount);
	const splits =
		hasInterest &&
		net !== null &&
		net > 0 &&
		isNear(earned - paid, net, revenue);
	return {
		name: holdsInterest ? "Total revenue" : "Net revenue",
		sources: held([
			holdsInterest
				? [
						INTEREST_INCOME,
						"Interest income",
						"Negative interest income",
						earned,
					]
				: [
						NET_INTEREST_INCOME,
						"Net interest income",
						"Net interest cost",
						net,
					],
			[
				"__noninterestIncome",
				"Noninterest income",
				"Noninterest loss",
				amount("NoninterestIncome"),
			],
		]),
		interestExpense: splits && !holdsInterest ? paid : null,
		computesNetInterest: filedNet === null && net !== null && !holdsInterest,
		costs: held([
			[
				INTEREST_EXPENSE,
				"Interest expense",
				"Negative interest expense",
				isRevenueBeforeInterest(amount) ? paid : null,
			],
			[
				"__provision",
				"Provision for credit losses",
				"Release of credit losses",
				amount("ProvisionForCreditLosses"),
			],
			[
				"__noninterestExpense",
				"Noninterest expense",
				"Negative noninterest expense",
				amount("NoninterestExpense"),
			],
		]),
	};
}

function insurerLines(amount: LineReader): Statement {
	return {
		name: "Total revenue",
		sources: held([
			[
				"__premiums",
				"Premiums earned",
				"Negative premiums earned",
				amount("PremiumsEarned"),
			],
			[
				"__investmentIncome",
				"Net investment income",
				"Net investment loss",
				amount("NetInvestmentIncome"),
			],
		]),
		interestExpense: null,
		computesNetInterest: false,
		costs: held([
			[
				"__benefits",
				"Benefits, losses and expenses",
				"Negative benefits, losses and expenses",
				amount("BenefitsLossesAndExpenses"),
			],
		]),
	};
}

/** Keeps the lines with a value. */
function held(
	lines: readonly (readonly [string, string, string, Nullable<number>])[],
): SignedLine[] {
	return lines.flatMap(([key, name, negativeName, value]) =>
		value === null ? [] : [{ key, name, negativeName, value }],
	);
}

function sumOf(lines: readonly SignedLine[]): number {
	return lines.reduce((sum, { value }) => sum + value, 0);
}
