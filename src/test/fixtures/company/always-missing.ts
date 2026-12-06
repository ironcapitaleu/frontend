import { MissingCompany } from "../../../lib/company/errors";
import type { CompanySource } from "../../../lib/company/source";

/**
 * A {@link CompanySource} fake that knows no company. `load` rejects with
 * {@link MissingCompany} for every ticker. Use it to arrange the missing
 * state.
 */
export function alwaysMissingCompanySource(): CompanySource {
	return {
		load: async (ticker) => {
			throw new MissingCompany(ticker);
		},
	};
}
