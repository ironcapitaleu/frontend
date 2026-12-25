import type { SavedCompany } from "../../../lib/savedItems/gateway";
import type { ScreenerRow } from "../../../lib/screener/source";
import { GOLD_SCREENER_ROWS } from "../screener/screener-rows";

/**
 * The gold companies with made-up filing dates, because the gold file holds none.
 * Each company filed a day before the one above it.
 */
export const DATED_SCREENER_ROWS: readonly ScreenerRow[] =
	GOLD_SCREENER_ROWS.map((row, index) => ({
		...row,
		latestFiled: `2026-10-${30 - index}`,
	}));

/** Every company of {@link DATED_SCREENER_ROWS} as a saved company. */
export const fakeSavedCompanies: readonly SavedCompany[] =
	DATED_SCREENER_ROWS.map(({ cik }) => ({
		cik,
		savedAt: new Date("2026-12-01"),
	}));
