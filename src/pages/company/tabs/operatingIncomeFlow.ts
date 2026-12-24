import { amountFormat } from "@/components/screener/format";
import { buildFlow, type Flow } from "../../../components/company/flow";
import { seriesColor } from "../../../components/company/periodChart";
import type {
	CompanyFile,
	SegmentAxis,
	SegmentsHistory,
} from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import { toChartPeriod } from "./chartSeries";
import {
	ENTRY_NOUN,
	partsOf,
	type SegmentPart,
	segmentParts,
	segmentWindow,
} from "./segmentCards";
import {
	allocate,
	FLOW_KEYS,
	type FlowTotal,
	isGap,
	netLinks,
	netNodes,
	node,
} from "./flowLinks";
import { type SegmentFlowCard, totalOf } from "./segmentFlow";

/** A part with its operating income in one fiscal year, below zero for a loss. */
export interface IncomePart {
	readonly key: string;
	readonly name: string;
	readonly operatingIncome: Nullable<number>;
	/** The color of a part that earns. A part that loses draws in `negative`. */
	readonly color: string;
}

/** The company, or the segment that the parts split, with an operating income. */
type IncomeTotal = FlowTotal & { readonly operatingIncome: number };

/**
 * Returns the flow from the parts that earn, through their profit, to the
 * operating income and on to the net income. Flow in equals flow out at each
 * node between, and no link is negative:
 *
 * - Each part with a loss takes its loss out of the profit of the others.
 * - When the parts earn more than the operating income, a node "Costs outside
 *   the segments" takes the rest. When they earn less, a source "Income outside
 *   the segments" adds it.
 * - An operating loss is a source that pays for the losses and the costs that
 *   the profit does not cover.
 * - From the operating income on, the flow is that of {@link netLinks}.
 *
 * `noun` names one part, such as `Segment`.
 */
export function operatingIncomeFlow(
	parts: readonly IncomePart[],
	total: IncomeTotal,
	noun: string,
): Flow {
	const { operatingIncome, revenue } = total;
	const earning = parts.filter((part) => (part.operatingIncome ?? 0) > 0);
	const losing = parts.filter((part) => (part.operatingIncome ?? 0) < 0);
	const outside = outsideOf(parts, total);
	const profit = profitOf(parts);
	const [taxBenefit, otherIncome, ...netEnds] = netNodes(total);
	const costs = node("costsOutside", `Costs outside the ${plural(noun)}`);
	const colorOf = new Map([
		[FLOW_KEYS.operatingIncome as string, "var(--positive)"],
		[costs.key, costs.color],
	]);
	return buildFlow(
		// Within a column, the nodes draw in this order. No two links cross.
		[
			...earning,
			node("incomeOutside", `Income outside the ${plural(noun)}`),
			node("profit", `${noun[0]}${noun.slice(1).toLowerCase()} profit`),
			taxBenefit,
			otherIncome,
			node("operatingIncome", "Operating income"),
			costs,
			...losing.map(({ key, name }) => ({
				key,
				name: `${name} loss`,
				color: "var(--negative)",
			})),
			node("operatingLoss", "Operating loss"),
			...netEnds,
		],
		[
			...earning.map(({ key, operatingIncome: value, color }) => ({
				from: key,
				to: FLOW_KEYS.profit,
				value: value ?? 0,
				color,
			})),
			...allocate(
				[
					[FLOW_KEYS.incomeOutside, -outside],
					[FLOW_KEYS.profit, profit],
					[FLOW_KEYS.operatingLoss, -operatingIncome],
				],
				[
					[FLOW_KEYS.operatingIncome, operatingIncome],
					[costs.key, outside],
					...losing.map(
						(part) => [part.key, -(part.operatingIncome ?? 0)] as const,
					),
				],
				revenue,
			).map((one) => ({
				...one,
				color:
					one.from === FLOW_KEYS.operatingLoss
						? "var(--negative)"
						: (colorOf.get(one.to) ?? "var(--negative)"),
			})),
			...netLinks(total),
		],
	);
}

/**
 * Returns card 3.5 with the flow of the operating income for `axis`, in the
 * fiscal year that ends on `endsOn`, or in the latest year with an operating
 * income of a part when `endsOn` is `null` or no such year. A part with no
 * operating income in any year is left out. The others take the order and the
 * fold of {@link segmentParts}, from the years with an operating income only.
 * Each keeps its color of card 3.1, and a part that card 3.1 folds takes a
 * free one. On the `subsegment` axis, `parent` names the business segment that
 * the parts split.
 * The result is `null` when no fiscal year holds the operating incomes of two
 * parts, as for the products.
 */
export function operatingIncomeFlowCard(
	file: CompanyFile,
	axis: SegmentAxis,
	parent: Nullable<string>,
	endsOn: Nullable<string>,
): SegmentFlowCard | null {
	const reported = partsOf(file.segments, parent);
	const history = incomeOnly(reported);
	const window = segmentWindow(history, axis) ?? { from: 0, to: 0 };
	const parts = segmentParts(history, axis, window);
	const colors = colorsOf(
		parts,
		segmentParts(
			reported,
			axis,
			segmentWindow(reported, axis) ?? { from: 0, to: 0 },
		),
	);
	const years = history.fiscalYears
		.slice(window.from, window.to)
		.map((period, index) => ({ period, parts: partsIn(parts, colors, index) }))
		.filter((one) => one.parts.length > 0)
		.reverse();
	if (years.every((one) => one.parts.length < 2)) return null;
	const { period, parts: drawn } =
		years.find((one) => one.period.endsOn === endsOn) ?? years[0];
	const total = totalOf(file, parent, period);
	const noun = ENTRY_NOUN[axis];
	const lowerNoun = noun.toLowerCase();
	const currency = file.company.currency;
	return {
		number: "3.5",
		title: `Operating Income Flow by ${noun}`,
		caption: `${period.label} · ${currency}`,
		label: `Operating income flow by ${lowerNoun}, ${period.label}`,
		years: years.map((one) => one.period),
		year: toChartPeriod(period),
		whole: profitOf(drawn),
		wholeName: `${lowerNoun} profit`,
		content: contentOf(),
	};

	function contentOf(): SegmentFlowCard["content"] {
		if (drawn.length < 2) {
			return {
				kind: "empty",
				reason: `The company file holds the operating income of one ${lowerNoun} in ${period.label}. This chart needs two or more.`,
			};
		}
		const holder = parent === null ? "the company" : "this segment";
		if (total === null) {
			return {
				kind: "empty",
				reason: `The company file holds no revenue above zero for ${holder} in ${period.label}.`,
			};
		}
		if (!hasIncome(total)) {
			return {
				kind: "empty",
				reason: `The company file holds no operating income for ${holder} in ${period.label}.`,
			};
		}
		if (profitOf(drawn) === 0) {
			return {
				kind: "empty",
				reason: `No ${lowerNoun} made a profit in ${period.label}, so no profit flows on. Card 3.2 shows the losses.`,
			};
		}
		const format = amountFormat(currency);
		const outside = outsideOf(drawn, total);
		const note = (word: string, name: string) =>
			`The operating incomes of the ${plural(noun)} add up to ${format(Math.abs(outside))} ${word} than that of ${parent === null ? "the company" : "the segment"}. "${name} outside the ${plural(noun)}" holds the difference.`;
		return {
			kind: "flow",
			flow: operatingIncomeFlow(drawn, total, noun),
			...(outside > 0 && { note: note("more", "Costs") }),
			...(outside < 0 && { note: note("less", "Income") }),
		};
	}
}

function hasIncome(total: FlowTotal): total is IncomeTotal {
	return total.operatingIncome !== null;
}

/** Sums the operating incomes above zero. */
function profitOf(parts: readonly IncomePart[]): number {
	return parts.reduce(
		(sum, { operatingIncome }) => sum + Math.max(operatingIncome ?? 0, 0),
		0,
	);
}

/**
 * Returns the operating incomes of the parts less that of the whole. Above zero,
 * it is a cost that no part holds. Below zero, it is an income that no part
 * holds.
 */
function outsideOf(
	parts: readonly IncomePart[],
	{ operatingIncome, revenue }: IncomeTotal,
): number {
	const outside =
		parts.reduce((sum, part) => sum + (part.operatingIncome ?? 0), 0) -
		operatingIncome;
	return isGap(Math.abs(outside), revenue) ? outside : 0;
}

/**
 * Keeps the segments with an operating income in at least one year. It drops
 * the revenue of a year without one, because the fold gives "Other" no
 * operating income when a folded segment holds only a revenue.
 */
function incomeOnly(history: SegmentsHistory): SegmentsHistory {
	return {
		...history,
		segments: history.segments
			.filter(({ operatingIncome }) =>
				operatingIncome.some((value) => value !== null),
			)
			.map((segment) => ({
				...segment,
				revenue: segment.revenue.map((value, year) =>
					segment.operatingIncome[year] === null ? null : value,
				),
			})),
	};
}

/**
 * Returns the color of each part by its key. A part of card 3.1, which `drawn`
 * lists, keeps the color it has there. A part that card 3.1 folds takes the
 * next color that no other part holds.
 */
function colorsOf(
	parts: readonly SegmentPart[],
	drawn: readonly SegmentPart[],
): ReadonlyMap<string, string> {
	const placeOf = new Map(drawn.map(({ key }, place) => [key, place]));
	const taken = new Set(parts.map(({ key }) => placeOf.get(key)));
	const free = parts.map((_, place) => place).filter((one) => !taken.has(one));
	return new Map(
		parts.map(({ key }) => [
			key,
			seriesColor(placeOf.get(key) ?? free.shift() ?? 0),
		]),
	);
}

/** Returns the parts with an operating income at `index`, in their `colors`. */
function partsIn(
	parts: readonly SegmentPart[],
	colors: ReadonlyMap<string, string>,
	index: number,
): IncomePart[] {
	return parts
		.map(({ key, name, operatingIncome }) => ({
			key,
			name,
			operatingIncome: operatingIncome[index] ?? null,
			color: colors.get(key) ?? seriesColor(0),
		}))
		.filter(({ operatingIncome }) => operatingIncome !== null);
}

function plural(noun: string): string {
	return `${noun.toLowerCase()}s`;
}
