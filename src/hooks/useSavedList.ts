import { useCallback } from "react";

import type { SavedItemsGateway } from "../lib/savedItems/gateway";
import { useLoad } from "./useLoad";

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
	const load = useCallback(async (): Promise<SavedListState<Item>> => {
		try {
			const items = await calls.list(gateway);
			return { status: "ready", items, removing: new Set() };
		} catch {
			return { status: "failed" };
		}
	}, [gateway, calls]);

	const { state, retry, update: updateState } = useLoad(load);

	const change = (next: (ready: Ready<Item>) => Partial<Ready<Item>>) =>
		updateState((latest) =>
			latest.status === "ready" ? { ...latest, ...next(latest) } : latest,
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

	return { state: state ?? LOADING, retry, remove, restore, update };
}

const newestFirst = <Item extends { readonly savedAt: Date }>(
	items: readonly Item[],
) => [...items].sort((a, b) => b.savedAt.getTime() - a.savedAt.getTime());

const succeeds = (request: Promise<void>): Promise<boolean> =>
	request.then(
		() => true,
		() => false,
	);
