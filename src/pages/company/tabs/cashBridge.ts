import type {
	FinancialsBlock,
	FiscalPeriod,
} from "../../../lib/company/companyFile";
import { derivedQuarters } from "../../../lib/company/derivedQuarters";
import type { PeriodView } from "../../../lib/company/tabs";

/** A section of the cash bridge, one per cash flow statement roll-up. */
export type BridgeSectionKey = "operating" | "investing" | "financing";

/**
 * What a bridge row draws: a step of a section of the cash bridge, the free
 * cash flow, the net change in cash, a row of the income bridge, or a row of
 * the share count bridge.
 */
export type BridgeTone =
	BridgeSectionKey | "freeCashFlow" | "netChange" | "income" | "shares";

/** One row of the bridge, a bar that runs from `from` to `to`. */
export interface BridgeRow {
	readonly key: string;
	readonly label: string;
	readonly tone: BridgeTone;
	/** `true` for a total, which runs from zero, such as operating cash flow. */
	readonly total: boolean;
	/** `true` for a bar that runs from zero: net income or a total. */
	readonly fromZero: boolean;
	readonly value: number;
	readonly from: number;
	readonly to: number;
}

/** One roll-up of the statement, its total, and its rows. */
export interface BridgeSection {
	readonly key: string;
	/** The name of the roll-up, or `null` for a bridge of one section with no heading. */
	readonly label: string | null;
	readonly total: number;
	readonly rows: readonly BridgeRow[];
}

/**
 * A bridge of one period: the cash bridge, from net income to the net change
 * in cash, or the income bridge, from revenue to net income.
 */
export interface Bridge {
	readonly period: FiscalPeriod;
	/** Says which total the card computes, because the file lacks it. */
	readonly note?: string;
	/** `true` when a line that the bridge reads is a derived quarter in the period. */
	readonly derived: boolean;
	readonly sections: readonly BridgeSection[];
	/** The rows after the sections, such as the net change in cash. */
	readonly closing: readonly BridgeRow[];
	/** The lowest and the highest end of any bar, zero included. */
	readonly low: number;
	readonly high: number;
}

/** The lines that a bridge needs. Without one of them, a period has no bridge. */
const ROLL_UPS = [
	"OperatingCashFlow",
	"InvestingCashFlow",
	"FinancingCashFlow",
] as const;

/**
 * Returns the cash bridge of the period at `index`, or `null` when the file
 * lacks net income or a roll-up in that period. Operating cash flow starts
 * from net income and adds depreciation, share-based compensation, and the
 * rest as "Working capital and other". Investing subtracts capital
 * expenditures, which gives free cash flow, then the other investing. Financing
 * subtracts repurchases and dividends, then the other financing. The bridge
 * ends at the net change in cash, the sum of the roll-ups and the exchange
 * rate effect. A missing line takes no row, and the "other" row of its
 * section holds its amount. The file writes an outflow, such as capital
 * expenditures, as a positive number, so the bridge subtracts it.
 */
export function cashBridge(
	block: FinancialsBlock,
	view: PeriodView,
	index: number,
): Bridge | null {
	// Records each line that the bridge reads. A quarter is derived when one of them is.
	const reads: string[] = [];
	const at = (line: string) => {
		reads.push(line);
		return block.line(line)[index] ?? null;
	};
	const netIncome = at("NetIncome");
	const [operating, investing, financing] = ROLL_UPS.map(at);
	const period = block.periods[index];
	if (
		period === undefined ||
		netIncome === null ||
		operating === null ||
		investing === null ||
		financing === null
	) {
		return null;
	}
	const steps = new Running();
	const capex = at("CapitalExpenditures");
	const sections: BridgeSection[] = [
		{
			key: "operating",
			label: "Operating",
			total: operating,
			rows: [
				steps.start("netIncome", "Net income", "operating", netIncome),
				...steps.parts(
					"operating",
					operating,
					[
						[
							"depreciation",
							"Depreciation and amortization",
							at("DepreciationAmortization"),
						],
						[
							"shareBasedCompensation",
							"Share-based compensation",
							at("ShareBasedCompensation"),
						],
					],
					["workingCapital", "Working capital and other"],
				),
				steps.total(
					"operatingCashFlow",
					"Operating cash flow",
					"operating",
					operating,
				),
			],
		},
		{
			key: "investing",
			label: "Investing",
			total: investing,
			rows: [
				...(capex === null
					? []
					: [
							steps.step(
								"capitalExpenditures",
								"Capital expenditures",
								"investing",
								-capex,
							),
							steps.mark("freeCashFlow", "Free cash flow", "freeCashFlow"),
						]),
				steps.step(
					"otherInvesting",
					"All other investing",
					"investing",
					investing + (capex ?? 0),
				),
			],
		},
		{
			key: "financing",
			label: "Financing",
			total: financing,
			rows: steps.parts(
				"financing",
				operating + investing + financing,
				[
					[
						"shareRepurchases",
						"Share repurchases",
						negate(at("ShareRepurchases")),
					],
					["dividendsPaid", "Dividends paid", negate(at("DividendsPaid"))],
				],
				["otherFinancing", "All other financing"],
			),
		},
	];
	const exchange = at("ExchangeRateEffect");
	const closing = [
		...(exchange === null || exchange === 0
			? []
			: [
					steps.step(
						"exchangeRate",
						"Exchange rate effect",
						"netChange",
						exchange,
					),
				]),
		steps.total(
			"netChange",
			"Net change in cash",
			"netChange",
			operating + investing + financing + (exchange ?? 0),
		),
	];
	const derived =
		view === "quarterly" && derivedQuarters(block, reads)[index] === true;
	return { period, derived, sections, closing, ...steps.extent() };
}

function negate(value: number | null): number | null {
	return value === null ? null : -value;
}

/** Keeps the running total of a bridge while it adds its rows. */
export class Running {
	/** The running total after the last row. */
	private level = 0;
	private low = 0;
	private high = 0;

	/** A bar from zero that sets the running total, such as net income. */
	start(
		key: string,
		label: string,
		tone: BridgeTone,
		value: number,
	): BridgeRow {
		return this.row(key, label, tone, false, true, 0, value);
	}

	/** A bar from the running total that moves it by `value`. */
	step(key: string, label: string, tone: BridgeTone, value: number): BridgeRow {
		return this.row(
			key,
			label,
			tone,
			false,
			false,
			this.level,
			this.level + value,
		);
	}

	/** A total from zero that resets the running total, such as operating cash flow. */
	total(
		key: string,
		label: string,
		tone: BridgeTone,
		value: number,
	): BridgeRow {
		return this.row(key, label, tone, true, true, 0, value);
	}

	/** A total from zero at the running total, which leaves it as it is. */
	mark(key: string, label: string, tone: BridgeTone): BridgeRow {
		return this.row(key, label, tone, true, true, 0, this.level);
	}

	/**
	 * Steps for each part that has a value, then one "other" step that brings
	 * the running total to `target`.
	 */
	parts(
		tone: BridgeSectionKey,
		target: number,
		parts: readonly (readonly [string, string, number | null])[],
		other: readonly [string, string],
	): BridgeRow[] {
		const rows = parts
			.filter(
				(part): part is readonly [string, string, number] => part[2] !== null,
			)
			.map(([key, label, value]) => this.step(key, label, tone, value));
		return [...rows, this.step(other[0], other[1], tone, target - this.level)];
	}

	extent(): { low: number; high: number } {
		return { low: this.low, high: this.high };
	}

	private row(
		key: string,
		label: string,
		tone: BridgeTone,
		total: boolean,
		fromZero: boolean,
		from: number,
		to: number,
	): BridgeRow {
		this.level = to;
		this.low = Math.min(this.low, from, to);
		this.high = Math.max(this.high, from, to);
		return { key, label, tone, total, fromZero, value: to - from, from, to };
	}
}

/**
 * How far the axis of a bridge reaches on each side of zero, as a multiple of
 * the largest bar that runs from zero. Without the bound, one huge step, such
 * as an acquisition, squeezes every other bar of the bridge.
 */
export const BRIDGE_BOUND = 2;

/** The span of the bridge axis, from `low` to `high`, zero included. */
export interface BridgeAxis {
	readonly low: number;
	readonly high: number;
}

/**
 * Returns the axis of `bridge`: the span of its bars, bounded at
 * {@link BRIDGE_BOUND} times the largest bar that runs from zero, such as net
 * income or a total. A bridge whose bars from zero are all zero keeps its
 * span.
 */
export function bridgeAxis(bridge: Bridge): BridgeAxis {
	const fromZero = bridgeRows(bridge)
		.filter(({ fromZero }) => fromZero)
		.map(({ to }) => Math.abs(to));
	const limit = Math.max(0, ...fromZero) * BRIDGE_BOUND;
	if (limit === 0) return withRoom({ low: bridge.low, high: bridge.high });
	return withRoom({
		low: Math.max(bridge.low, -limit),
		high: Math.min(bridge.high, limit),
	});
}

/** The least width of a bar, in percent of its cell. */
const MIN_BAR_WIDTH = 0.5;

/**
 * Returns `axis` with room for the least width of a bar on each side of zero
 * that holds a value, so a small bar stays on its side of the zero line.
 */
export function withRoom({ low, high }: BridgeAxis): BridgeAxis {
	const room = MIN_BAR_WIDTH / (100 - MIN_BAR_WIDTH);
	return {
		low: low < 0 ? Math.min(low, -high * room) : low,
		high: high > 0 ? Math.max(high, -low * room) : high,
	};
}

/**
 * Returns where `value` sits on `axis`, in percent from its low end. A value
 * past the axis sits on the bound.
 */
export function placeOnAxis(value: number, axis: BridgeAxis): number {
	const span = axis.high - axis.low || 1;
	const bounded = Math.min(Math.max(value, axis.low), axis.high);
	return ((bounded - axis.low) / span) * 100;
}

/** The left edge and the width of a bar in its cell, in percent. */
export interface BarSpan {
	readonly left: number;
	readonly width: number;
}

/**
 * Returns where the bar from `from` to `to` sits on `axis`. A bar is at least
 * 0.5% wide and grows from `from` toward `to`. If both ends are on one side of
 * zero, the bar stays on that side. A bar that lies fully past a bound stays inside its cell.
 */
export function barSpan(
	{ from, to }: Pick<BridgeRow, "from" | "to">,
	axis: BridgeAxis,
): BarSpan {
	const start = placeOnAxis(from, axis);
	const width = Math.max(
		MIN_BAR_WIDTH,
		Math.abs(placeOnAxis(to, axis) - start),
	);
	const grown = to < from ? start - width : start;
	const zero = placeOnAxis(0, axis);
	const isAbove = Math.min(from, to) >= 0;
	const isBelow = Math.max(from, to) <= 0;
	const left = isAbove
		? Math.max(grown, zero)
		: isBelow
			? Math.min(grown, zero - width)
			: grown;
	return { left: Math.min(Math.max(left, 0), 100 - width), width };
}

/**
 * The ends of a bar that the axis cuts. A cut bar draws to the bound and
 * ends in a break mark, and its amount stays in full beside it.
 */
export interface CutEnds {
	readonly low: boolean;
	readonly high: boolean;
}

/** Returns which ends of `row` lie past `axis`. */
export function cutEnds(row: BridgeRow, axis: BridgeAxis): CutEnds {
	return {
		low: Math.min(row.from, row.to) < axis.low,
		high: Math.max(row.from, row.to) > axis.high,
	};
}

/** Every row of `bridge`, top to bottom. */
export function bridgeRows(bridge: Bridge): readonly BridgeRow[] {
	return [...bridge.sections.flatMap(({ rows }) => rows), ...bridge.closing];
}

/**
 * The colors of the bridge. A color says what a bar does to the cash: a step
 * that adds cash, a step that takes cash away, a total, or free cash flow. A
 * step of zero moves no cash and takes the color of a total.
 */
export const BRIDGE_COLOR = {
	inflow: "var(--chart-1)",
	outflow: "var(--chart-3)",
	total: "var(--muted-foreground)",
	freeCashFlow: "var(--primary)",
} as const;

/** Returns the color of a bridge row from its sign and kind. */
export function bridgeColor({ tone, total, value }: BridgeRow): string {
	if (tone === "freeCashFlow") return BRIDGE_COLOR.freeCashFlow;
	if (total || value === 0) return BRIDGE_COLOR.total;
	return value < 0 ? BRIDGE_COLOR.outflow : BRIDGE_COLOR.inflow;
}
