import type {
	ChartPeriod,
	ChartSeries,
	ChartSeriesProps,
} from "../../../components/company/ChartCard";
import { formatInUnit } from "../../../components/company/format";
import { formatSignedRatio } from "../../../components/screener/format";
import type {
	CompanyFile,
	FinancialsBlock,
} from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import { amountFormat, formatPercentTick, periodSpan } from "./overviewCards";
import { shareChanges } from "./yearEndShares";

/** One chart card of Shareholder returns, ready to draw. Every card is a bar chart that takes one column of a desktop. */
export interface ShareholderReturnsCard {
	/** The number of the card, such as `4.2`. */
	readonly number: string;
	readonly title: string;
	/** Names the fiscal years and the unit, such as `FY2014 to FY2026 · USD`. */
	readonly caption: string;
	/** Names the chart for a screen reader, such as `Diluted earnings per share, FY2014 to FY2026`. */
	readonly label: string;
	/** `stacked` draws the series of a year as parts of one bar. */
	readonly layout: "grouped" | "stacked";
	/** `true` draws the latest fiscal year in `primary`. */
	readonly emphasizesLatest: boolean;
	/** Writes a value tick, such as `25%`. `undefined` leaves the chart its compact number. */
	readonly formatTick?: (value: number) => string;
	readonly data: ChartSeriesProps;
}

/**
 * Returns cards 4.1 to 4.4 of Shareholder returns (DESIGN.md §8 "Shareholder
 * Returns") over every fiscal year of the file. The tab is annual only, so no
 * value is derived. A line that the company does not report draws no series,
 * so card 4.1 of a company that pays no dividend shows repurchases alone.
 */
export function shareholderReturnsCards(
	file: CompanyFile,
): ShareholderReturnsCard[] {
	const block = file.financials.annual;
	const { currency } = file.company;
	const periods = block.periods.map(
		({ label, endsOn }): ChartPeriod => ({ label, end: endsOn }),
	);
	const span = periodSpan(block.periods);
	const card = (
		source: Omit<ShareholderReturnsCard, "caption" | "label" | "data"> & {
			readonly name: string;
			readonly unit: string;
			readonly series: readonly ChartSeries[];
		},
	): ShareholderReturnsCard => {
		const { name, unit, series, ...rest } = source;
		return {
			...rest,
			caption: [span, unit].filter((part) => part !== "").join(" · "),
			label: span === "" ? name : `${name}, ${span}`,
			data: { periods, series },
		};
	};
	const formatAmount = amountFormat(currency);
	const yearEnds = block.periods.map(({ endsOn }) => endsOn);
	return [
		card({
			number: "4.1",
			title: "Repurchases and Dividends",
			name: "Repurchases and dividends",
			unit: currency,
			layout: "stacked",
			emphasizesLatest: false,
			series: [
				reportedLine(block, "ShareRepurchases", "Share repurchases"),
				reportedLine(block, "DividendsPaid", "Dividends paid"),
			]
				.filter((line) => line !== null)
				.map((line) => series(line.key, line.name, line.values, formatAmount)),
		}),
		card({
			number: "4.2",
			title: "Shareholder Returns as a Share of Free Cash Flow",
			name: "Shareholder returns as a share of free cash flow",
			unit: "share of free cash flow",
			layout: "grouped",
			emphasizesLatest: false,
			formatTick: formatPercentTick,
			series: [
				series(
					"returnsToFreeCashFlow",
					"Share of free cash flow",
					returnsToFreeCashFlow(block),
					(value) => formatInUnit(value, "percent"),
				),
			],
		}),
		card({
			number: "4.3",
			title: "Diluted Earnings per Share",
			name: "Diluted earnings per share",
			unit: `${currency} per share · adjusted for splits`,
			layout: "grouped",
			emphasizesLatest: true,
			series: [
				series(
					"dilutedEps",
					"Diluted earnings per share",
					block.line("EarningsPerShareDiluted"),
					perShareFormat(currency),
				),
			],
		}),
		card({
			number: "4.4",
			title: "Change in Shares Outstanding",
			name: "Change in shares outstanding against the fiscal year before",
			unit: "against the fiscal year before",
			layout: "grouped",
			emphasizesLatest: false,
			formatTick: formatPercentTick,
			series: [
				series(
					"shareChange",
					"Change in shares outstanding",
					shareChanges(yearEnds, file.shares),
					formatSignedRatio,
				),
			],
		}),
	];
}

/**
 * Returns the shareholder returns of each fiscal year over its free cash
 * flow, as a fraction. A year whose free cash flow is missing or not above
 * zero, or whose shareholder returns are missing, gets `null`, which the
 * chart leaves empty and the "Data" table shows as a dimmed `—`.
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

/**
 * Returns the writer of an amount per share in `currency`, with the symbol
 * and two decimals, such as `$8.98` or `−$0.27`. The tooltip and the "Data"
 * table show it.
 */
export function perShareFormat(currency: string): (value: number) => string {
	const perShare = new Intl.NumberFormat("en-US", {
		style: "currency",
		currency,
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	});
	return (value) => perShare.format(value).replace("-", "−");
}

/** Returns the line of `concept` as a series source, or `null` when the company does not report it. */
function reportedLine(block: FinancialsBlock, concept: string, name: string) {
	return block.concepts.includes(concept)
		? { key: concept, name, values: block.line(concept) }
		: null;
}

function series(
	key: string,
	name: string,
	values: readonly Nullable<number>[],
	format: (value: number) => string,
): ChartSeries {
	return { key, name, points: values.map((value) => ({ value })), format };
}
