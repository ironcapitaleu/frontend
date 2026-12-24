/**
 * One company of the screener: the latest fundamentals and the metrics over
 * the trailing twelve months (TTM). It holds one field for each column of
 * `screener.json` of the gold files, schema version 3.
 * It has no field for the columns that version 4 adds.
 *
 * Amounts are in units of `currency`. Ratios are fractions: `0.25` means 25%.
 * Dates are ISO 8601 calendar dates, such as `2026-09-30`. `null` is a missing
 * value, and the screener shows it as "no value", never as 0.
 */
export interface ScreenerRow {
	/** The CIK of the company, ten digits, such as `0000320193`. */
	readonly cik: string;
	/** The first ticker of the company, or `null` when it has none. */
	readonly ticker: string | null;
	/** The name in the form of `readableName`, such as `APPLOVIN CORP` for the filed `AppLovin Corp`. */
	readonly name: string;
	/** The ISO 4217 code of the currency of the amounts, such as `USD`. */
	readonly currency: string;
	/** The end of the latest quarter of the company. */
	readonly latestQuarterEnd: string | null;
	/** Whether the company files now. Gold writes it, and DESIGN.md §7 names the rule. `true` in a file of version 2. */
	readonly active: boolean;
	/** The filing date of the latest 10-K or 10-Q, or `null` in a file of version 2. */
	readonly latestFiled: string | null;
	readonly revenueTtm: number | null;
	/** TTM revenue against the TTM revenue of a year earlier, minus 1. */
	readonly revenueGrowthTtm: number | null;
	readonly grossMarginTtm: number | null;
	readonly operatingMarginTtm: number | null;
	readonly netIncomeTtm: number | null;
	readonly netMarginTtm: number | null;
	/** TTM research and development over TTM revenue. */
	readonly researchDevelopmentShareTtm: number | null;
	readonly freeCashFlowTtm: number | null;
	readonly freeCashFlowMarginTtm: number | null;
	/** Cash and investments at the latest quarter end. */
	readonly cashAndInvestments: number | null;
	/** Long-term debt at the latest quarter end, without the part due within a year. */
	readonly longTermDebt: number | null;
	/** `longTermDebt` minus `cashAndInvestments`. */
	readonly netDebt: number | null;
	/** Equity at the latest quarter end. */
	readonly equity: number | null;
	readonly sharesOutstanding: number | null;
	/** `sharesOutstanding` against the count of a year earlier, minus 1. */
	readonly sharesChange1y: number | null;
}

/** How a {@link ScreenerSource} loads. */
export interface LoadOptions {
	/**
	 * The source waits for this promise after the file arrived, and before the
	 * work that blocks the page. By default it does not wait.
	 */
	readonly beforeRead?: () => Promise<void>;
}

/** The screener data of one day: one row per company. */
export interface ScreenerSnapshot {
	/** The date of the data that the rows come from, such as `2026-12-04`. */
	readonly asOf: string;
	readonly rows: readonly ScreenerRow[];
}

/**
 * The app's port for screener data, in the app's own vocabulary. The layout
 * of the gold file never crosses this boundary.
 *
 * The file adapter (`fileScreenerSource`) reads `screener.json`. Test fakes
 * (`always{Behaviour}ScreenerSource`) implement the same interface with fixed
 * behaviour.
 */
export interface ScreenerSource {
	/**
	 * Resolves the screener data.
	 *
	 * @throws FailedScreenerRequest when the file did not load.
	 * @throws UnexpectedSchemaVersion when the file has a schema version other than 2, 3, or 4.
	 * @throws UnequalColumnLengths when two columns of the file differ in length.
	 * @throws InvalidScreenerFile when the file does not match its schema.
	 */
	load(options?: LoadOptions): Promise<ScreenerSnapshot>;
}
