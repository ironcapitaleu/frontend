import type { CompanyListSource } from "../../../lib/company/source";
import { alwaysFailingCompanyListSource } from "./always-failing";
import { alwaysLoadedCompanyListSource } from "./always-loaded";

/**
 * A {@link CompanyListSource} fake whose first `list` call rejects with
 * `FailedCompanyRequest`, as after a network blip. Later calls list the six
 * gold fixtures. Use it to arrange a retry after a failed load.
 */
export function failingOnceCompanyListSource(): CompanyListSource {
	const failing = alwaysFailingCompanyListSource();
	const loaded = alwaysLoadedCompanyListSource();
	let calls = 0;
	return {
		list: () => {
			calls += 1;
			return calls === 1 ? failing.list() : loaded.list();
		},
	};
}
