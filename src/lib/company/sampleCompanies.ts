import type { Ticker } from "../domain/ticker";
import { MERIDIAN_TICKER } from "./sample/masthead";

/**
 * Tells whether the sample adapter serves `ticker`. `sampleCompanyGateway`
 * asks it before it serves a section.
 */
export function servesTicker(ticker: Ticker): boolean {
	return ticker.equals(MERIDIAN_TICKER);
}
