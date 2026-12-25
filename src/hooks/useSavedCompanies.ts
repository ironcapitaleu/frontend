import { useCallback, useEffect, useState } from "react";

import type {
	SavedCompany,
	SavedItemsGateway,
} from "../lib/savedItems/gateway";

/** What is known about the saved companies of the account. */
export type SavedCompaniesState =
	| { readonly status: "loading" }
	| { readonly status: "failed" }
	| {
			readonly status: "ready";
			/** The saved companies. A restored company is the last one. */
			readonly companies: readonly SavedCompany[];
			/** The CIK of each company whose removal runs. */
			readonly removing: ReadonlySet<string>;
	  };

/** The state of one load, with the gateway and the attempt that started it. */
interface Held {
	readonly gateway: SavedItemsGateway;
	readonly attempt: number;
	readonly state: SavedCompaniesState;
}

type Ready = Extract<SavedCompaniesState, { status: "ready" }>;

const LOADING: SavedCompaniesState = { status: "loading" };

/**
 * Loads the saved companies of the account, removes one, and restores it. Pass
 * the same gateway object on every render, because a new one drops the list and
 * starts a new load. `retry` loads the list again.
 *
 * `remove` and `restore` resolve whether the change worked. The list changes
 * after the answer, so a failure leaves it as it is. A restored company keeps
 * the date of its first save in this list. The backend gives it a new date.
 *
 * The hook ignores an answer that arrives after the unmount or for an old
 * gateway.
 */
export function useSavedCompanies(gateway: SavedItemsGateway) {
	const [attempt, setAttempt] = useState(0);
	const [held, setHeld] = useState<Held | null>(null);

	useEffect(() => {
		let ignored = false;
		const hold = (state: SavedCompaniesState) => {
			if (!ignored) setHeld({ gateway, attempt, state });
		};
		gateway.listCompanies().then(
			(companies) => hold({ status: "ready", companies, removing: new Set() }),
			() => hold({ status: "failed" }),
		);
		return () => {
			ignored = true;
		};
	}, [gateway, attempt]);

	const retry = useCallback(() => setAttempt((previous) => previous + 1), []);

	/** Changes the list, if it still belongs to the gateway of this call. */
	const update = (change: (ready: Ready) => Partial<Ready>) =>
		setHeld((latest) =>
			latest?.gateway === gateway && latest.state.status === "ready"
				? { ...latest, state: { ...latest.state, ...change(latest.state) } }
				: latest,
		);

	const remove = async ({ cik }: SavedCompany): Promise<boolean> => {
		update(({ removing }) => ({ removing: new Set([...removing, cik]) }));
		const worked = await succeeds(gateway.removeCompany(cik));
		update(({ companies, removing }) => ({
			companies: worked ? without(companies, cik) : companies,
			removing: new Set([...removing].filter((other) => other !== cik)),
		}));
		return worked;
	};

	const restore = async (company: SavedCompany): Promise<boolean> => {
		const worked = await succeeds(gateway.saveCompany(company.cik));
		if (worked) {
			update(({ companies }) => ({
				companies: [...without(companies, company.cik), company],
			}));
		}
		return worked;
	};

	const isCurrent = held?.gateway === gateway && held.attempt === attempt;
	return { state: isCurrent ? held.state : LOADING, retry, remove, restore };
}

const without = (companies: readonly SavedCompany[], cik: string) =>
	companies.filter((company) => company.cik !== cik);

const succeeds = (request: Promise<void>): Promise<boolean> =>
	request.then(
		() => true,
		() => false,
	);
