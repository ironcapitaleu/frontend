import type { CompanyFile } from "../../../lib/company/companyFile";
import { MissingCompany } from "../../../lib/company/errors";
import { parseCompanyListings } from "../../../lib/company/fileCompanySource";
import {
	parseCompanyFile,
	parseCompanyOrigins,
} from "../../../lib/company/parseCompanyFile";
import type {
	CompanyListSource,
	CompanySource,
	StatementLayoutSource,
	ValueOriginSource,
} from "../../../lib/company/source";
import { goldCompanyFiles } from "./gold-company-files";
import { goldCompanyList } from "./gold-company-list";
import { statementLayouts } from "./gold-statement-layouts";
import { provenanceCompanyFile } from "./provenance-company-file";

/**
 * A {@link CompanySource} fake that serves `jsons`, by default the six company
 * files of `gold-company-files.ts`. Any ticker of a company works, such as `GOOG` for
 * Alphabet. A ticker of no served company rejects with
 * {@link MissingCompany}. Use it to arrange the loaded state.
 */
export function alwaysLoadedCompanySource(
	jsons: readonly unknown[] = Object.values(goldCompanyFiles),
): CompanySource {
	const files: readonly CompanyFile[] = jsons.map(parseCompanyFile);
	return {
		load: async (ticker) => {
			const file = files.find((candidate) =>
				candidate.company.tickers.some(
					(listed) => listed.toUpperCase() === ticker.value,
				),
			);
			if (file === undefined) {
				throw new MissingCompany(ticker);
			}
			return file;
		},
	};
}

/**
 * A {@link CompanyListSource} fake that lists the six companies of
 * `gold-company-list.ts`. Use it to arrange the loaded state of a page that
 * lists the companies.
 */
export function alwaysLoadedCompanyListSource(): CompanyListSource {
	const listings = parseCompanyListings(goldCompanyList);
	return { list: async () => listings };
}

/**
 * A {@link StatementLayoutSource} fake that serves the rows of
 * `gold-statement-layouts.ts`. Use it to arrange the loaded state of the
 * statements.
 */
export function alwaysLoadedStatementLayoutSource(): StatementLayoutSource {
	return { layouts: async () => statementLayouts };
}

/**
 * A {@link ValueOriginSource} fake that serves the origins of
 * `provenance-company-file.ts` for every company. Use it to arrange a view with
 * known facts.
 */
export function alwaysLoadedValueOriginSource(): ValueOriginSource {
	const origins = parseCompanyOrigins(provenanceCompanyFile().provenance);
	return { origins: async () => origins };
}
