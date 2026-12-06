import { FailedCompanyRequest } from "../../../lib/company/errors";
import type {
	CompanyListSource,
	CompanySource,
} from "../../../lib/company/source";

/**
 * A {@link CompanySource} fake where no file loads, as if the site were
 * unreachable. `load` rejects with {@link FailedCompanyRequest} for every
 * ticker. Use it to arrange the failed state.
 */
export function alwaysFailingCompanySource(): CompanySource {
	return {
		load: async () => {
			throw new FailedCompanyRequest();
		},
	};
}

/**
 * A {@link CompanyListSource} fake where `companies.json` never loads. `list`
 * rejects with {@link FailedCompanyRequest}. Use it to arrange the failed
 * state of a page that lists the companies.
 */
export function alwaysFailingCompanyListSource(): CompanyListSource {
	return {
		list: async () => {
			throw new FailedCompanyRequest();
		},
	};
}
