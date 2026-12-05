/**
 * # Gold company list
 *
 * `companies.json` of schema version 2: the CIK, name and tickers of the six
 * companies of `gold-company-files.ts`.
 *
 * - Source: `gold/fixtures/companies.json` in `ironcapitaleu/arkad`, commit
 *   `cf579dcda8784acea4c3dfeebb588d00c8979c67`, the commit of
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
