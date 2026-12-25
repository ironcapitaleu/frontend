/**
 * # Gold statement layouts
 *
 * `layouts.json` of schema version 1: the rows of the three statements for the
 * five industry templates.
 *
 * - Source: `gold/fixtures/layouts.json` in `ironcapitaleu/arkad`, commit
 *   `9c2d947d7d7b5b3a6700ebfc6c7a65fc4fca96df` of ironcapitaleu/arkad#1040.
 * - Copied on 2026-12-24 into the gold fixtures of the build, so a local build
 *   serves the same file that the tests read.
 *
 * The file enters as text and leaves `JSON.parse` as `unknown`, as it does
 * from a fetch.
 */
import { parseStatementLayouts } from "../../../lib/company/parseStatementLayouts";
import layouts from "../../../../scripts/gold-files/fixtures/layouts.json?raw";

/** The parsed `layouts.json`. */
export const goldStatementLayouts: unknown = JSON.parse(layouts);

/** The layouts of `layouts.json` in the types of the app. */
export const statementLayouts = parseStatementLayouts(goldStatementLayouts);
