import {
	FailedCompanyRequest,
	InvalidStatementLayouts,
} from "../../../lib/company/errors";
import type {
	CompanyListSource,
	CompanySource,
	StatementLayoutSource,
	ValueOriginSource,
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

/**
 * A {@link StatementLayoutSource} fake where `layouts.json` has a schema
 * version that the app does not read. `layouts` rejects with
 * {@link InvalidStatementLayouts}. Use it to arrange the failed state of the
 * statements.
 */
export function alwaysFailingStatementLayoutSource(): StatementLayoutSource {
	return {
		layouts: async () => {
			throw new InvalidStatementLayouts("schema_version is not 1");
		},
	};
}

/**
 * A {@link ValueOriginSource} fake where no facts file loads. `origins` rejects
 * with {@link FailedCompanyRequest}. Use it to arrange the failed state of the
 * filed facts.
 */
export function alwaysFailingValueOriginSource(): ValueOriginSource {
	return {
		origins: async () => {
			throw new FailedCompanyRequest();
		},
	};
}
