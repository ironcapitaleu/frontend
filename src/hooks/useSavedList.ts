import { useCallback, useEffect, useState } from "react";

import type { SavedItemsGateway } from "../lib/savedItems/gateway";

/** What is known about the saved items of one kind. */
export type SavedListState<Item> =
	| { readonly status: "loading" }
	| { readonly status: "failed" }
	| {
			readonly status: "ready";
			/** The saved items, the newest save first. */
			readonly items: readonly Item[];
			/** The ID of each item whose removal runs. */
			readonly removing: ReadonlySet<string>;
	  };

type Ready<Item> = Extract<SavedListState<Item>, { status: "ready" }>;

/** The calls of the gateway for one kind of saved item. */
export interface SavedListCalls<Item> {
	idOf(item: Item): string;
	list(gateway: SavedItemsGateway): Promise<readonly Item[]>;
	save(gateway: SavedItemsGateway, item: Item): Promise<void>;
	remove(gateway: SavedItemsGateway, id: string): Promise<void>;
}

/** The state of one load, with the gateway and the attempt that started it. */
interface Held<Item> {
	readonly gateway: SavedItemsGateway;
	readonly attempt: number;
	readonly state: SavedListState<Item>;
}

const LOADING = { status: "loading" } as const;

/**
 * Loads the saved items of one kind, removes one, and restores it. Pass the same
 * `gateway` and `calls` on every render, because a new one starts a new load. A new
 * gateway also drops the list. `retry` loads the list again.
 *
 * `remove` and `restore` resolve whether the change worked. The list changes
 * after the answer, so a failure leaves it as it is. A restored item keeps the
 * date of its first save in this list. The backend gives it a new date, so the next
 * load lists it first.
 *
 * `update` changes the list without a request. An `update` from a render with an
 * old gateway does nothing.
 *
 * The hook ignores an answer that arrives after the unmount or for an old
 * gateway.
 */
export function useSavedList<Item extends { readonly savedAt: Date }>(
	gateway: SavedItemsGateway,
	calls: SavedListCalls<Item>,
) {
	const [attempt, setAttempt] = useState(0);
	const [held, setHeld] = useState<Held<Item> | null>(null);

	useEffect(() => {
		let ignored = false;
		const hold = (state: SavedListState<Item>) => {
			if (!ignored) setHeld({ gateway, attempt, state });
		};
		calls.list(gateway).then(
			(items) => hold({ status: "ready", items, removing: new Set() }),
			() => hold({ status: "failed" }),
		);
		return () => {
			ignored = true;
		};
	}, [gateway, calls, attempt]);

	const retry = useCallback(() => setAttempt((previous) => previous + 1), []);

	const change = (next: (ready: Ready<Item>) => Partial<Ready<Item>>) =>
		setHeld((latest) =>
			latest?.gateway === gateway && latest.state.status === "ready"
				? { ...latest, state: { ...latest.state, ...next(latest.state) } }
				: latest,
		);

	const update = (next: (items: readonly Item[]) => readonly Item[]) =>
		change(({ items }) => ({ items: next(items) }));

	const without = (items: readonly Item[], id: string) =>
		items.filter((item) => calls.idOf(item) !== id);

	const remove = async (item: Item): Promise<boolean> => {
		const id = calls.idOf(item);
		change(({ removing }) => ({ removing: new Set([...removing, id]) }));
		const worked = await succeeds(calls.remove(gateway, id));
		change(({ items, removing }) => ({
			items: worked ? without(items, id) : items,
			removing: new Set([...removing].filter((other) => other !== id)),
		}));
		return worked;
	};

	const restore = async (item: Item): Promise<boolean> => {
		const worked = await succeeds(calls.save(gateway, item));
		if (worked) {
			update((items) =>
				newestFirst([...without(items, calls.idOf(item)), item]),
			);
		}
		return worked;
	};

	const isCurrent = held?.gateway === gateway && held.attempt === attempt;
	const state: SavedListState<Item> = isCurrent ? held.state : LOADING;
	return { state, retry, remove, restore, update };
}

const newestFirst = <Item extends { readonly savedAt: Date }>(
	items: readonly Item[],
) => [...items].sort((a, b) => b.savedAt.getTime() - a.savedAt.getTime());

const succeeds = (request: Promise<void>): Promise<boolean> =>
	request.then(
		() => true,
		() => false,
	);
