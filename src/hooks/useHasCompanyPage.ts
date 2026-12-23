import { useEffect, useRef, useState } from "react";

import { useCompanySource } from "../contexts/CompanySourceContext";
import type { CompanySource } from "../lib/company/source";
import { Ticker } from "../lib/domain/ticker";

/** How long a reader who steps fast rests on a symbol before the hook asks for it, in ms. */
const REST_MS = 200;

/** The answer for one symbol, with the source that gave it. */
interface Answer {
	readonly source: CompanySource;
	readonly symbol: string;
	readonly hasPage: boolean;
}

/**
 * Tells whether `/companies/:symbol` shows a company for `symbol`: whether
 * the source of the nearest `CompanySourceProvider` loads its company file.
 * The file adapter loads a file only for a ticker that `companies.json`
 * lists. The screener preview asks it, so the preview never links to a
 * missing page.
 *
 * It returns `null` while the source has not answered. It returns `false`
 * for `null`, for a symbol that `Ticker.parse` rejects, and when the load
 * fails or the source throws.
 *
 * The answer costs a full load: the adapter fetches and parses the whole
 * company file of the symbol, about 85 KB for a gold fixture, once for each
 * symbol the preview shows. The company page then loads the same file again.
 *
 * The hook asks at once for a symbol. If the symbol changes again within
 * {@link REST_MS}, the hook asks only for the one that stays, so a reader who
 * steps fast through many companies starts no load for each of them.
 *
 * @throws Error when used outside a `CompanySourceProvider`.
 */
export function useHasCompanyPage(symbol: string | null): boolean | null {
	const source = useCompanySource();
	const [answer, setAnswer] = useState<Answer | null>(null);
	const changedAt = useRef(Number.NEGATIVE_INFINITY);
	const valid = symbol !== null && Ticker.tryParse(symbol) !== null;

	useEffect(() => {
		if (symbol === null || !valid) {
			return;
		}
		let current = true;
		const finish = (hasPage: boolean) => {
			if (current) setAnswer({ source, symbol, hasPage });
		};
		// Deviation from `async`/`await`: an effect callback cannot be `async`.
		const ask = () => {
			try {
				source.load(Ticker.parse(symbol)).then(
					() => finish(true),
					() => finish(false),
				);
			} catch {
				// A source that throws instead of rejecting is an adapter defect. The
				// hook answers `false` and keeps the error inside the effect.
				finish(false);
			}
		};
		const now = performance.now();
		const isFastStep = now - changedAt.current < REST_MS;
		changedAt.current = now;
		const timer = isFastStep ? setTimeout(ask, REST_MS) : undefined;
		if (!isFastStep) ask();
		return () => {
			current = false;
			clearTimeout(timer);
		};
	}, [source, symbol, valid]);

	if (!valid) {
		return false;
	}
	return answer?.source === source && answer.symbol === symbol
		? answer.hasPage
		: null;
}
