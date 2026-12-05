/**
 * # Gold company list
 *
 * `companies.json` of schema version 1: the CIK, name and tickers of the six
 * companies of `gold-company-files.ts`.
 *
 * - Source: `gold/fixtures/companies.json` in `ironcapitaleu/arkad`, commit
 *   `65c781e82d8cb7ee6e5dee01cb4dc5a2ec30cb66`, the commit of
 *   `gold-company-files.ts`.
 * - Copied on 2026-12-05. The JSON values are the same as at the source
 *   commit.
 *
 * The file enters as text and leaves `JSON.parse` as `unknown`, as it does
 * from a fetch.
 */
import companies from "./companies.json?raw";

/** The parsed `companies.json` of the six fixture companies. */
export const goldCompanyList: unknown = JSON.parse(companies);
