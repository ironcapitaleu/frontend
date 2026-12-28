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
	DimensionalFact,
	FiledFact,
	FinancialMetrics,
	FinancialsBlock,
	LeftOutReason,
	ValueOrigin,
} from "../../../lib/company/companyFile";
import { formatDate } from "../../../lib/company/dates";
import { derivedQuarters } from "../../../lib/company/derivedQuarters";
import { daysBetween } from "../../../lib/company/periodLabels";
import type { PeriodView } from "../../../lib/company/tabs";
import { coverage, formatMultiple, rateOnDebt } from "./capitalStructureCards";
import {
	balanceAtStart,
	formatPercent,
	lessLines,
	overAverage,
} from "./chartSeries";
import { LONG_TERM_PART, TOTAL_DEBT } from "./debtLine";
import { elementWords } from "./elementWords";
import { edgarFilingIndexUrl } from "./filingsTable";
import type { StatementKey } from "./statementTable";
import {
	allNodes,
	countedParts,
	type LineReader,
	missingParts,
	type RestPart,
	restOf,
	type StatementColumn,
	type TreeNode,
	trailingQuarters,
	trailingReader,
} from "./statementTree";

/** A figure whose values open the view of the filed facts. */
export interface FactsFigure {
	/** The key of its series in the chart, or of its row in the statement table or a bridge. */
	readonly key: string;
	/** The metric that holds the value. A figure without one is its only line. */
	readonly metric?: keyof FinancialMetrics;
	/** The lines that the figure adds, subtracts, or divides by, in the order of its formula. */
	readonly parts: readonly {
		readonly name: string;
		readonly concept: string;
		readonly operator: Operator;
	}[];
	/**
	 * The lines of an "Other …" row, or of a row of a bridge. `parts` holds
	 * the same lines. A line counts only in some periods.
	 */
	readonly rest?: readonly RestPart[];
	/**
	 * `true` when the value leaves out a line of `rest` that has no value, as a sum
	 * does. Without it, the value can still hold the amount of the line.
	 */
	readonly leavesOut?: boolean;
	/**
	 * `growth` is the one line of the figure over the same line a year before,
	 * less 100%. `return` is its first line over the average of its balance at
	 * the start and at the end of the year. `latestFour` is the sum of its lines in
	 * a quarter and the three before it. `margin` is the free cash flow over its last
	 * line, and the calculation writes the free cash flow as one amount. A margin
	 * of one line needs no kind.
	 */
	readonly kind?: "growth" | "return" | "latestFour" | "margin";
	/**
	 * The name of the balance of a return, such as `equity`. The balance is the
	 * second line of the figure, less each later line.
	 */
	readonly balance?: string;
	/**
	 * `multiple` divides by the last line, which must be above zero, and the value
	 * reads as a multiple, such as `12.3×`. Without it, a ratio reads in percent.
	 */
	readonly unit?: "multiple";
}

/** One line of a figure in one period of a block. */
type PlacedPart = FactsFigure["parts"][number] & { readonly index: number };

/** A figure that is one line of the company file. */
function lineFigure(key: string, name: string, concept: string): FactsFigure {
	return { key, parts: [{ name, concept, operator: "+" }] };
}

/** A figure that is one line over the revenue. */
function shareOfRevenue(
	metric: keyof FinancialMetrics,
	line: { readonly name: string; readonly concept: string },
): FactsFigure {
	return {
		key: metric,
		metric,
		parts: [
			{ ...line, operator: "+" },
			{ name: "Revenue", concept: "Revenue", operator: "÷" },
		],
	};
}

/** A line of the statements, with the name that the calculation gives it. */
type NamedLine = Pick<FactsFigure["parts"][number], "name" | "concept">;

/** A figure that is `gain`, the net income by default, over the average of `balance` in a year. */
function returnOn(
	key: string,
	balance: string,
	[line, ...others]: readonly NamedLine[],
	gain: NamedLine = { name: "Net income", concept: "NetIncome" },
): FactsFigure {
	return {
		key,
		kind: "return",
		balance,
		parts: [
			{ ...gain, operator: "+" },
			{ ...line, operator: "÷" },
			...others.map((other) => ({ ...other, operator: "−" as const })),
		],
	};
}

/** The interest expense. Card 5.5 divides by it, and card 5.4 divides it by the average debt. */
const INTEREST = { name: "Interest expense", concept: "InterestExpense" };

/** The lines of the free cash flow. */
const FREE_CASH_FLOW = [
	{ name: "Operating cash flow", concept: "OperatingCashFlow", operator: "+" },
	{
		name: "Capital expenditures",
		concept: "CapitalExpenditures",
		operator: "−",
	},
] as const;

/** The lines of the free cash flow minus share-based compensation. It has no value without each of them. */
const FREE_CASH_FLOW_LESS_SBC: readonly RestPart[] = [
	...FREE_CASH_FLOW,
	{
		name: "Share-based compensation",
		concept: "ShareBasedCompensation",
		operator: "−" as const,
	},
].map((part) => ({ ...part, needed: true, insteadOf: [] }));

/** The figures of the charts. Four margins and the free cash flow are rows of the statement table too. */
const FIGURES: readonly FactsFigure[] = [
	lineFigure("revenue", "Revenue", "Revenue"),
	lineFigure("netIncome", "Net income", "NetIncome"),
	{
		key: "freeCashFlow",
		metric: "freeCashFlow",
		parts: FREE_CASH_FLOW,
	},
	{
		key: "freeCashFlowLatestFour",
		kind: "latestFour",
		parts: FREE_CASH_FLOW,
	},
	{
		key: "freeCashFlowMargin",
		metric: "freeCashFlowMargin",
		kind: "margin",
		parts: [
			...FREE_CASH_FLOW,
			{ name: "Revenue", concept: "Revenue", operator: "÷" },
		],
	},
	{
		key: "freeCashFlowLessSbc",
		parts: FREE_CASH_FLOW_LESS_SBC,
		rest: FREE_CASH_FLOW_LESS_SBC,
	},
	lineFigure(
		"capitalExpenditures",
		"Capital expenditures",
		"CapitalExpenditures",
	),
	{
		key: "shareholderReturns",
		metric: "shareholderReturns",
		parts: [
			{ name: "Share repurchases", concept: "ShareRepurchases", operator: "+" },
			{ name: "Dividends paid", concept: "DividendsPaid", operator: "+" },
		],
	},
	{
		key: "cashAndInvestments",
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
	shareOfRevenue("grossMargin", {
		name: "Gross profit",
		concept: "GrossProfit",
	}),
	shareOfRevenue("operatingMargin", {
		name: "Operating income",
		concept: "OperatingIncome",
	}),
	shareOfRevenue("pretaxMargin", {
		name: "Pretax income",
		concept: "PretaxIncome",
	}),
	shareOfRevenue("netMargin", {
		name: "Net income",
		concept: "NetIncome",
	}),
	shareOfRevenue("researchDevelopmentShare", {
		name: "Research and development",
		concept: "ResearchDevelopment",
	}),
	{
		key: "revenueGrowth",
		metric: "revenueGrowth",
		parts: [{ name: "Revenue", concept: "Revenue", operator: "+" }],
		kind: "growth",
	},
	returnOn("returnOnEquity", "equity", [{ name: "Equity", concept: "Equity" }]),
	returnOn("returnOnAssets", "assets", [{ name: "Assets", concept: "Assets" }]),
	returnOn("returnOnTangibleEquity", "tangible equity", [
		{ name: "Equity", concept: "Equity" },
		{ name: "Goodwill", concept: "Goodwill" },
		{ name: "Intangible assets", concept: "IntangibleAssets" },
	]),
	...[LONG_TERM_PART, TOTAL_DEBT].map(({ key, name, line }) =>
		lineFigure(key, name, line),
	),
	lineFigure("repurchases", "Repurchases", "ShareRepurchases"),
	lineFigure(
		"stockBasedCompensation",
		"Stock-based compensation",
		"ShareBasedCompensation",
	),
	returnOn(
		"costOfDebt",
		"long-term debt",
		[{ name: TOTAL_DEBT.name, concept: TOTAL_DEBT.line }],
		INTEREST,
	),
	{
		key: "operatingCoverage",
		unit: "multiple",
		parts: [
			{ name: "Operating income", concept: "OperatingIncome", operator: "+" },
			{ ...INTEREST, operator: "÷" },
		],
	},
	{
		key: "cashCoverage",
		unit: "multiple",
		kind: "margin",
		parts: [...FREE_CASH_FLOW, { ...INTEREST, operator: "÷" }],
	},
];

/** Returns the figures of `series`, in its order, without a series that has none. */
export function factsFigures(
	series: readonly Pick<ChartSeries, "key">[],
): readonly FactsFigure[] {
	return series.flatMap(({ key }) =>
		FIGURES.filter((figure) => figure.key === key),
	);
}

/**
 * Returns the figure of a row of the statement table. The lines behind an
 * "Other …" row differ from one period to the next.
 */
export function rowFigure({
	key,
	label,
	rest,
}: Pick<TreeNode, "key" | "label" | "rest">): FactsFigure {
	if (rest !== undefined) return { key, parts: rest, rest };
	const [figure = lineFigure(key, label, key)] = factsFigures([{ key }]);
	return figure;
}

/**
 * Returns the figures of the rows of `nodes`, with the name of each row, and the
 * periods of `columns` in which a row has a value. `newest` is the first row with
 * a value in the newest period, or in TTM when the table has that column.
 */
export function statementFigures(
	nodes: readonly TreeNode[],
	columns: readonly StatementColumn[],
) {
	const rows = allNodes(nodes);
	const values = columns.flatMap(({ key: end, label, read }) => {
		const first = rows.find((node) => node.value(read) !== null);
		return first === undefined ? [] : [{ key: first.key, end, label }];
	});
	return {
		figures: rows.map(rowFigure),
		names: rows.map(({ key, label }) => ({ key, label })),
		periods: values.map(({ end, label }) => ({ key: end, label })),
		newest: values.at(0),
	};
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

/** A filed fact of the whole company, which has no axis and no member. */
interface CompanyFact extends FiledFact {
	readonly dimensions?: never;
}

/** The rules and the filed facts that give one amount. */
export interface Calculation {
	readonly rules: ValueOrigin["rules"];
	/** Facts of the whole company, or the one fact of a part of the company. */
	readonly add: readonly CompanyFact[] | readonly [DimensionalFact];
	readonly subtract: ValueOrigin["subtract"];
	readonly leftOut: ValueOrigin["leftOut"];
}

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
 * in `known`, the origins of the company, has the origin `null`. A figure of the
 * kind `latestFour` needs the view `quarterly`.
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
	if (figure.kind === "latestFour") {
		return trailingFacts(file, known, "cashFlow", figure, index);
	}
	const value = figureValue(block, figure, index);
	if (value === null) return null;
	const amount = exactAmount(file.company.currency);
	const read = lineReader(block, index);
	const placed = placedParts(block, figure, index);
	const hasDivisor = placed.some(({ operator }) => operator === "÷");
	const ratio = figure.unit === "multiple" ? formatMultiple : formatPercent;
	return {
		value:
			figure.kind === "growth" || hasDivisor ? ratio(value) : amount(value),
		...partRows(file, known, view, placed, amount),
		...(figure.kind === "return" && averageRows(block, figure, index, amount)),
		...(figure.kind === "margin" && marginRows(placed, read, amount)),
		...(figure.kind === "growth" &&
			(hasDivisor
				? { less: { name: "The year before", value: formatPercent(1) } }
				: {
						lacksAmount: true,
						notes: ["Our data has no value for the year before."],
					})),
		...restNotes(figure, read),
	};
}

/**
 * Returns `true` when the value of `figure` in the period of `view` at `index`
 * rests on a derived quarter. Of the lines of `rest`, it reads only the ones
 * that count in the period.
 */
export function restsOnDerivedQuarter(
	block: FinancialsBlock,
	view: PeriodView,
	{ parts, rest }: FactsFigure,
	index: number,
): boolean {
	if (view !== "quarterly") return false;
	const counted = rest ? countedParts(rest, lineReader(block, index)) : parts;
	const concepts = counted.map(({ concept }) => concept);
	return derivedQuarters(block, concepts)[index] === true;
}

/**
 * Writes the free cash flow with its formula, and the line that divides it, so
 * the line does not seem to divide the capital expenditures alone. The caller
 * makes sure that each line has a value.
 */
function marginRows(
	placed: readonly PlacedPart[],
	read: LineReader,
	amount: (value: number) => string,
): Pick<ValueFacts, "lines"> {
	const [cash, spent, divisor] = placed.map(
		({ concept }) => read(concept) ?? 0,
	);
	return {
		lines: [
			{
				name: `Free cash flow, ${amount(cash)} − ${termText(amount(spent), 1)}`,
				operator: "+",
				value: amount(cash - spent),
			},
			{ name: placed[2].name, operator: "÷", value: amount(divisor) },
		],
	};
}

/** Writes a later term of a sum. An amount below zero stands in parentheses, so two signs never meet. */
function termText(amount: string, index: number): string {
	return index > 0 && amount.startsWith("−") ? `(${amount})` : amount;
}

/** Returns the reader of the period at `index` of `block`. */
function lineReader(block: FinancialsBlock, index: number): LineReader {
	return (line) => block.line(line)[index] ?? null;
}

/**
 * Names the lines without a value. An "Other …" row can still hold their amounts,
 * or a part of them. A sum leaves them out.
 */
function restNotes(
	{ rest = [], leavesOut = false }: FactsFigure,
	read: LineReader,
): Pick<ValueFacts, "notes"> {
	const missing = missingParts(rest, read);
	const effect = leavesOut
		? "so the result leaves them out"
		: "so the result can still hold them or a part of them";
	return missing.length === 0
		? {}
		: {
				notes: [
					`Our data lacks a value for these lines, ${effect}: ${missing.map((name) => `"${name}"`).join(", ")}.`,
				],
			};
}

/**
 * Returns the filed facts and the calculation behind the value of `figure` in
 * the TTM column of `statement`, or `null` when the figure has no value there.
 * With `last`, the value is the one of the four quarters up to that index.
 * Each line adds its latest four quarters. A line that states a moment takes the
 * latest quarter alone. A margin divides the sum of its line by the sum of the
 * revenue. An "Other …" row leaves out a line that lacks one of its quarters.
 */
export function trailingFacts(
	file: CompanyFile,
	known: readonly ValueOrigin[],
	statement: StatementKey,
	figure: FactsFigure,
	last: number = file.financials.quarterly.periods.length - 1,
): ValueFacts | null {
	const block = file.financials.quarterly;
	const amount = exactAmount(file.company.currency);
	const { rest, parts } = figure;
	const read = trailingReader(block, statement, last);
	if (rest !== undefined && restOf(rest, read) === null) return null;
	const counted = rest === undefined ? parts : countedParts(rest, read);
	const sums = counted.map((part) => {
		const places = trailingQuarters(statement, part.concept, last);
		const values = places.flatMap(
			(index) => block.line(part.concept)[index] ?? [],
		);
		return { part, places, values };
	});
	if (sums.some(({ places, values }) => values.length < places.length)) {
		return null;
	}
	const lines = sums.map(({ part: { name, operator }, values }) => ({
		name:
			values.length === 1
				? name
				: `${name}, ${values.map(amount).map(termText).join(" + ")}`,
		operator,
		sum: values.reduce((total, value) => total + value, 0),
	}));
	const divisor = lines.find(({ operator }) => operator === "÷")?.sum;
	if (divisor !== undefined && divisor <= 0) return null;
	const total = lines
		.filter(({ operator }) => operator !== "÷")
		.reduce(
			(result, { operator, sum }) =>
				operator === "−" ? result - sum : result + sum,
			0,
		);
	const placed = sums.flatMap(({ part, places }) =>
		places.map((index) => ({
			...part,
			name: `${part.name}, ${block.periods[index].label}`,
			index,
		})),
	);
	return {
		value:
			divisor === undefined ? amount(total) : formatPercent(total / divisor),
		...partRows(file, known, "quarterly", placed, amount),
		...((divisor !== undefined || rest !== undefined) && {
			lines: lines.map(({ sum, ...line }) => ({ ...line, value: amount(sum) })),
		}),
		...restNotes(figure, read),
	};
}

/**
 * Writes each line of `placed` with its origin, and lists the filed facts of all
 * lines. A line without a value is left out.
 */
function partRows(
	file: CompanyFile,
	known: readonly ValueOrigin[],
	view: PeriodView,
	placed: readonly PlacedPart[],
	amount: (value: number) => string,
): Pick<ValueFacts, "facts" | "parts"> {
	const block = file.financials[view];
	const origins: ValueOrigin[] = [];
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
					origin: origin === undefined ? null : originRows(origin, amount),
				},
			];
		},
	);
	return { facts: factRows(file, origins, amount), parts };
}

/** Writes the rules, the steps, and the facts that do not count of one line. */
export function originRows(
	calculation: Calculation,
	amount: (value: number) => string,
): NonNullable<PartRow["origin"]> {
	return {
		rules: calculation.rules.map(({ formula, reason }) => ({
			formula: formula.replaceAll(" - ", " − "),
			reason,
		})),
		steps: steps(calculation, amount),
		leftOut: leftOutRows(calculation, amount),
	};
}

/** Returns the value of `figure` in the period at `index`, as its card shows it. A sum of four quarters is in {@link trailingFacts}. */
function figureValue(
	block: FinancialsBlock,
	figure: FactsFigure,
	index: number,
): number | null {
	const { kind, metric, parts, rest, unit } = figure;
	if (rest !== undefined) return restOf(rest, lineReader(block, index));
	const first = block.line(parts[0].concept)[index] ?? null;
	if (kind === "return") {
		const balance = balanceOf(block, figure);
		const start = balanceAtStart(block.periods, balance, index);
		const end = balance[index] ?? null;
		return parts[0].concept === INTEREST.concept
			? rateOnDebt(first, start, end)
			: overAverage(first, start, end);
	}
	if (unit === "multiple") {
		const { freeCashFlow } = block.metrics;
		const covering = kind === "margin" ? freeCashFlow[index] : first;
		const divisor = block.line(parts[parts.length - 1].concept)[index];
		return coverage(covering ?? null, divisor ?? null);
	}
	return metric === undefined ? first : (block.metrics[metric][index] ?? null);
}

/** Returns the balance of a return in each period of `block`. */
function balanceOf(
	block: FinancialsBlock,
	{ parts }: FactsFigure,
): readonly (number | null)[] {
	const [line, ...others] = parts
		.slice(1)
		.map(({ concept }) => block.line(concept));
	return lessLines(line, others);
}

/**
 * Writes the first line of the return at `index`, and the average that divides
 * it, with its formula. If the balance has more than one line, a note for each
 * end of the year shows how the lines give it. The caller makes sure that the
 * balance has a value at both ends.
 */
function averageRows(
	block: FinancialsBlock,
	figure: FactsFigure,
	index: number,
	amount: (value: number) => string,
): Pick<ValueFacts, "lines" | "notes"> {
	const balance = balanceOf(block, figure);
	const ends = [index - 1, index].flatMap((place) => {
		const value = balance[place] ?? null;
		return value === null ? [] : [{ place, value }];
	});
	const [first, ...lines] = figure.parts;
	const total = ends.reduce((sum, { value }) => sum + value, 0);
	return {
		lines: [
			{
				name: first.name,
				operator: first.operator,
				value: amount(block.line(first.concept)[index] ?? 0),
			},
			{
				name: `Average ${figure.balance}, (${ends
					.map(({ value }) => amount(value))
					.map(termText)
					.join(" + ")}) ÷ 2`,
				operator: "÷",
				value: amount(total / 2),
			},
		],
		...(lines.length > 1 && {
			notes: ends.map(({ place, value }) => {
				const terms = lines.map(({ name, concept }) => {
					const term = block.line(concept)[place] ?? null;
					return `${name.toLowerCase()} ${term === null ? "without a value, which counts as zero" : amount(term)}`;
				});
				return `${block.periods[place].label}: ${terms.join(" − ")} = ${amount(value)}.`;
			}),
		}),
	};
}

/**
 * Returns the lines of `figure` with their periods in `block`. A growth reads
 * its line at `index` and a year before, and names both periods. A return reads
 * each line of its balance at the start and at the end of the year.
 */
function placedParts(
	block: FinancialsBlock,
	{ parts, kind, rest }: FactsFigure,
	index: number,
): PlacedPart[] {
	if (kind !== "growth" && kind !== "return") {
		const counted =
			rest === undefined ? parts : countedParts(rest, lineReader(block, index));
		return counted.map((part) => ({ ...part, index }));
	}
	const [first, ...lines] = parts;
	const at = (
		part: FactsFigure["parts"][number],
		place: number,
		operator: Operator,
	): PlacedPart => ({
		...part,
		name: `${part.name}, ${block.periods[place].label}`,
		operator,
		index: place,
	});
	if (kind === "return") {
		return [
			{ ...first, index },
			...[index - 1, index].flatMap((place) =>
				lines.map((line) => at(line, place, line.operator)),
			),
		];
	}
	const before = growthBaseIndex(block, first.concept, index);
	return [
		at(first, index, "+"),
		...(before === null ? [] : [at(first, before, "÷")]),
	];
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
	{ add, subtract }: Calculation,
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
	{ leftOut }: Calculation,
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

/**
 * Lists every fact of `origins` once, the facts that count first in each origin.
 * A fact with dimensions names its axes and members in `covers`.
 */
export function factRows(
	file: CompanyFile,
	origins: readonly Calculation[],
	amount: (value: number) => string,
): FactRow[] {
	const facts = new Set<FiledFact | DimensionalFact>(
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
			...("dimensions" in fact && { covers: coversText(file, fact) }),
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

/** Writes the axes and the members of a fact, such as `Business segments: Cloud`. */
function coversText(
	file: CompanyFile,
	{ dimensions, endsOn }: DimensionalFact,
): string {
	return dimensions
		.map(
			({ axis, member }) =>
				`${elementWords(axis)}: ${memberName(file, member, endsOn)}`,
		)
		.join(", ");
}

/**
 * Returns the name of the segment `member` in `file`. The member reads as filed
 * when the file does not name it, because it can be a code, such as `EMEA`. It
 * also reads as filed when another member of its axis has the same name and a
 * value in the fiscal year that ends on `yearEnd`. If the file has no such year,
 * another member with the same name is enough.
 */
export function memberName(
	file: CompanyFile,
	member: string,
	yearEnd: string,
): string {
	const { fiscalYears, segments } = file.segments;
	const segment = segments.find((entry) => entry.member === member);
	if (segment === undefined) return member;
	const year = fiscalYears.findIndex(({ endsOn }) => endsOn === yearEnd);
	const isShared = segments.some(
		({ axis, name, member: other, revenue, operatingIncome }) =>
			axis === segment.axis &&
			name === segment.name &&
			other !== member &&
			(year === -1 ||
				(revenue[year] ?? operatingIncome[year] ?? null) !== null),
	);
	return isShared ? member : segment.name;
}

/** Writes the period of a fact, or the date of a balance, which has no first day. */
function periodText({ startsOn, endsOn }: FiledFact): string {
	return startsOn === null
		? `At ${formatDate(endsOn)}`
		: `${formatDate(startsOn)} to ${formatDate(endsOn)}`;
}

/**
 * Writes an amount in full, such as `$1,120,314,000`, so that it matches the
 * filing. An amount with cents has two decimals, such as `$150.50`.
 */
export function exactAmount(currency: string): (value: number) => string {
	const withDecimals = (decimals: number) =>
		new Intl.NumberFormat("en-US", {
			style: "currency",
			currency,
			minimumFractionDigits: decimals,
			maximumFractionDigits: decimals,
		});
	const [whole, cents] = [withDecimals(0), withDecimals(2)];
	return (value) =>
		(Number.isInteger(value) ? whole : cents).format(value).replace("-", "−");
}
