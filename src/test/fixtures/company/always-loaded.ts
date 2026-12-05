import type { CompanyFile } from "../../../lib/company/companyFile";
import { MissingCompany } from "../../../lib/company/errors";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import type { CompanySource } from "../../../lib/company/source";
import { goldCompanyFiles } from "./gold-company-files";

/**
 * A {@link CompanySource} fake that serves the six company files of
 * `gold-company-files.ts`. Any ticker of a company works, such as `GOOG` for
 * Alphabet. A ticker of no fixture company rejects with
 * {@link MissingCompany}. Use it to arrange the loaded state.
 */
export function alwaysLoadedCompanySource(): CompanySource {
	const files: readonly CompanyFile[] =
		Object.values(goldCompanyFiles).map(parseCompanyFile);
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
