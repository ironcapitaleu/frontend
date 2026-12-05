import { parseScreenerFile } from "../../../lib/screener/fileScreenerSource";
import type { ScreenerSource } from "../../../lib/screener/source";
import screenerFile from "./screener.json";

/**
 * A {@link ScreenerSource} fake that loads the six companies of
 * `screener.json` in this folder. That file is `gold/fixtures/screener.json`
 * of `arkad` at commit `1ebaa7489c04748e219239e43f66961828794efe`, schema
 * version 1. Use it to arrange the loaded state.
 */
export function alwaysLoadedScreenerSource(): ScreenerSource {
	return { load: async () => parseScreenerFile(screenerFile) };
}
