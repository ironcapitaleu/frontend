import {
	amountFormat,
	MISSING,
	toFixedWithMinus,
} from "../../../components/screener/format";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { latestYear } from "./capitalStructureCards";

/** One ratio of the strip at the top of Capital structure. */
export interface RatioTile {
	readonly label: string;
	/** The formula of the ratio and what the ratio means. It starts with `label`. */
	readonly explainer: string;
	/**
	 * The value at the chosen fiscal year, such as `0.09×`, or `—` when an
	 * input is missing or the bottom of the ratio is not above zero.
	 */
	readonly value: string;
	/** Why the value is `—`, such as `No interest expense for FY2026`, or the change on the year before. */
	readonly note: string;
	/** The value of each fiscal year up to the chosen one, oldest first, for the bars under the value. `null` draws no bar. */
	readonly history: readonly (number | null)[];
}

/** The fiscal years that the bars under a ratio show, at most. */
const HISTORY_YEARS = 8;

/**
 * Returns the six ratios of Capital structure for one fiscal year. `index`
 * points into the annual periods and is the latest year when left out. The
 * ratios are debt
 * to equity, liabilities to assets, net debt, interest coverage, the current
 * ratio, and debt over free cash flow. Debt is the long-term debt with its
 * current maturities. Each tile notes its change on the fiscal year before,
 * or which input keeps it from a value.
 */
export function capitalRatios(
	file: CompanyFile,
	index: number = latestYear(file),
): readonly RatioTile[] {
	const { annual } = file.financials;
	const money = amountFormat(file.company.currency);
	const input =
		(noun: string, values: readonly (number | null)[]) =>
		(year: number): Input => ({ noun, value: values[year] ?? null });
	const line = (noun: string, concept: string) =>
		input(noun, annual.line(concept));
	const debt = line("debt", "LongTermDebtIncludingCurrentMaturities");
	const cash = input(
		"cash",
		sumOf(
			annual.line("CashAndEquivalents"),
			annual.line("ShortTermInvestments"),
		),
	);
	const previous = annual.periods[index - 1]?.label ?? null;
	const fiscal = annual.periods[index]?.label ?? "the chosen year";
	const tile = (spec: RatioSpec): RatioTile => {
		const values = annual.periods.map((_, year) => spec.of(year).value);
		const value = values[index] ?? null;
		const before = index > 0 ? (values[index - 1] ?? null) : null;
		return {
			label: spec.label,
			explainer: spec.explainer,
			value: value === null ? MISSING : spec.format(value),
			note:
				value === null
					? missingNote(spec.of(index).blocker, fiscal, money)
					: changeNote(value, before, previous, spec),
			history: values.slice(Math.max(0, index + 1 - HISTORY_YEARS), index + 1),
		};
	};
	return [
		tile({
			label: "Debt to equity",
			explainer:
				"Debt to equity is the debt divided by the equity. The debt is the long-term debt with the part due within a year. The ratio says how much the company borrowed for each unit of its equity.",
			of: (year) => ratio(debt(year), line("equity", "Equity")(year)),
			format: (value) => `${value.toFixed(2)}×`,
			change: (delta) => `${Math.abs(delta).toFixed(2)}×`,
		}),
		tile({
			label: "Liabilities to assets",
			explainer:
				"Liabilities to assets is all the liabilities divided by all the assets. The ratio says what share of its assets the company owes to others.",
			of: (year) =>
				ratio(
					line("liabilities", "Liabilities")(year),
					line("assets", "Assets")(year),
				),
			format: (value) => `${(value * 100).toFixed(1)}%`,
			change: (delta) => `${Math.abs(delta * 100).toFixed(1)} pts`,
		}),
		tile({
			label: "Net debt",
			explainer:
				"Net debt is the debt less the cash and the short-term investments. The debt is the long-term debt with the part due within a year. The figure says how much debt is left if the company pays with all its cash and short-term investments. If these are larger than the debt, it reads as net cash.",
			of: (year) => difference(debt(year), cash(year)),
			format: (value) =>
				value < 0 ? `Net cash ${money(-value)}` : money(value),
			change: (delta) => money(Math.abs(delta)),
			// Below zero the tile shows net cash, so the arrow follows the net cash.
			direction: (value) => (value < 0 ? -1 : 1),
		}),
		tile({
			label: "Interest coverage",
			explainer:
				"Interest coverage is the operating income divided by the interest expense. It uses the operating income, not the free cash flow. The ratio says how many times the operating income pays the interest of the year, so an operating loss gives a negative multiple.",
			of: (year) =>
				ratio(
					line("operating income", "OperatingIncome")(year),
					line("interest expense", "InterestExpense")(year),
					true,
				),
			format: (value) => `${toFixedWithMinus(value, 1)}×`,
			change: (delta) => `${Math.abs(delta).toFixed(1)}×`,
		}),
		tile({
			label: "Current ratio",
			explainer:
				"Current ratio is the current assets divided by the current liabilities. The ratio says how many times the assets that turn into cash within a year cover what the company owes within a year.",
			of: (year) =>
				ratio(
					line("current assets", "CurrentAssets")(year),
					line("current liabilities", "CurrentLiabilities")(year),
				),
			format: (value) => value.toFixed(2),
			change: (delta) => Math.abs(delta).toFixed(2),
		}),
		tile({
			label: "Debt over free cash flow",
			explainer:
				"Debt over free cash flow is the debt divided by the free cash flow of the year. The debt is the long-term debt with the part due within a year. The ratio says how many years of that free cash flow pay back the debt.",
			of: (year) =>
				ratio(
					debt(year),
					input("free cash flow", annual.metrics.freeCashFlow)(year),
				),
			format: (value) => `${value.toFixed(2)} yrs`,
			change: (delta) => `${Math.abs(delta).toFixed(2)} yrs`,
		}),
	];
}

/** One input of a ratio at one fiscal year, named for the note. */
interface Input {
	/** The input in lower case, such as `interest expense`. */
	readonly noun: string;
	readonly value: number | null;
}

/** A ratio at one fiscal year, or the input that keeps it from a value. */
interface Outcome {
	readonly value: number | null;
	/** The first input that is missing or out of range, when `value` is `null`. */
	readonly blocker: Input | null;
}

/** How one ratio reads from the inputs of a fiscal year. */
interface RatioSpec {
	readonly label: string;
	readonly explainer: string;
	readonly of: (year: number) => Outcome;
	readonly format: (value: number) => string;
	/** Writes the size of a change, without its direction. */
	readonly change: (delta: number) => string;
	/** Turns the arrow when the value on screen runs against the ratio, such as net cash. */
	readonly direction?: (value: number) => 1 | -1;
}

/**
 * Returns `top` over `bottom`. A missing input, a `bottom` not above zero, or
 * a negative `top` without `allowNegativeTop` gives no value, and that input
 * is the blocker.
 */
function ratio(top: Input, bottom: Input, allowNegativeTop = false): Outcome {
	if (top.value === null) return { value: null, blocker: top };
	if (bottom.value === null || bottom.value <= 0)
		return { value: null, blocker: bottom };
	if (!allowNegativeTop && top.value < 0) return { value: null, blocker: top };
	return { value: top.value / bottom.value, blocker: null };
}

/** Returns `whole` less `part`, or the first missing input as the blocker. */
function difference(whole: Input, part: Input): Outcome {
	if (whole.value === null) return { value: null, blocker: whole };
	if (part.value === null) return { value: null, blocker: part };
	return { value: whole.value - part.value, blocker: null };
}

/** Adds two lines period by period. A period missing both is `null`. */
function sumOf(
	a: readonly (number | null)[],
	b: readonly (number | null)[],
): readonly (number | null)[] {
	return a.map((value, index) => {
		const other = b[index] ?? null;
		return value === null && other === null
			? null
			: (value ?? 0) + (other ?? 0);
	});
}

/**
 * Says why a ratio has no value at `fiscal`: `No debt for FY2026` for a
 * missing input, or `Equity is −$20.0B` for an input out of range.
 */
function missingNote(
	blocker: Input | null,
	fiscal: string,
	money: (value: number) => string,
): string {
	if (blocker === null) return "";
	if (blocker.value === null) return `No ${blocker.noun} for ${fiscal}`;
	const noun = blocker.noun[0].toUpperCase() + blocker.noun.slice(1);
	return `${noun} is ${money(blocker.value)}`;
}

/**
 * Writes the change from `before` to `value`, such as `▲ 0.02× on FY2025`, or
 * `Same as FY2025`. Without a value the year before, it returns an empty note.
 */
function changeNote(
	value: number,
	before: number | null,
	previous: string | null,
	spec: RatioSpec,
): string {
	if (before === null || previous === null) return "";
	const delta = value - before;
	const written = spec.change(delta);
	if (written === spec.change(0)) return `Same as ${previous}`;
	const rise = delta * (spec.direction?.(value) ?? 1) > 0;
	return `${rise ? "▲" : "▼"} ${written} on ${previous}`;
}
