import type {
	ChartSeries,
	ChartSeriesProps,
} from "../../../components/company/ChartCard";
import { formatInUnit } from "../../../components/company/format";
import type {
	CompanyFile,
	FinancialsBlock,
} from "../../../lib/company/companyFile";
import { derivedQuarters } from "../../../lib/company/derivedQuarters";
import type { PeriodView } from "../../../lib/company/tabs";
import type { Nullable } from "../../../lib/company/types";
import {
	amountFormat,
	formatPercentTick,
	toChartPeriod,
	windowStart,
} from "./chartSeries";
import { debtLine } from "./debtLine";

/** A comparison of card 2.4. */
export type ComparisonKey = "netIncome" | "capex" | "debt" | "margin" | "sbc";

/** Card 2.4 for one comparison, ready to draw. */
export interface FcfComparison {
	readonly key: ComparisonKey;
	/** The text of its button, such as `Net income`. */
	readonly label: string;
	/** The end of the card title, such as `Net Income` in `Free Cash Flow vs Net Income`. */
	readonly title: string;
	/** The question that the comparison answers. */
	readonly question: string;
	/** The unit of the lines for the caption, such as `percent`, or `null` for the currency. */
	readonly unit: string | null;
	/** The free cash flow and what it is set against, as lines. */
	readonly data: ChartSeriesProps;
	/** Writes a value tick, or `undefined` for the compact amount. */
	readonly formatTick?: (value: number) => string;
	/** The ratio of the comparison in each period of `data`, or `null`. */
	readonly ratios: readonly Nullable<number>[];
	/** Writes a ratio, such as `103%` or `0.5 years`. */
	readonly formatRatio: (ratio: number) => string;
	/** Says what the ratio means, such as `of net income turned into free cash flow`. */
	readonly ratioMeaning: string;
}

/** The lines that a value of free cash flow reads. */
const FREE_CASH_FLOW_READS = ["OperatingCashFlow", "CapitalExpenditures"];

/**
 * Returns the comparisons of card 2.4 in the order of its switch, each with
 * the periods of the window of `view`. A comparison whose lines hold no value
 * in the window is left out. Every comparison but the margin sets free cash
 * flow against an amount, so both lines share one dollar axis. Against debt,
 * the quarterly view sums the free cash flow of the latest four quarters, so
 * it compares with a balance like a fiscal year does.
 */
export function fcfComparisons(
	file: CompanyFile,
	view: PeriodView,
	phone = false,
): FcfComparison[] {
	const block = file.financials[view];
	const from = windowStart(block, view, phone);
	const amount = amountFormat(file.company.currency);
	const series = new SeriesOf(block, view, from);
	const freeCashFlow = series.of(
		"freeCashFlow",
		"Free cash flow",
		block.metrics.freeCashFlow,
		FREE_CASH_FLOW_READS,
		amount,
	);
	const fourQuarters = view === "quarterly" ? latestFour(block) : null;
	const debt = debtLine(block);
	const debtInProse = debt.name.toLowerCase();
	const percent = (ratio: number) => formatInUnit(ratio, "percent");
	const comparisons: FcfComparison[] = [
		{
			key: "netIncome",
			label: "Net income",
			title: "Net Income",
			question: "Are the earnings backed by cash?",
			unit: null,
			data: series.data([
				freeCashFlow,
				series.of(
					"netIncome",
					"Net income",
					block.line("NetIncome"),
					["NetIncome"],
					amount,
				),
			]),
			ratios: series.ratios(
				block.metrics.freeCashFlow,
				block.line("NetIncome"),
			),
			formatRatio: percent,
			ratioMeaning: "of net income turned into free cash flow",
		},
		{
			key: "capex",
			label: "Capex",
			title: "Capex",
			question: "How much of the operating cash goes back into the business?",
			unit: null,
			data: series.data([
				freeCashFlow,
				series.of(
					"capitalExpenditures",
					"Capital expenditures",
					block.line("CapitalExpenditures"),
					["CapitalExpenditures"],
					amount,
				),
			]),
			ratios: series.ratios(
				block.line("CapitalExpenditures"),
				block.line("OperatingCashFlow"),
			),
			formatRatio: percent,
			ratioMeaning: "of operating cash flow spent on capital expenditures",
		},
		{
			key: "debt",
			label: "Debt",
			title: "Debt",
			question: `How many years of free cash flow repay the ${debtInProse}?`,
			unit: null,
			data: series.data([
				fourQuarters === null
					? freeCashFlow
					: series.of(
							"freeCashFlowLatestFour",
							"Free cash flow, latest four quarters",
							fourQuarters.values,
							FREE_CASH_FLOW_READS,
							amount,
							fourQuarters.derived,
						),
				series.of(
					debt.key,
					debt.name,
					block.line(debt.line),
					[debt.line],
					amount,
				),
			]),
			ratios: series.ratios(
				block.line(debt.line),
				fourQuarters?.values ?? block.metrics.freeCashFlow,
			),
			formatRatio: (ratio) => `${ratio.toFixed(1)} years`,
			ratioMeaning:
				fourQuarters === null
					? `of free cash flow repay the ${debtInProse}`
					: `of free cash flow, at the rate of the latest four quarters, repay the ${debtInProse}`,
		},
		{
			key: "margin",
			label: "Margin",
			title: "Revenue",
			question: "How much of each dollar of revenue becomes free cash?",
			unit: "percent",
			data: series.data([
				series.of(
					"freeCashFlowMargin",
					"Free cash flow margin",
					block.metrics.freeCashFlowMargin,
					[...FREE_CASH_FLOW_READS, "Revenue"],
					percent,
				),
			]),
			formatTick: formatPercentTick,
			ratios: series.window(block.metrics.freeCashFlowMargin),
			formatRatio: percent,
			ratioMeaning: "free cash flow margin",
		},
		{
			key: "sbc",
			label: "Net of SBC",
			title: "SBC",
			question: "How much of the free cash flow is staff paid in stock?",
			unit: null,
			data: series.data([
				freeCashFlow,
				series.of(
					"freeCashFlowLessSbc",
					"Free cash flow minus share-based compensation",
					difference(
						block.metrics.freeCashFlow,
						block.line("ShareBasedCompensation"),
					),
					[...FREE_CASH_FLOW_READS, "ShareBasedCompensation"],
					amount,
				),
			]),
			ratios: series.ratios(
				block.line("ShareBasedCompensation"),
				block.metrics.freeCashFlow,
			),
			formatRatio: percent,
			ratioMeaning: "of free cash flow is share-based compensation",
		},
	];
	return comparisons.filter(({ data }) =>
		data.series.every(({ points }) =>
			points.some(({ value }) => value !== null),
		),
	);
}

/** Builds the series and ratios of one window of a block. */
class SeriesOf {
	private readonly block: FinancialsBlock;
	private readonly view: PeriodView;
	private readonly from: number;

	constructor(block: FinancialsBlock, view: PeriodView, from: number) {
		this.block = block;
		this.view = view;
		this.from = from;
	}

	/** The series of `values` in the window. A quarterly value is derived where a line in `reads` is. */
	of(
		key: string,
		name: string,
		values: readonly Nullable<number>[],
		reads: readonly string[],
		format: (value: number) => string,
		derived: readonly boolean[] = this.view === "quarterly"
			? derivedQuarters(this.block, reads)
			: [],
	): ChartSeries {
		return {
			key,
			name,
			points: this.window(values).map((value, index) => ({
				value,
				derived: derived[this.from + index] === true,
			})),
			format,
		};
	}

	/** The periods of the window and `series`. */
	data(series: readonly ChartSeries[]): ChartSeriesProps {
		return {
			periods: this.block.periods.slice(this.from).map(toChartPeriod),
			series,
		};
	}

	/** `top` over `bottom` in each period of the window, or `null` where `bottom` is not above zero. */
	ratios(
		top: readonly Nullable<number>[],
		bottom: readonly Nullable<number>[],
	): Nullable<number>[] {
		const tops = this.window(top);
		return this.window(bottom).map((divisor, index) => {
			const dividend = tops[index];
			return dividend === null || divisor === null || divisor <= 0
				? null
				: dividend / divisor;
		});
	}

	/** The values of the window, with `null` for a period the list lacks. */
	window(values: readonly Nullable<number>[]): Nullable<number>[] {
		return this.block.periods
			.slice(this.from)
			.map((_, index) => values[this.from + index] ?? null);
	}
}

/**
 * Sums the free cash flow of each quarter and the three before it. The sum is
 * `null` without four quarters of values, and derived when one of them is.
 */
function latestFour(block: FinancialsBlock): {
	values: Nullable<number>[];
	derived: boolean[];
} {
	const values = block.metrics.freeCashFlow;
	const derived = derivedQuarters(block, FREE_CASH_FLOW_READS);
	const quarters = (index: number) =>
		index < 3 ? null : [index - 3, index - 2, index - 1, index];
	return {
		values: values.map((_, index) => {
			const four = quarters(index);
			if (four === null) return null;
			const parts = four.map((at) => values[at] ?? null);
			return parts.some((part) => part === null)
				? null
				: parts.reduce<number>((sum, part) => sum + (part ?? 0), 0);
		}),
		derived: values.map(
			(_, index) =>
				quarters(index)?.some((at) => derived[at] === true) ?? false,
		),
	};
}

function difference(
	values: readonly Nullable<number>[],
	less: readonly Nullable<number>[],
): Nullable<number>[] {
	return values.map((value, index) => {
		const other = less[index] ?? null;
		return value === null || other === null ? null : value - other;
	});
}
