/**
 * # Gold company files
 *
 * The six company files of schema version 3, `companies/{cik}.json`, that the
 * gold build of `ironcapitaleu/arkad` defines.
 *
 * - Source: `gold/fixtures/companies/` in `ironcapitaleu/arkad`, branch
 *   `main`, commit `e8132816473509a9f5f9fc4ce3d0eb987832d710`, the last commit
 *   of `main` that changed the fixtures.
 * - Copied on 2026-12-09. Biome formatted the files. The JSON values are
 *   the same as at the source commit, and the same as in
 *   `scripts/gold-files/fixtures/companies/`.
 *
 * Each file enters as text and leaves `JSON.parse` as `unknown`, as it does
 * from a fetch.
 */
import alphabet from "./0001652044.json?raw";
import amazon from "./0001018724.json?raw";
import apple from "./0000320193.json?raw";
import meta from "./0001326801.json?raw";
import microsoft from "./0000789019.json?raw";
import nvidia from "./0001045810.json?raw";

/** The company files by the main ticker of each company. */
export const goldCompanyFiles: Readonly<Record<string, unknown>> = {
	AAPL: JSON.parse(apple),
	MSFT: JSON.parse(microsoft),
	GOOGL: JSON.parse(alphabet),
	AMZN: JSON.parse(amazon),
	META: JSON.parse(meta),
	NVDA: JSON.parse(nvidia),
};
