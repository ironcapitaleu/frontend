import { FailedScreenerRequest } from "../../../lib/screener/errors";
import type { ScreenerSource } from "../../../lib/screener/source";

/**
 * A {@link ScreenerSource} fake where the file never loads, as if the site
 * were unreachable. `load` rejects with {@link FailedScreenerRequest}. Use it
 * to arrange the failed state.
 */
export function alwaysFailingScreenerSource(): ScreenerSource {
	return {
		load: async () => {
			throw new FailedScreenerRequest();
		},
	};
}
