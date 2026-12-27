import type { FactsChoice } from "../../../components/company/ValueFactsSheet";
import type {
	FinancialsBlock,
	FiscalPeriod,
} from "../../../lib/company/companyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import { bridgeRows, cashBridge } from "./cashBridge";
import type { RestPart } from "./statementTree";
import type { FactsFigure } from "./valueFacts";

const NAMES = {
	NetIncome: "Net income",
	DepreciationAmortization: "Depreciation and amortization",
	ShareBasedCompensation: "Share-based compensation",
	OperatingCashFlow: "Operating cash flow",
	CapitalExpenditures: "Capital expenditures",
	InvestingCashFlow: "Investing cash flow",
	ShareRepurchases: "Share repurchases",
	DividendsPaid: "Dividends paid",
	FinancingCashFlow: "Financing cash flow",
	ExchangeRateEffect: "Exchange rate effect",
} as const;

type Line = keyof typeof NAMES;

/** A line without which the row has no value. */
function needed(operator: "+" | "−", concept: Line): RestPart {
	return {
		name: NAMES[concept],
		concept,
		operator,
		needed: true,
		insteadOf: [],
	};
}

/** A line that the row leaves out when it has no value. */
function optional(operator: "+" | "−", concept: Line): RestPart {
	return { ...needed(operator, concept), needed: false };
}

/** The lines behind each row of the cash bridge, by the key of the row. */
const ROW_LINES: Readonly<Record<string, readonly RestPart[]>> = {
	netIncome: [needed("+", "NetIncome")],
	depreciation: [needed("+", "DepreciationAmortization")],
	shareBasedCompensation: [needed("+", "ShareBasedCompensation")],
	workingCapital: [
		needed("+", "OperatingCashFlow"),
		needed("−", "NetIncome"),
		optional("−", "DepreciationAmortization"),
		optional("−", "ShareBasedCompensation"),
	],
	operatingCashFlow: [needed("+", "OperatingCashFlow")],
	capitalExpenditures: [needed("−", "CapitalExpenditures")],
	freeCashFlow: [
		needed("+", "OperatingCashFlow"),
		needed("−", "CapitalExpenditures"),
	],
	otherInvesting: [
		needed("+", "InvestingCashFlow"),
		optional("+", "CapitalExpenditures"),
	],
	shareRepurchases: [needed("−", "ShareRepurchases")],
	dividendsPaid: [needed("−", "DividendsPaid")],
	otherFinancing: [
		needed("+", "FinancingCashFlow"),
		optional("+", "ShareRepurchases"),
		optional("+", "DividendsPaid"),
	],
	exchangeRate: [needed("+", "ExchangeRateEffect")],
	netChange: [
		needed("+", "OperatingCashFlow"),
		needed("+", "InvestingCashFlow"),
		needed("+", "FinancingCashFlow"),
		optional("+", "ExchangeRateEffect"),
	],
};

/**
 * Returns the figure of each row that the cash bridge draws in one of `periods`,
 * in the order of the bridge, with the name of the row. The periods without a
 * bridge are left out.
 */
export function cashBridgeFigures(
	block: FinancialsBlock,
	view: PeriodView,
	periods: readonly FiscalPeriod[],
): {
	readonly figures: readonly FactsFigure[];
	readonly names: readonly FactsChoice[];
	readonly periods: readonly FactsChoice[];
} {
	const drawn = periods.flatMap((period) => {
		const bridge = cashBridge(block, view, block.periods.indexOf(period));
		return bridge === null ? [] : [{ period, rows: bridgeRows(bridge) }];
	});
	const labels = new Map(
		drawn.flatMap(({ rows }) => rows.map(({ key, label }) => [key, label])),
	);
	const shown = Object.entries(ROW_LINES).filter(([key]) => labels.has(key));
	return {
		figures: shown.map(([key, rest]) => ({
			key,
			parts: rest,
			rest,
			...(key === "netChange" && { leavesOut: true }),
		})),
		names: shown.map(([key]) => ({ key, label: labels.get(key) ?? key })),
		periods: drawn.map(({ period: { endsOn, label } }) => ({
			key: endsOn,
			label,
		})),
	};
}
