import type {
	CompanyListSource,
	ValueOriginSource,
} from "../../../lib/company/source";
import {
	alwaysFailingCompanyListSource,
	alwaysFailingValueOriginSource,
} from "./always-failing";
import {
	alwaysLoadedCompanyListSource,
	alwaysLoadedValueOriginSource,
} from "./always-loaded";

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

/**
 * A {@link ValueOriginSource} fake whose first `origins` call rejects with
 * `FailedCompanyRequest`. Later calls serve the origins of
 * `provenance-company-file.ts`. Use it to arrange a retry after a failed load.
 */
export function failingOnceValueOriginSource(): ValueOriginSource {
	const failing = alwaysFailingValueOriginSource();
	const loaded = alwaysLoadedValueOriginSource();
	let calls = 0;
	return {
		origins: (file) => {
			calls += 1;
			return calls === 1 ? failing.origins(file) : loaded.origins(file);
		},
	};
}
