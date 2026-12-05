import { FailedCompanyRequest } from "../../../lib/company/errors";
import type { CompanySource } from "../../../lib/company/source";

/**
 * A {@link CompanySource} fake where no file loads, as if the site were
 * unreachable. `load` rejects with {@link FailedCompanyRequest} for every
 * ticker, and `listCompanies` rejects with it too. Use it to arrange the failed state.
 */
export function alwaysFailingCompanySource(): CompanySource {
	return {
		load: async () => {
			throw new FailedCompanyRequest();
		},
		listCompanies: async () => {
			throw new FailedCompanyRequest();
		},
	};
}
