import type { ScreenerSource } from "../../../lib/screener/source";

/**
 * A {@link ScreenerSource} fake that loads a file without companies. Use it to
 * arrange the state where no company exists.
 */
export function alwaysEmptyScreenerSource(): ScreenerSource {
	return { load: async () => ({ asOf: "2026-12-04", rows: [] }) };
}
