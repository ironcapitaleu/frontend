import { amountFormat, MISSING } from "../../../components/screener/format";
import type { CompanyFile } from "../../../lib/company/companyFile";

/** One ratio of the strip at the top of Capital structure. */
export interface RatioTile {
	readonly label: string;
	/** The value at the fiscal year, such as `0.09×`, or `—` when the file lacks an input. */
	readonly value: string;
	/** Why the value is `—`, such as `No interest expense in the file`, or the change on the year before. */
	readonly note: string;
	/** The value of each fiscal year, oldest first, for the bars under the value. `null` draws no bar. */
	readonly history: readonly (number | null)[];
}

/** The fiscal years that the bars under a ratio show, at most. */
const HISTORY_YEARS = 8;

/**
 * Returns the six ratios of Capital structure at the fiscal year `index`,
 * the latest when left out: debt to equity, liabilities to assets, net debt,
 * interest coverage, the current ratio, and debt over free cash flow. Debt is
 * the long-term debt with its current maturities. Each tile notes its change
 * on the fiscal year before, or why it has no value.
 */
export function capitalRatios(
	file: CompanyFile,
	index = file.financials.annual.periods.length - 1,
): readonly RatioTile[] {
	const { annual } = file.financials;
	const line = (concept: string) => annual.line(concept);
	const money = amountFormat(file.company.currency);
	const debt = line("LongTermDebtIncludingCurrentMaturities");
	const cash = sumOf(line("CashAndEquivalents"), line("ShortTermInvestments"));
	const interest = line("InterestExpense");
	const freeCashFlow = annual.metrics.freeCashFlow;
	const previous = annual.periods[index - 1]?.label ?? null;
	const tile = (spec: RatioSpec): RatioTile => {
		const values = annual.periods.map((_, year) => spec.of(year));
		const value = values[index] ?? null;
		const before = index > 0 ? (values[index - 1] ?? null) : null;
		return {
			label: spec.label,
			value: value === null ? MISSING : spec.format(value),
			note:
				value === null
					? spec.missing(index)
					: changeNote(value, before, previous, spec.change),
			history: values.slice(Math.max(0, index + 1 - HISTORY_YEARS), index + 1),
		};
	};
	return [
		tile({
			label: "Debt to equity",
			of: (year) => positiveRatio(debt[year], line("Equity")[year]),
			format: (value) => `${value.toFixed(2)}×`,
			change: (delta) => `${Math.abs(delta).toFixed(2)}×`,
			missing: () => "No positive equity in the file",
		}),
		tile({
			label: "Liabilities to assets",
			of: (year) =>
				positiveRatio(line("Liabilities")[year], line("Assets")[year]),
			format: percent,
			change: (delta) => `${Math.abs(delta * 100).toFixed(1)} pts`,
			missing: () => "No liabilities or assets in the file",
		}),
		tile({
			label: "Net debt",
			of: (year) => {
				const owed = debt[year];
				return owed === null || owed === undefined
					? null
					: owed - (cash[year] ?? 0);
			},
			format: (value) =>
				value < 0 ? `Net cash ${money(-value)}` : money(value),
			change: (delta) => money(Math.abs(delta)),
			missing: () => "No debt in the file",
		}),
		tile({
			label: "Interest coverage",
			of: (year) =>
				positiveRatio(line("OperatingIncome")[year], interest[year], true),
			format: (value) => `${value.toFixed(1)}×`,
			change: (delta) => `${Math.abs(delta).toFixed(1)}×`,
			missing: () => "No interest expense in the file",
		}),
		tile({
			label: "Current ratio",
			of: (year) =>
				positiveRatio(
					line("CurrentAssets")[year],
					line("CurrentLiabilities")[year],
				),
			format: (value) => value.toFixed(2),
			change: (delta) => Math.abs(delta).toFixed(2),
			missing: () => "No current assets or liabilities in the file",
		}),
		tile({
			label: "Debt over free cash flow",
			of: (year) => positiveRatio(debt[year], freeCashFlow[year]),
			format: (value) => `${value.toFixed(2)} yrs`,
			change: (delta) => `${Math.abs(delta).toFixed(2)} yrs`,
			missing: (year) => {
				const flow = freeCashFlow[year];
				return flow === null || flow === undefined
					? "No free cash flow in the file"
					: `Free cash flow is ${money(flow)}`;
			},
		}),
	];
}

/** How one ratio reads from the lines of a fiscal year. */
interface RatioSpec {
	readonly label: string;
	/** The value at the fiscal year `year`, or `null` when an input is missing. */
	readonly of: (year: number) => number | null;
	readonly format: (value: number) => string;
	/** Writes the size of a change, without its direction. */
	readonly change: (delta: number) => string;
	/** Says why the fiscal year `year` has no value. */
	readonly missing: (year: number) => string;
}

/**
 * Returns `top` over `bottom`, or `null` when either is missing or `bottom`
 * is not above zero. With `allowNegativeTop` false, a negative `top` also
 * gives `null`.
 */
function positiveRatio(
	top: number | null | undefined,
	bottom: number | null | undefined,
	allowNegativeTop = false,
): number | null {
	if (
		top === null ||
		top === undefined ||
		bottom === null ||
		bottom === undefined
	)
		return null;
	if (bottom <= 0 || (!allowNegativeTop && top < 0)) return null;
	return top / bottom;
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

/** A fraction as a percent with one decimal, such as `41.7%`. */
function percent(value: number): string {
	return `${(value * 100).toFixed(1)}%`;
}

/**
 * Writes the change from `before` to `value`, such as `▲ 0.02× on FY2025`, or
 * `Same as FY2025`. Without a value the year before, it returns an empty note.
 */
function changeNote(
	value: number,
	before: number | null,
	previous: string | null,
	size: (delta: number) => string,
): string {
	if (before === null || previous === null) return "";
	const delta = value - before;
	const written = size(delta);
	if (written === size(0)) return `Same as ${previous}`;
	return `${delta > 0 ? "▲" : "▼"} ${written} on ${previous}`;
}
