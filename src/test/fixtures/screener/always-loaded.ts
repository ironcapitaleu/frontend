import { parseScreenerFile } from "../../../lib/screener/fileScreenerSource";
import type { ScreenerSource } from "../../../lib/screener/source";
import screenerFile from "./screener.json";

/**
 * A {@link ScreenerSource} fake that loads the six companies of
 * `screener.json` in this folder. That file is `gold/fixtures/screener.json`
 * of `arkad` at commit `cf579dcda8784acea4c3dfeebb588d00c8979c67`, schema
 * version 2. Use it to arrange the loaded state.
 */
export function alwaysLoadedScreenerSource(): ScreenerSource {
	return { load: async () => parseScreenerFile(screenerFile) };
}
