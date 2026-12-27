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

/** Takes `less` off `terms`. */
function minus(terms: Terms, less: Terms): Terms {
	const lines = Object.keys({ ...terms, ...less });
	return Object.fromEntries(
		lines.map((line) => [line, (terms[line] ?? 0) - (less[line] ?? 0)]),
	);
}

/** The lines behind each row of `incomeBridge`, by the key of the row, in the order of the bridge. */
function incomeTerms(read: LineReader): Readonly<Record<string, RowTerms>> {
	const has = (line: string) => read(line) !== null;
	const line = (name: string): Terms => (has(name) ? { [name]: 1 } : {});
	const lacks = (...lines: string[]) => lines.filter((one) => !has(one));
	const gross: Terms = has("GrossProfit")
		? { GrossProfit: 1 }
		: { Revenue: 1, ...(has("CostOfRevenue") && { CostOfRevenue: -1 }) };
	const operating = line("OperatingIncome");
	const beforeOperating = minus(gross, line("ResearchDevelopment"));
	const costsMissing = [
		...(has("GrossProfit") ? [] : lacks("CostOfRevenue")),
		...lacks("ResearchDevelopment"),
	];
	// Without the pretax income, the bridge adds the tax to the net income.
	const computed = has("IncomeTaxExpense")
		? { NetIncome: 1, IncomeTaxExpense: 1 }
		: operating;
	const pretax = has("PretaxIncome") ? { PretaxIncome: 1 } : computed;
	const beforeTax = has("OperatingIncome") ? pretax : beforeOperating;
	return {
		Revenue: { terms: { Revenue: 1 } },
		CostOfRevenue: {
			terms: has("CostOfRevenue")
				? { CostOfRevenue: -1 }
				: { GrossProfit: 1, Revenue: -1 },
		},
		GrossProfit: { terms: gross },
		ResearchDevelopment: { terms: { ResearchDevelopment: -1 } },
		SellingGeneralAdmin: {
			terms: minus(operating, beforeOperating),
			missing: costsMissing,
		},
		OperatingIncome: { terms: { OperatingIncome: 1 } },
		otherPretaxIncome: { terms: minus(pretax, operating) },
		IncomeTaxExpense: { terms: { IncomeTaxExpense: -1 } },
		otherNetIncome: {
			terms: minus({ NetIncome: 1, ...line("IncomeTaxExpense") }, beforeTax),
			missing: [
				...(has("OperatingIncome")
					? []
					: [...costsMissing, ...lacks("OperatingExpenses")]),
				...(has("IncomeTaxExpense") ? [] : lacks("PretaxIncome")),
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
 * layout of the company, which names the lines. A row can read other lines in
 * another period. So `figureAt` returns the figure of the row `key` in the period
 * that ends on `end`. It returns `null` when the bridge does not draw the row
 * there, but other items of zero have a figure without a row. Without the pretax
 * income, their lines can cancel out. No fact shows the zero then, so they have no
 * figure.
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
		const read: LineReader = (line) => block.line(line)[index] ?? null;
		const figures = new Map(
			Object.entries(incomeTerms(read)).map(([key, row]) => {
				const rest = rowParts(row, nameOf);
				return [key, { key, parts: rest, rest }] as const;
			}),
		);
		const drawnRows = bridgeRows(bridge);
		const labels = new Map(drawnRows.map(({ key, label }) => [key, label]));
		return [{ period, figures, labels }];
	});
	const labels = new Map(drawn.flatMap(({ labels }) => [...labels]));
	const shown = [...(drawn[0]?.figures ?? [])].filter(([key]) =>
		labels.has(key),
	);
	return {
		figures: shown.map(([, figure]) => figure),
		names: shown.map(([key]) => ({ key, label: labels.get(key) ?? key })),
		periods: drawn.map(({ period }) => {
			return { key: period.endsOn, label: period.label };
		}),
		figureAt: (key, end) => {
			const at = drawn.find(({ period }) => period.endsOn === end);
			const isShown = at?.labels.has(key) || key === "otherNetIncome";
			const figure = isShown ? at?.figures.get(key) : undefined;
			return figure?.parts.length ? figure : null;
		},
	};
}
