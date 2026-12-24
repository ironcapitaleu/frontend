import { useEffect, useState } from "react";

import type { SavedItemsGateway } from "../lib/savedItems/gateway";

/** What is known about one company of one account. */
interface Known {
	gateway: SavedItemsGateway;
	cik: string;
	saved: boolean;
	changing: boolean;
}

/**
 * Tells whether the account saved the company `cik`, and saves or removes that
 * company. Pass the same gateway object on every render, because a new one starts
 * a new load.
 *
 * `pending` is `true` during the first load and during a change. If the load
 * fails, the company counts as not saved, because a second save does no harm.
 *
 * `change` saves or removes the company and resolves whether that worked. After
 * a failure, `saved` keeps its value. While `pending` is `true`, `change` sends
 * no request and resolves `false`.
 *
 * The hook ignores a load that answers after the unmount, or after
 * `gateway` or `cik` changed.
 */
export function useSavedCompany(gateway: SavedItemsGateway, cik: string) {
	const [held, setHeld] = useState<Known | null>(null);
	const isCurrent = (known: Known | null) =>
		known?.gateway === gateway && known.cik === cik;
	const known = isCurrent(held) ? held : null;

	useEffect(() => {
		let ignored = false;
		const hold = (saved: boolean) => {
			if (!ignored) setHeld({ gateway, cik, saved, changing: false });
		};
		gateway.listCompanies().then(
			(companies) => hold(companies.some((company) => company.cik === cik)),
			() => hold(false),
		);
		return () => {
			ignored = true;
		};
	}, [gateway, cik]);

	const change = async (saved: boolean): Promise<boolean> => {
		// An older list or an earlier change can answer last and hide this change.
		if (known === null || known.changing) return false;
		// The answer can arrive when the hook already serves another company.
		const update = (part: Partial<Known>) =>
			setHeld((latest) =>
				latest !== null && isCurrent(latest) ? { ...latest, ...part } : latest,
			);
		update({ changing: true });
		try {
			await (saved ? gateway.saveCompany(cik) : gateway.removeCompany(cik));
			update({ saved, changing: false });
			return true;
		} catch {
			update({ changing: false });
			return false;
		}
	};

	return {
		saved: known?.saved ?? false,
		pending: known === null || known.changing,
		change,
	};
}
