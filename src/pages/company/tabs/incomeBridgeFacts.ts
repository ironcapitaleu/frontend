import type { FactsChoice } from "../../../components/company/ValueFactsSheet";
import type {
	FinancialsBlock,
	FiscalPeriod,
} from "../../../lib/company/companyFile";
import type { LayoutRow } from "../../../lib/company/statementLayouts";
import type { PeriodView } from "../../../lib/company/tabs";
import { bridgeRows } from "./cashBridge";
import { elementWords } from "./elementWords";
import { incomeBridge, type LineReader } from "./incomeCards";
import { conceptRow } from "./layoutIncome";
import type { RestPart } from "./statementTree";
import type { FactsFigure } from "./valueFacts";

/** The sign of each line in a sum. A line that cancels out has the sign zero. */
type Terms = Readonly<Record<string, number>>;

/** What a row adds up in one period, and the lines without a value that it can still hold. */
interface RowTerms {
	readonly terms: Terms;
	readonly missing?: readonly string[];
}

/** Adds `more`, times `sign`, to `terms`. */
function plus(terms: Terms, more: Terms, sign: 1 | -1 = 1): Terms {
	const sum: Record<string, number> = { ...terms };
	for (const [line, weight] of Object.entries(more)) {
		sum[line] = (sum[line] ?? 0) + sign * weight;
	}
	return sum;
}

function minus(terms: Terms, less: Terms): Terms {
	return plus(terms, less, -1);
}

/** The pretax income: the line, or the net income plus the tax when the file lacks it. */
function pretaxTerms(read: LineReader): Terms {
	return read("PretaxIncome") === null
		? { NetIncome: 1, IncomeTaxExpense: 1 }
		: { PretaxIncome: 1 };
}

/** The lines behind each row of `incomeBridge`, by the key of the row, in the order of the bridge. */
function incomeTerms(read: LineReader): Readonly<Record<string, RowTerms>> {
	const has = (line: string) => read(line) !== null;
	const line = (name: string): Terms => (has(name) ? { [name]: 1 } : {});
	const lacks = (...lines: string[]) => lines.filter((one) => !has(one));
	const hasGross = has("GrossProfit") || has("CostOfRevenue");
	const gross: Terms = has("GrossProfit")
		? { GrossProfit: 1 }
		: { Revenue: 1, ...(has("CostOfRevenue") && { CostOfRevenue: -1 }) };
	const cost: Terms = has("CostOfRevenue")
		? { CostOfRevenue: 1 }
		: { Revenue: 1, GrossProfit: -1 };
	const operating = line("OperatingIncome");
	const beforeOperating = minus(gross, line("ResearchDevelopment"));
	const costsMissing = [
		...(hasGross ? [] : ["CostOfRevenue"]),
		...lacks("ResearchDevelopment"),
	];
	const hasPretax = has("PretaxIncome") || has("IncomeTaxExpense");
	const beforeTax =
		has("OperatingIncome") && hasPretax
			? pretaxTerms(read)
			: has("OperatingIncome")
				? operating
				: beforeOperating;
	return {
		Revenue: { terms: { Revenue: 1 } },
		CostOfRevenue: { terms: minus({}, cost) },
		GrossProfit: { terms: gross },
		ResearchDevelopment: { terms: { ResearchDevelopment: -1 } },
		SellingGeneralAdmin: {
			terms: minus(operating, beforeOperating),
			missing: costsMissing,
		},
		OperatingIncome: { terms: { OperatingIncome: 1 } },
		otherPretaxIncome: { terms: minus(pretaxTerms(read), operating) },
		IncomeTaxExpense: { terms: { IncomeTaxExpense: -1 } },
		otherNetIncome: {
			terms: plus(minus({ NetIncome: 1 }, beforeTax), line("IncomeTaxExpense")),
			missing: [
				...(has("OperatingIncome") ? [] : costsMissing),
				...lacks("IncomeTaxExpense"),
			],
		},
		NetIncome: { terms: { NetIncome: 1 } },
	};
}

/** Writes the lines that a row adds first, then the lines that it takes off. */
function rowParts(
	{ terms, missing = [] }: RowTerms,
	nameOf: (concept: string) => string,
): readonly RestPart[] {
	const part = (concept: string, sign: number, needed: boolean): RestPart => ({
		name: nameOf(concept),
		concept,
		operator: sign < 0 ? "−" : "+",
		needed,
		insteadOf: [],
	});
	return [
		...Object.entries(terms)
			.filter(([, sign]) => sign !== 0)
			.sort(([, first], [, second]) => second - first)
			.map(([concept, sign]) => part(concept, sign, true)),
		...missing.map((concept) => part(concept, 1, false)),
	];
}

/**
 * Returns the rows that the income bridge draws in one of `periods`, in the order
 * of the bridge, and the figure behind each. `rows` is the income statement of the
 * layout of the company, which names the lines. A row can read other lines in another
 * period, so `figureAt` returns the figure of the row `key` in the period that
 * ends on `end`, or `null` when the bridge does not draw it there.
 */
export function incomeBridgeFigures({
	block,
	rows,
	view,
	periods,
}: {
	block: FinancialsBlock;
	rows: readonly LayoutRow[];
	view: PeriodView;
	periods: readonly FiscalPeriod[];
}): {
	readonly figures: readonly FactsFigure[];
	readonly names: readonly FactsChoice[];
	readonly periods: readonly FactsChoice[];
	readonly figureAt: (key: string, end: string) => FactsFigure | null;
} {
	const nameOf = (concept: string) =>
		conceptRow(rows, concept)?.label ?? elementWords(concept);
	const drawn = periods.flatMap((period) => {
		const index = block.periods.indexOf(period);
		const bridge = incomeBridge(block, view, index);
		if (bridge === null) return [];
		const terms = incomeTerms((line) => block.line(line)[index] ?? null);
		const figures = bridgeRows(bridge).map(({ key, label }) => {
			const rest = rowParts(terms[key], nameOf);
			return { label, figure: { key, parts: rest, rest } };
		});
		return [{ period, order: Object.keys(terms), figures }];
	});
	const all = drawn.flatMap(({ figures }) => figures);
	const shown = (drawn[0]?.order ?? []).flatMap(
		(key) => all.find(({ figure }) => figure.key === key) ?? [],
	);
	return {
		figures: shown.map(({ figure }) => figure),
		names: shown.map(({ label, figure: { key } }) => ({ key, label })),
		periods: drawn.map(({ period: { endsOn, label } }) => ({
			key: endsOn,
			label,
		})),
		figureAt: (key, end) =>
			drawn
				.find(({ period }) => period.endsOn === end)
				?.figures.find(({ figure }) => figure.key === key)?.figure ?? null,
	};
}
