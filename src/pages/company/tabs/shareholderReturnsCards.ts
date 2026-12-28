import type {
	ChartSeries,
	ChartSeriesProps,
} from "../../../components/company/ChartCard";
import { formatInUnit } from "../../../components/company/format";
import { formatSignedRatio } from "../../../components/screener/format";
import type {
	CompanyFile,
	FinancialsBlock,
	ShareCount,
} from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import {
	amountFormat,
	cardText,
	FULL_COUNT,
	periodSpan,
	toChartPeriod,
} from "./chartSeries";
import { type ShareChoice, TOTAL_KEY } from "./shareChoices";
import { type CountSpacing, countChanges, countSpacing } from "./shareCounts";

/** The texts that every card of Shareholder returns carries. */
interface CardHead {
	/** The number of the card, such as `4.2`. */
	readonly number: string;
	readonly title: string;
	/** Names the periods and the unit, such as `FY2014 to FY2026 · USD`. */
	readonly caption: string;
	/** Names the chart for a screen reader, such as `Common shares outstanding, Q3 FY2014 to Q4 FY2026`. */
	readonly label: string;
}

/**
 * Card 4.1: the common shares outstanding at each quarter end, and below them
 * the change against the quarter before. A company without quarters has a count
 * per year end, and changes against the year before.
 */
export interface ShareCountCard extends CardHead {
	readonly levels: ChartSeriesProps;
	readonly changes: ChartSeriesProps;
	/** Names what the changes compare with, such as `Change against the quarter before`. */
	readonly changeTitle: string;
	/** Names the chart of the changes for a screen reader. */
	readonly changeLabel: string;
}

/** Card 4.2: the change in shares over a range of periods that the reader picks on card 4.1. */
export interface ShareBridgeCard {
	readonly number: string;
	readonly title: string;
	/** What the bridge counts, such as `shares` or `shares of Class A`. */
	readonly unit: string;
	/** The share counts to bridge, oldest first. */
	readonly counts: readonly ShareCount[];
	readonly spacing: CountSpacing;
}

/** Card 4.3 or 4.4: two lines on one currency axis. */
export interface LinesCard extends CardHead {
	readonly data: ChartSeriesProps;
}

/** Card 4.4 adds the share of free cash flow returned in its latest year. */
export interface CashReturnedCard extends LinesCard {
	/** The share of free cash flow returned, or `null` when no year has one. */
	readonly ratio: number | null;
	/** The label of the year of `ratio`, such as `FY2026`, or `""`. */
	readonly ratioPeriod: string;
}

/** The cards of Shareholder returns, ready to draw. */
export interface ShareholderReturnsCards {
	readonly shareCount: ShareCountCard;
	readonly shareBridge: ShareBridgeCard;
	readonly repurchasesVsCompensation: LinesCard;
	readonly cashReturned: CashReturnedCard;
}

/**
 * Returns cards 4.1 to 4.4 of Shareholder returns (DESIGN.md §8 "Shareholder
 * Returns"). Cards 4.1 and 4.2 read the shares of the file. Cards
 * 4.3 and 4.4 read every fiscal year of the annual block. With a `choice`,
 * cards 4.1 and 4.2 count that class in place of all common shares.
 */
export function shareholderReturnsCards(
	file: CompanyFile,
	choice?: ShareChoice,
): ShareholderReturnsCards {
	const block = file.financials.annual;
	const amount = amountFormat(file.company.currency);
	const spacing = countSpacing(file);
	const className =
		choice === undefined || choice.key === TOTAL_KEY ? null : choice.name;
	return {
		shareCount: shareCountCard(
			choice?.counts ?? file.shares,
			className === null
				? "Common shares outstanding"
				: `Shares outstanding of ${className}`,
			spacing,
		),
		shareBridge: {
			number: "4.2",
			title: "Share Count Bridge",
			unit: className === null ? "shares" : `shares of ${className}`,
			counts: choice?.counts ?? file.shares,
			spacing,
		},
		repurchasesVsCompensation: {
			number: "4.3",
			title: "Repurchases vs Stock-Based Compensation",
			...annualText(block, "Repurchases and stock-based compensation", file),
			data: annualData(block, [
				series(
					"repurchases",
					"Repurchases",
					block.line("ShareRepurchases"),
					amount,
				),
				series(
					"stockBasedCompensation",
					"Stock-based compensation",
					block.line("ShareBasedCompensation"),
					amount,
				),
			]),
		},
		cashReturned: cashReturnedCard(file, amount),
	};
}

function shareCountCard(
	shares: readonly ShareCount[],
	name: string,
	spacing: CountSpacing,
): ShareCountCard {
	const periods = shares.map(({ period }) => toChartPeriod(period));
	const changes = countChanges(shares, spacing);
	const levels: ChartSeries = {
		key: "sharesOutstanding",
		name,
		points: shares.map(({ sharesOutstanding }) => ({
			value: sharesOutstanding,
		})),
		format: (value) => FULL_COUNT.format(value),
	};
	const change: ChartSeries = {
		key: "shareChange",
		name: "Change",
		points: changes.map((one) =>
			one === null
				? { value: null }
				: {
						value: one.ratio,
						detail: `${signed(formatInUnit(one.shares, "shares"))} shares`,
					},
		),
		format: formatSignedRatio,
	};
	const text = cardText(
		periodSpan(shares.map(({ period }) => period)),
		name,
		`${spacing.period} ends · adjusted for splits`,
	);
	const changeTitle = `Change against the ${spacing.period} before`;
	return {
		number: "4.1",
		title: "Common Shares Outstanding",
		...text,
		levels: { periods, series: [levels] },
		changes: { periods, series: [change] },
		changeTitle,
		changeLabel: `${changeTitle}. ${text.label}`,
	};
}

function cashReturnedCard(
	file: CompanyFile,
	amount: (value: number) => string,
): CashReturnedCard {
	const block = file.financials.annual;
	const ratios = returnsToFreeCashFlow(block);
	const latest = ratios.reduce<number>(
		(found, ratio, index) => (ratio === null ? found : index),
		-1,
	);
	return {
		number: "4.4",
		title: "Free Cash Flow vs Cash Returned",
		...annualText(block, "Free cash flow and cash returned", file),
		data: annualData(block, [
			series(
				"freeCashFlow",
				"Free cash flow",
				block.metrics.freeCashFlow,
				amount,
			),
			{
				...series(
					"shareholderReturns",
					"Cash returned",
					block.metrics.shareholderReturns,
					amount,
				),
				points: block.metrics.shareholderReturns.map((value, index) => {
					const ratio = ratios[index] ?? null;
					return ratio === null
						? { value }
						: {
								value,
								detail: `${formatInUnit(ratio, "percent")} of free cash flow`,
							};
				}),
			},
		]),
		ratio: ratios[latest] ?? null,
		ratioPeriod: block.periods[latest]?.label ?? "",
	};
}

/**
 * Returns the shareholder returns of each fiscal year over its free cash
 * flow, as a fraction. A year whose free cash flow is missing or not above
 * zero, or whose shareholder returns are missing, gets `null`.
 */
export function returnsToFreeCashFlow(
	block: FinancialsBlock,
): Nullable<number>[] {
	const { shareholderReturns, freeCashFlow } = block.metrics;
	return shareholderReturns.map((returns, index) => {
		const cash = freeCashFlow[index];
		return returns === null || cash === null || cash <= 0
			? null
			: returns / cash;
	});
}

/** Adds a `+` before a figure that has no minus, such as `+120M`. */
export function signed(text: string): string {
	return text.startsWith("−") ? text : `+${text}`;
}

function annualText(block: FinancialsBlock, name: string, file: CompanyFile) {
	return cardText(periodSpan(block.periods), name, file.company.currency);
}

function annualData(
	block: FinancialsBlock,
	lines: readonly ChartSeries[],
): ChartSeriesProps {
	return { periods: block.periods.map(toChartPeriod), series: lines };
}

function series(
	key: string,
	name: string,
	values: readonly Nullable<number>[],
	format: (value: number) => string,
): ChartSeries {
	return { key, name, points: values.map((value) => ({ value })), format };
}
