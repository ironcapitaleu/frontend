import type { ChartSeries } from "../../../components/company/ChartCard";
import type {
	FactRow,
	LeftOutRow,
	Operator,
	PartRow,
	StepRow,
	ValueFacts,
} from "../../../components/company/ValueFactsSheet";
import type {
	CompanyFile,
	FiledFact,
	FinancialMetrics,
	FinancialsBlock,
	LeftOutReason,
	ValueOrigin,
} from "../../../lib/company/companyFile";
import { formatDate } from "../../../lib/company/dates";
import { daysBetween } from "../../../lib/company/periodLabels";
import type { PeriodView } from "../../../lib/company/tabs";
import { balanceAtStart, formatPercent, overAverage } from "./chartSeries";
import { LONG_TERM_PART, TOTAL_DEBT } from "./debtLine";
import { edgarFilingIndexUrl } from "./filingsTable";

/** A figure of a chart whose values open the view of the filed facts. */
export interface FactsFigure {
	/** The key of its series in the chart. */
	readonly key: string;
	/** Such as `Free cash flow`. */
	readonly name: string;
	/** The metric that holds the value. A figure without one is its only line. */
	readonly metric?: keyof FinancialMetrics;
	/** The lines that the figure adds, subtracts, or divides by, in the order of its formula. */
	readonly parts: readonly {
		readonly name: string;
		readonly concept: string;
		readonly operator: Operator;
	}[];
	/**
	 * `growth` is the one line of the figure over the same line a year before,
	 * less 100%. `return` is its first line over the average of its second line
	 * at the start and at the end of the year.
	 */
	readonly kind?: "growth" | "return";
}

/** One line of a figure in one period of a block. */
type PlacedPart = FactsFigure["parts"][number] & { readonly index: number };

/** A figure that is one line of the company file. */
function lineFigure(key: string, name: string, concept: string): FactsFigure {
	return { key, name, parts: [{ name, concept, operator: "+" }] };
}

/** A figure that is one line over the revenue. */
function shareOfRevenue(
	metric: keyof FinancialMetrics,
	name: string,
	line: { readonly name: string; readonly concept: string },
): FactsFigure {
	return {
		key: metric,
		name,
		metric,
		parts: [
			{ ...line, operator: "+" },
			{ name: "Revenue", concept: "Revenue", operator: "÷" },
		],
	};
}

/** A figure that is the net income over the average of `balance` in a year. */
function returnOn(
	key: string,
	name: string,
	balance: { readonly name: string; readonly concept: string },
): FactsFigure {
	return {
		key,
		name,
		kind: "return",
		parts: [
			{ name: "Net income", concept: "NetIncome", operator: "+" },
			{ ...balance, operator: "÷" },
		],
	};
}

/** The figures whose filed facts a chart can open. */
const FIGURES: readonly FactsFigure[] = [
	lineFigure("revenue", "Revenue", "Revenue"),
	lineFigure("netIncome", "Net income", "NetIncome"),
	{
		key: "freeCashFlow",
		name: "Free cash flow",
		metric: "freeCashFlow",
		parts: [
			{
				name: "Operating cash flow",
				concept: "OperatingCashFlow",
				operator: "+",
			},
			{
				name: "Capital expenditures",
				concept: "CapitalExpenditures",
				operator: "−",
			},
		],
	},
	{
		key: "shareholderReturns",
		name: "Repurchases and dividends",
		metric: "shareholderReturns",
		parts: [
			{ name: "Share repurchases", concept: "ShareRepurchases", operator: "+" },
			{ name: "Dividends paid", concept: "DividendsPaid", operator: "+" },
		],
	},
	{
		key: "cashAndInvestments",
		name: "Cash and investments",
		metric: "cashAndInvestments",
		parts: [
			{
				name: "Cash and cash equivalents",
				concept: "CashAndEquivalents",
				operator: "+",
			},
			{
				name: "Short-term investments",
				concept: "ShortTermInvestments",
				operator: "+",
			},
		],
	},
	shareOfRevenue("grossMargin", "Gross margin", {
		name: "Gross profit",
		concept: "GrossProfit",
	}),
	shareOfRevenue("operatingMargin", "Operating margin", {
		name: "Operating income",
		concept: "OperatingIncome",
	}),
	shareOfRevenue("pretaxMargin", "Pretax margin", {
		name: "Pretax income",
		concept: "PretaxIncome",
	}),
	shareOfRevenue("netMargin", "Net margin", {
		name: "Net income",
		concept: "NetIncome",
	}),
	shareOfRevenue("researchDevelopmentShare", "R&D share of revenue", {
		name: "Research and development",
		concept: "ResearchDevelopment",
	}),
	{
		key: "revenueGrowth",
		name: "Revenue growth",
		metric: "revenueGrowth",
		parts: [{ name: "Revenue", concept: "Revenue", operator: "+" }],
		kind: "growth",
	},
	returnOn("returnOnEquity", "Return on equity", {
		name: "Equity",
		concept: "Equity",
	}),
	returnOn("returnOnAssets", "Return on assets", {
		name: "Assets",
		concept: "Assets",
	}),
	...[LONG_TERM_PART, TOTAL_DEBT].map(({ key, name, line }) =>
		lineFigure(key, name, line),
	),
];

/** Returns the figures of `series`, in its order, without a series that has none. */
export function factsFigures(
	series: readonly Pick<ChartSeries, "key">[],
): readonly FactsFigure[] {
	return series.flatMap(({ key }) =>
		FIGURES.filter((figure) => figure.key === key),
	);
}

const LEFT_OUT_TEXT: Readonly<Record<LeftOutReason, string>> = {
	zero: "Its amount is zero.",
	part_of_counted_fact: "A fact that counts already holds this amount.",
	not_capital_expenditure:
		"It pays for intangible or crypto assets, not for property or equipment.",
	part_of_operating_cash_flow:
		"It covers only a part of the operating cash flow.",
	covers_other_flows: "It also covers investing and financing cash flows.",
	other_element_counts: "The line takes its amount from another element.",
};

/** The text for a reason that the app does not know. */
const UNKNOWN_REASON = "The page does not know the reason.";

/** A fact with the sign that it has in a calculation. */
interface SignedFact {
	readonly fact: FiledFact;
	readonly sign: 1 | -1;
}

/**
 * Returns the filed facts and the calculation behind the value of `figure` in
 * the period of `view` that ends on `endsOn`, or `null` when the figure has no
 * value there. A line without a value is left out. A sum counts it as zero. A
 * growth without a period a year before names the gap. A line without an entry
 * in `known`, the origins of the company, has the origin `null`.
 */
export function valueFacts(
	file: CompanyFile,
	known: readonly ValueOrigin[],
	view: PeriodView,
	figure: FactsFigure,
	endsOn: string,
): ValueFacts | null {
	const block = file.financials[view];
	const index = block.periods.findIndex((period) => period.endsOn === endsOn);
	const value = figureValue(block, figure, index);
	if (value === null) return null;
	const amount = exactAmount(file.company.currency);
	const origins: ValueOrigin[] = [];
	const placed = placedParts(block, figure, index);
	const parts = placed.flatMap(
		({ name, concept, operator, index }): PartRow[] => {
			const partValue = block.line(concept)[index] ?? null;
			if (partValue === null) return [];
			const origin = known.find(
				(entry) =>
					entry.concept === concept &&
					entry.view === view &&
					entry.endsOn === block.periods[index].endsOn,
			);
			if (origin !== undefined) origins.push(origin);
			return [
				{
					name,
					operator,
					value: amount(partValue),
					origin:
						origin === undefined
							? null
							: {
									rules: origin.rules.map(({ formula, reason }) => ({
										formula: formula.replaceAll(" - ", " − "),
										reason,
									})),
									steps: steps(origin, amount),
									leftOut: leftOutRows(origin, amount),
								},
				},
			];
		},
	);
	const hasDivisor = placed.some(({ operator }) => operator === "÷");
	return {
		value:
			figure.kind === "growth" || hasDivisor
				? formatPercent(value)
				: amount(value),
		facts: factRows(file, origins, amount),
		parts,
		...(figure.kind === "return" && {
			average: averageRow(block, figure.parts[1], index, amount),
		}),
		...(figure.kind === "growth" &&
			(hasDivisor
				? { less: { name: "The year before", value: formatPercent(1) } }
				: { gap: "Our data has no value for the year before." })),
	};
}

/** Returns the value of `figure` in the period at `index`, as its chart draws it. */
function figureValue(
	block: FinancialsBlock,
	{ kind, metric, parts }: FactsFigure,
	index: number,
): number | null {
	const first = block.line(parts[0].concept)[index] ?? null;
	if (kind === "return") {
		const balance = block.line(parts[1].concept);
		const start = balanceAtStart(block.periods, balance, index);
		return overAverage(first, start, balance[index] ?? null);
	}
	return metric === undefined ? first : (block.metrics[metric][index] ?? null);
}

/** Writes the average of a balance over the year at `index`, with its formula. */
function averageRow(
	block: FinancialsBlock,
	{ name, concept }: FactsFigure["parts"][number],
	index: number,
	amount: (value: number) => string,
): NonNullable<ValueFacts["average"]> {
	const balance = block.line(concept);
	const [start, end] = [balance[index - 1] ?? 0, balance[index] ?? 0];
	return {
		name: `Average ${name.toLowerCase()}, (${amount(start)} + ${amount(end)}) ÷ 2`,
		value: amount((start + end) / 2),
	};
}

/**
 * Returns the lines of `figure` with their periods in `block`. A growth reads
 * its line at `index` and a year before, and names both periods. A return reads
 * its balance at the end of the year and of the year before.
 */
function placedParts(
	block: FinancialsBlock,
	{ parts, kind }: FactsFigure,
	index: number,
): PlacedPart[] {
	if (kind === undefined) return parts.map((part) => ({ ...part, index }));
	const [first, part = first] = parts;
	const at = (place: number, operator: Operator): PlacedPart => ({
		...part,
		name: `${part.name}, ${block.periods[place].label}`,
		operator,
		index: place,
	});
	if (kind === "return") {
		return [{ ...first, index }, at(index, "÷"), at(index - 1, "÷")];
	}
	const before = growthBaseIndex(block, part.concept, index);
	return [at(index, "+"), ...(before === null ? [] : [at(before, "÷")])];
}

/**
 * Returns the index of the period that the revenue growth of gold compares with
 * the one at `index`: a period with a value of the line that ends 355 to 375
 * days earlier, the nearest to 365 days first, then the later one. Returns
 * `null` without such a period.
 */
function growthBaseIndex(
	block: FinancialsBlock,
	concept: string,
	index: number,
): number | null {
	const { endsOn } = block.periods[index];
	const values = block.line(concept);
	const found = block.periods
		.map((period, place) => ({
			place,
			days: daysBetween(period.endsOn, endsOn),
		}))
		.filter(
			({ place, days }) => days >= 355 && days <= 375 && values[place] !== null,
		)
		.sort(
			(first, second) =>
				Math.abs(first.days - 365) - Math.abs(second.days - 365) ||
				first.days - second.days,
		);
	return found[0]?.place ?? null;
}

/**
 * Splits the calculation of a line into one step for each period, the latest
 * first. A derived quarter has one step for each period that it adds or
 * subtracts, such as the full year and the first nine months. A step whose
 * facts are all subtracted carries the minus itself, and so does a later step
 * that subtracts a fact and adds another.
 */
function steps(
	{ add, subtract }: ValueOrigin,
	amount: (value: number) => string,
): StepRow[] {
	const signed: SignedFact[] = [
		...add.map((fact) => ({ fact, sign: 1 as const })),
		...subtract.map((fact) => ({ fact, sign: -1 as const })),
	];
	const periods = [...new Set(signed.map(({ fact }) => periodText(fact)))]
		.map((period) => signed.filter(({ fact }) => periodText(fact) === period))
		.sort(([{ fact: first }], [{ fact: second }]) =>
			second.endsOn.localeCompare(first.endsOn),
		);
	return periods.map((facts, step) => {
		const subtracted = facts.filter(({ sign }) => sign === -1).length;
		const isMinus = subtracted === facts.length || (step > 0 && subtracted > 0);
		const direction = isMinus ? -1 : 1;
		const sum = facts.reduce(
			(total, { fact, sign }) => total + sign * fact.value,
			0,
		);
		return {
			period: periodText(facts[0].fact),
			operator: isMinus ? "−" : "+",
			// `0 +` turns a negative zero into zero, so it reads without a minus.
			value: amount(0 + direction * sum),
			facts: facts.map(({ fact, sign }) => ({
				name: elementWords(fact.element),
				operator: sign * direction === 1 ? "+" : "−",
				value: amount(fact.value),
			})),
		};
	});
}

function leftOutRows(
	{ leftOut }: ValueOrigin,
	amount: (value: number) => string,
): LeftOutRow[] {
	return [...leftOut]
		.sort((first, second) =>
			second.fact.endsOn.localeCompare(first.fact.endsOn),
		)
		.map(({ fact, reason }) => ({
			name: elementWords(fact.element),
			period: periodText(fact),
			value: amount(fact.value),
			reason: reason === null ? UNKNOWN_REASON : LEFT_OUT_TEXT[reason],
		}));
}

/** Lists every fact of `origins` once, the facts that count first in each origin. */
function factRows(
	file: CompanyFile,
	origins: readonly ValueOrigin[],
	amount: (value: number) => string,
): FactRow[] {
	const facts = new Set(
		origins.flatMap(({ add, subtract, leftOut }) => [
			...add,
			...subtract,
			...leftOut.map(({ fact }) => fact),
		]),
	);
	return [...facts].map((fact) => {
		const filing = file.filings.find(
			({ accessionNumber }) => accessionNumber === fact.accessionNumber,
		);
		return {
			name: elementWords(fact.element),
			element: fact.element,
			period: periodText(fact),
			value: amount(fact.value),
			filing:
				filing === undefined
					? `Filing ${fact.accessionNumber}`
					: `${filing.form}, filed ${formatDate(filing.filedOn)}`,
			url: edgarFilingIndexUrl(file.company.cik, fact.accessionNumber),
		};
	});
}

/**
 * Writes the name of an element as words, such as `Payments to develop
 * software` for `PaymentsToDevelopSoftware`.
 */
export function elementWords(element: string): string {
	const words = element
		.replace(/([a-z0-9])(?=[A-Z])/g, "$1 ")
		.toLowerCase()
		.replace("provided by used in", "provided by (used in)");
	return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Writes the period of a fact, or the date of a balance, which has no first day. */
function periodText({ startsOn, endsOn }: FiledFact): string {
	return startsOn === null
		? `At ${formatDate(endsOn)}`
		: `${formatDate(startsOn)} to ${formatDate(endsOn)}`;
}

/** Writes an amount in full, such as `$1,120,314,000`, so that it matches the filing. */
function exactAmount(currency: string): (value: number) => string {
	const format = new Intl.NumberFormat("en-US", {
		style: "currency",
		currency,
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	});
	return (value) => format.format(value).replace("-", "−");
}
