import { useEffect, useState } from "react";

import { useCompanySource } from "../contexts/CompanySourceContext";
import type { CompanySource } from "../lib/company/source";
import { Ticker } from "../lib/domain/ticker";

/** A symbol whose company file loaded, with the source that loaded it. */
interface Listed {
	readonly source: CompanySource;
	readonly symbol: string;
}

/**
 * Tells whether `/companies/:symbol` shows a company for `symbol`: whether
 * the source of the nearest `CompanySourceProvider` loads its company file.
 * The file adapter loads a file only for a ticker that `companies.json`
 * lists. The screener preview asks it, so the preview never links to a
 * missing page.
 *
 * It returns `false` for `null`, for a symbol that `Ticker.parse` rejects,
 * while the source has not answered, and when the load fails.
 *
 * @throws Error when used outside a `CompanySourceProvider`.
 */
export function useHasCompanyPage(symbol: string | null): boolean {
	const source = useCompanySource();
	const [listed, setListed] = useState<Listed | null>(null);

	useEffect(() => {
		if (symbol === null || !Ticker.isValid(symbol)) {
			return;
		}
		let current = true;
		// Deviation from `async`/`await`: an effect callback cannot be `async`.
		// A failed load means no page, so the rejection handler does nothing.
		source.load(Ticker.parse(symbol)).then(
			() => {
				if (current) setListed({ source, symbol });
			},
			() => {},
		);
		return () => {
			current = false;
		};
	}, [source, symbol]);

	return listed?.source === source && listed.symbol === symbol;
}
