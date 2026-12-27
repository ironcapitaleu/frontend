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
import { lacksInterestExpense } from "./industryFlow";
import {
	conceptRow,
	costRows,
	layoutAmounts,
	layoutBridge,
} from "./layoutIncome";
import type { RestPart } from "./statementTree";
import type { FactsFigure } from "./valueFacts";

/** The sign of each line in a sum. A line that cancels out has the sign zero. */
type Terms = Readonly<Record<string, number>>;

/** What a row adds up in one period, and the lines without a value that it can still hold. */
interface RowTerms {
	readonly terms: Terms;
	readonly missing?: readonly string[];
}

/** The name that the select shows for a row whose label can differ from one period to the next. */
const COMMON_NAMES: Readonly<Record<string, string>> = {
	Revenue: "Revenue",
	otherPretaxIncome: "Other income and expenses",
	otherNetIncome: "Other items",
};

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

/** The lines behind each row of `layoutBridge`, by the key of the row, in the order of the bridge. A cost without a row has no terms. */
function layoutTerms(
	rows: readonly LayoutRow[],
	read: LineReader,
): Readonly<Record<string, RowTerms>> {
	const amounts = layoutAmounts(rows, read);
	if (amounts === null) return {};
	const { costs, pretax, incomeTax } = amounts;
	const signs = new Map(costs.map(({ concept, sign }) => [concept, sign]));
	const costTerms = (concept: string): Terms => {
		const sign = signs.get(concept);
		return sign === undefined ? {} : { [concept]: sign };
	};
	const interest = "OperatingInterestExpense";
	const candidates = [
		interest,
		...costRows(rows).flatMap(({ row, parts }) =>
			[row, ...parts].map(({ concept }) => concept),
		),
	];
	const lacksInterest =
		conceptRow(rows, interest) !== undefined && lacksInterestExpense(read);
	const filedMissing = costRows(rows).flatMap(({ row, parts }) => {
		if (signs.has(row.concept)) return [];
		const lacking = parts.filter(({ concept }) => !signs.has(concept));
		// With each part filed, the total still holds what the parts leave.
		const isSplit = lacking.length > 0 && lacking.length < parts.length;
		return (isSplit ? lacking : [row]).map(({ concept }) => concept);
	});
	const costsMissing = [...(lacksInterest ? [interest] : []), ...filedMissing];
	const afterCosts: Terms = { Revenue: 1, ...Object.fromEntries(signs) };
	const computed = { NetIncome: 1, IncomeTaxExpense: 1 };
	const filed = read("PretaxIncome") === null ? computed : { PretaxIncome: 1 };
	const beforeTax = pretax === null ? afterCosts : filed;
	return {
		Revenue: { terms: { Revenue: 1 } },
		...Object.fromEntries(
			candidates.map((one) => [one, { terms: costTerms(one) }]),
		),
		otherPretaxIncome: {
			terms: minus(beforeTax, afterCosts),
			missing: costsMissing,
		},
		PretaxIncome: { terms: beforeTax },
		IncomeTaxExpense: { terms: { IncomeTaxExpense: -1 } },
		otherNetIncome: {
			terms: minus(incomeTax === null ? { NetIncome: 1 } : computed, beforeTax),
			missing: [
				...(pretax === null ? [...costsMissing, "PretaxIncome"] : []),
				...(incomeTax === null ? ["IncomeTaxExpense"] : []),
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
 * layout of the company, which names the lines. With `followsLayout`, the bridge
 * is the one of {@link layoutBridge}. A row can read other lines in
 * another period. So `figureAt` returns the figure of the row `key` in the period
 * that ends on `end`. It returns `null` when the bridge does not draw the row
 * there. Other items of zero have a figure without a row, and with
 * `followsLayout` so does other income of zero. Without the pretax income, the
 * lines of such a row can cancel out. No fact shows the zero then, so the row has
 * no figure. The `label` is the one of the row in that period.
 */
export function incomeBridgeFigures({
	block,
	rows,
	followsLayout,
	view,
	periods,
}: {
	block: FinancialsBlock;
	rows: readonly LayoutRow[];
	followsLayout: boolean;
	view: PeriodView;
	periods: readonly FiscalPeriod[];
}): {
	readonly figures: readonly FactsFigure[];
	readonly names: readonly FactsChoice[];
	readonly periods: readonly FactsChoice[];
	readonly figureAt: (
		key: string,
		end: string,
	) => (FactsFigure & { readonly label?: string }) | null;
} {
	// The bridge of a bank or an insurer also leaves out other income of zero.
	const rests = followsLayout
		? ["otherPretaxIncome", "otherNetIncome"]
		: ["otherNetIncome"];
	const drawn = periods.flatMap((period) => {
		const index = block.periods.indexOf(period);
		const bridge = followsLayout
			? layoutBridge(block, rows, view, index)
			: incomeBridge(block, view, index);
		if (bridge === null) return [];
		const read: LineReader = (line) => block.line(line)[index] ?? null;
		const drawnRows = bridgeRows(bridge);
		const labels = new Map(drawnRows.map(({ key, label }) => [key, label]));
		// The revenue of a bank has another name when it holds the interest income.
		const nameOf = (concept: string) =>
			(concept === "Revenue" ? labels.get(concept) : undefined) ??
			conceptRow(rows, concept)?.label ??
			elementWords(concept);
		const terms = followsLayout ? layoutTerms(rows, read) : incomeTerms(read);
		const figures = new Map(
			Object.entries(terms).map(([key, row]) => {
				const rest = rowParts(row, nameOf);
				return [key, { key, parts: rest, rest }] as const;
			}),
		);
		return [{ period, figures, labels }];
	});
	const labelsOf = (key: string) => [
		...new Set(drawn.flatMap(({ labels }) => labels.get(key) ?? [])),
	];
	const shown = [...(drawn[0]?.figures ?? [])].filter(
		([key]) => labelsOf(key).length > 0,
	);
	return {
		figures: shown.map(([, figure]) => figure),
		names: shown.map(([key]) => {
			const [label, another] = labelsOf(key);
			const common = COMMON_NAMES[key] ?? label;
			return { key, label: another === undefined ? label : common };
		}),
		periods: drawn.map(({ period }) => {
			return { key: period.endsOn, label: period.label };
		}),
		figureAt: (key, end) => {
			const at = drawn.find(({ period }) => period.endsOn === end);
			const isShown = at?.labels.has(key) || rests.includes(key);
			const figure = isShown ? at?.figures.get(key) : undefined;
			return figure?.parts.some(({ needed }) => needed)
				? { ...figure, label: at?.labels.get(key) }
				: null;
		},
	};
}
