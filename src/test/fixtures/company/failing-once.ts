import { FailedCompanyRequest } from "../../../lib/company/errors";
import type { CompanySource } from "../../../lib/company/source";
import { alwaysLoadedCompanySource } from "./always-loaded";

/**
 * A {@link CompanySource} fake whose first `listCompanies` call rejects with
 * {@link FailedCompanyRequest}, as after a network blip. Later calls, and
 * every `load`, serve the six gold fixtures. Use it to arrange a retry after
 * a failed load.
 */
export function failingOnceCompanySource(): CompanySource {
	const loaded = alwaysLoadedCompanySource();
	let calls = 0;
	return {
		...loaded,
		listCompanies: () => {
			calls += 1;
			return calls === 1
				? Promise.reject(new FailedCompanyRequest())
				: loaded.listCompanies();
		},
	};
}
