/**
 * # Flow Links
 *
 * The nodes, colors, and links that the flows of card 3.5 share: the parts that
 * join into the revenue, and the way from the result to the net income.
 */
import type { FlowLink, FlowNode } from "../../../components/company/flow";
import type { Nullable } from "../../../lib/company/types";

/** The name of the node that takes what the parts hold above the revenue they split. */
export const BALANCE_NAME = "Other and eliminations";

/** The name of the node that holds the revenue that no part names. */
export const UNASSIGNED_NAME = "Unassigned revenue";

/** The keys of the nodes that are no part. A member of a filing never starts with `__`. */
export const FLOW_KEYS = {
	balance: "__balance",
	revenue: "__revenue",
	profit: "__profit",
	incomeOutside: "__incomeOutside",
	costsOutside: "__costsOutside",
	grossProfit: "__grossProfit",
	cost: "__cost",
	expenses: "__expenses",
	research: "__research",
	admin: "__admin",
	otherOperatingExpenses: "__otherOperatingExpenses",
	operatingIncome: "__operatingIncome",
	operatingLoss: "__operatingLoss",
	otherOperatingIncome: "__otherOperatingIncome",
	otherIncome: "__otherIncome",
	otherExpenses: "__otherExpenses",
	tax: "__tax",
	taxBenefit: "__taxBenefit",
	netIncome: "__netIncome",
	netLoss: "__netLoss",
} as const;

/** The least gap between the parts and the revenue that takes a node, as a share of the revenue. It leaves out the error of float sums. */
const MIN_GAP_SHARE = 1e-9;

/** How far the lines of a filing can miss their total through rounding, as a share of the revenue. */
export const MAX_ROUNDING_SHARE = 1e-3;

/** A part that flows into the revenue, such as a segment in one fiscal year. */
export interface FlowPart {
	readonly key: string;
	readonly name: string;
	readonly revenue: Nullable<number>;
	readonly color: string;
}

/** The revenue that the parts add up to, and the income lines that it flows on into. */
export interface FlowTotal {
	/** The name of the revenue node, such as `Total revenue`. */
	readonly name: string;
	/** The revenue, above zero. */
	readonly revenue: number;
	readonly costOfRevenue: Nullable<number>;
	/** The research and development expense, or `null` when the file lacks it. */
	readonly researchDevelopment: Nullable<number>;
	/** The selling, general, and administrative expense, or `null` when the file lacks it. */
	readonly sellingGeneralAdmin: Nullable<number>;
	readonly operatingIncome: Nullable<number>;
	/** The income tax, below zero for a benefit. */
	readonly incomeTax: Nullable<number>;
	/** The income before tax, or `null` when the file lacks it. */
	readonly pretaxIncome: Nullable<number>;
	/** The net income, or `null` when the flow ends at the operating income. */
	readonly netIncome: Nullable<number>;
}

/**
 * Returns the nodes that {@link netLinks} connects to the operating income:
 * the tax benefit and the other income, which draw above it, then the net
 * income, the tax, the other expenses, and the net loss.
 */
export function netNodes(total: FlowTotal) {
	const hasItems = hasOtherItems(total);
	return [
		node("taxBenefit", "Tax benefit"),
		node(
			"otherIncome",
			hasItems ? "Other income and items" : "Other income, net",
		),
		node("netIncome", "Net income"),
		node("tax", "Income tax"),
		node(
			"otherExpenses",
			total.incomeTax === null
				? "Tax and other expenses"
				: hasItems
					? "Other expenses and items"
					: "Other expenses",
		),
		node("netLoss", "Net loss"),
	] as const;
}

/** Whether the net income holds more than the income before tax less the tax, such as discontinued operations. */
function hasOtherItems({
	revenue,
	pretaxIncome,
	incomeTax,
	netIncome,
}: FlowTotal): boolean {
	return (
		pretaxIncome !== null &&
		netIncome !== null &&
		isGap(Math.abs(pretaxIncome - (incomeTax ?? 0) - netIncome), revenue)
	);
}

/** The color of each node that is no part. The costs stay quiet, and the result takes the color of its sign. */
const NODE_COLORS: Readonly<Record<keyof typeof FLOW_KEYS, string>> = {
	balance: "var(--muted-foreground)",
	revenue: "var(--foreground)",
	profit: "var(--positive)",
	incomeOutside: "var(--positive)",
	costsOutside: "var(--muted-foreground)",
	grossProfit: "var(--positive)",
	cost: "var(--muted-foreground)",
	expenses: "var(--muted-foreground)",
	research: "var(--muted-foreground)",
	admin: "var(--muted-foreground)",
	otherOperatingExpenses: "var(--muted-foreground)",
	operatingIncome: "var(--positive)",
	operatingLoss: "var(--negative)",
	otherOperatingIncome: "var(--positive)",
	otherIncome: "var(--positive)",
	otherExpenses: "var(--muted-foreground)",
	tax: "var(--muted-foreground)",
	taxBenefit: "var(--positive)",
	netIncome: "var(--positive)",
	netLoss: "var(--negative)",
};

/** Returns a node that is no part, in the color of its kind. */
export function node(kind: keyof typeof FLOW_KEYS, name: string) {
	return { key: FLOW_KEYS[kind], name, color: NODE_COLORS[kind] };
}

/** The keys of the nodes that hold an amount of the filing. The keys from `__interestIncome` on are those of a bank or an insurer in `industryFlow.ts`. */
const FILED_KEYS: ReadonlySet<string> = new Set([
	FLOW_KEYS.revenue,
	FLOW_KEYS.operatingIncome,
	FLOW_KEYS.operatingLoss,
	FLOW_KEYS.research,
	FLOW_KEYS.admin,
	FLOW_KEYS.tax,
	FLOW_KEYS.taxBenefit,
	FLOW_KEYS.netIncome,
	FLOW_KEYS.netLoss,
	"__interestIncome",
	"__interestExpense",
	"__netInterestIncome",
	"__noninterestIncome",
	"__provision",
	"__noninterestExpense",
	"__premiums",
	"__investmentIncome",
	"__benefits",
]);

/**
 * Whether a flow draws an amount that we calculate, such as the gross profit
 * or an unassigned revenue. A flow that only joins its parts into the revenue
 * draws none, and neither does the flow of a bank whose filed lines add up. A
 * `note` of card 3.5 names an amount that the chart calculates.
 */
export function drawsCalculated({
	flow,
	note,
}: {
	readonly flow: { readonly nodes: readonly Pick<FlowNode, "key">[] };
	readonly note?: string;
}): boolean {
	return (
		note !== undefined ||
		flow.nodes.some(({ key }) => key.startsWith("__") && !FILED_KEYS.has(key))
	);
}

/** Links two nodes in the color of the node that `colored` names. */
export function link(
	from: keyof typeof FLOW_KEYS,
	to: keyof typeof FLOW_KEYS,
	value: number,
	colored: keyof typeof FLOW_KEYS = to,
): FlowLink {
	return {
		from: FLOW_KEYS[from],
		to: FLOW_KEYS[to],
		value,
		color: NODE_COLORS[colored],
	};
}

/** Returns the links from the parts to the revenue, and those of the balancing node. */
export function partLinks(
	parts: readonly FlowPart[],
	revenue: number,
): FlowLink[] {
	const sum = drawnSum(parts);
	const gap = revenue - sum;
	const excess = isGap(-gap, revenue) ? -gap : 0;
	return [
		...parts.flatMap(({ key, revenue: value, color }) => {
			const taken = ((value ?? 0) / sum) * excess;
			return [
				{
					from: key,
					to: FLOW_KEYS.revenue,
					value: (value ?? 0) - taken,
					color,
				},
				{ from: key, to: FLOW_KEYS.balance, value: taken, color },
			];
		}),
		link("balance", "revenue", isGap(gap, revenue) ? gap : 0, "balance"),
	];
}

/**
 * Returns the links from the operating income or loss to the net income or
 * loss. The operating income pays the tax first.
 */
export function netLinks(
	total: Pick<
		FlowTotal,
		"revenue" | "operatingIncome" | "incomeTax" | "netIncome"
	>,
): FlowLink[] {
	const { revenue, operatingIncome, netIncome } = total;
	if (operatingIncome === null || netIncome === null) return [];
	const tax = total.incomeTax ?? 0;
	const rest = netIncome + tax - operatingIncome;
	const other = isGap(Math.abs(rest), revenue) ? rest : 0;
	return allocate<keyof typeof FLOW_KEYS, keyof typeof FLOW_KEYS>(
		[
			["operatingIncome", operatingIncome],
			["taxBenefit", -tax],
			["otherIncome", other],
			["netLoss", -netIncome],
		],
		[
			["operatingLoss", -operatingIncome],
			["tax", tax],
			["otherExpenses", -other],
			["netIncome", netIncome],
		],
		revenue,
	).map(({ from, to, value }) =>
		link(
			from,
			to,
			value,
			to === "netIncome" || to === "operatingLoss" ? from : to,
		),
	);
}

/**
 * Shares the amounts of `sources` out to `sinks`. Both add up to the same sum,
 * so each source in turn fills the next open sink, and no two links cross when
 * the nodes draw in these orders. An amount that is not above zero takes no
 * part, and a rest of a float sum, by {@link isGap} on `revenue`, is no link.
 */
export function allocate<From, To>(
	sources: readonly (readonly [From, number])[],
	sinks: readonly (readonly [To, number])[],
	revenue: number,
): { from: From; to: To; value: number }[] {
	const open = sinks.map(([to, amount]) => ({ to, amount }));
	return sources.flatMap(([from, amount]) => {
		let left = Math.max(amount, 0);
		return open.flatMap((sink) => {
			const value = Math.min(left, Math.max(sink.amount, 0));
			left -= value;
			sink.amount -= value;
			return isGap(value, revenue) ? [{ from, to: sink.to, value }] : [];
		});
	});
}

/** `true` when `gap` is more than the error of a float sum, for amounts that are parts of `revenue`. */
export function isGap(gap: number, revenue: number): boolean {
	return gap > revenue * MIN_GAP_SHARE;
}

/** Sums the parts that draw a link, those with a revenue above zero. */
export function drawnSum(parts: readonly FlowPart[]): number {
	return parts.reduce((sum, part) => sum + Math.max(part.revenue ?? 0, 0), 0);
}
