import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ItemName } from "../lib/domain/itemName";
import type { SavedItemsGateway, SavedScreen } from "../lib/savedItems/gateway";
import { alwaysFailingSavedItems } from "../test/fixtures/savedItems/always-failing";
import { inMemorySavedItems } from "../test/fixtures/savedItems/in-memory";
import { fakeScreenSettings } from "../test/fixtures/savedItems/settings";
import { useSavedScreens } from "./useSavedScreens";

const screenOf = (id: string, savedAt: string): SavedScreen => ({
	id,
	name: `Screen ${id}`,
	settings: fakeScreenSettings,
	savedAt: new Date(savedAt),
});
const growing = screenOf("a", "2026-12-03");
const cheap = screenOf("b", "2026-12-02");
const large = screenOf("c", "2026-12-01");

const newName = ItemName.parse("Growing and profitable");

/** Renders the hook and waits for the first load. */
async function renderLoaded(first: SavedItemsGateway) {
	const view = renderHook(({ gateway }) => useSavedScreens(gateway), {
		initialProps: { gateway: first },
	});
	await act(async () => {});
	return view;
}

/** What the hook shows and what the account holds. */
const held = async (
	{ state }: ReturnType<typeof useSavedScreens>,
	gateway: SavedItemsGateway,
) => ({
	shown: state.status === "ready" ? state.items : null,
	stored: await gateway.listScreens(),
});

describe("useSavedScreens", () => {
	it("should hold the screens when the load works", async () => {
		const expectedResult = {
			status: "ready",
			items: [growing, cheap],
			removing: new Set(),
		};

		const { result: hook } = await renderLoaded(
			inMemorySavedItems([], [growing, cheap]),
		);
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should drop the screen from the list and the account when it is removed", async () => {
		const gateway = inMemorySavedItems([], [growing, cheap]);
		const { result: hook } = await renderLoaded(gateway);

		const expectedResult = { shown: [cheap], stored: [cheap] };

		await act(() => hook.current.remove(growing));
		const result = await held(hook.current, gateway);

		expect(result).toEqual(expectedResult);
	});

	it("should put the screen back in its place when it is restored", async () => {
		const gateway = inMemorySavedItems([], [growing, cheap, large]);
		const { result: hook } = await renderLoaded(gateway);
		await act(() => hook.current.remove(cheap));

		const expectedResult = [growing, cheap, large];

		await act(() => hook.current.restore(cheap));
		const { shown: result } = await held(hook.current, gateway);

		expect(result).toEqual(expectedResult);
	});

	it("should save the same ID, name, and settings when a screen is restored", async () => {
		const gateway = inMemorySavedItems([], [growing]);
		const { result: hook } = await renderLoaded(gateway);
		await act(() => hook.current.remove(growing));

		const { savedAt: _, ...saved } = growing;
		const expectedResult = [saved];

		await act(() => hook.current.restore(growing));
		const { stored: result } = await held(hook.current, gateway);

		expect(result).toMatchObject(expectedResult);
	});

	it("should resolve false when the restored screen has no settings", async () => {
		const { result: hook } = await renderLoaded(inMemorySavedItems());

		const expectedResult = false;

		const result = await act(() =>
			hook.current.restore({ ...growing, settings: null }),
		);

		expect(result).toBe(expectedResult);
	});

	it("should change the name in the list and the account when the rename works", async () => {
		const gateway = inMemorySavedItems([], [growing, cheap]);
		const { result: hook } = await renderLoaded(gateway);

		const renamed = { ...cheap, name: newName.value };
		const expectedResult = {
			ended: "renamed",
			shown: [growing, renamed],
			stored: [growing, renamed],
		};

		const ended = await act(() => hook.current.rename(cheap, newName));
		const result = { ended, ...(await held(hook.current, gateway)) };

		expect(result).toEqual(expectedResult);
	});

	it("should drop the screen from the list when the rename finds it gone", async () => {
		const gateway = inMemorySavedItems([], [growing, cheap]);
		const { result: hook } = await renderLoaded(gateway);
		await gateway.removeScreen(cheap.id);

		const expectedResult = { ended: "gone", shown: [growing] };

		const ended = await act(() => hook.current.rename(cheap, newName));
		const { shown } = await held(hook.current, gateway);
		const result = { ended, shown };

		expect(result).toEqual(expectedResult);
	});

	it("should keep the name when the request of the rename fails", async () => {
		const gateway: SavedItemsGateway = {
			...alwaysFailingSavedItems(),
			listScreens: async () => [growing],
		};
		const { result: hook } = await renderLoaded(gateway);

		const expectedResult = { ended: "failed", shown: [growing] };

		const ended = await act(() => hook.current.rename(growing, newName));
		const { shown } = await held(hook.current, gateway);
		const result = { ended, shown };

		expect(result).toEqual(expectedResult);
	});

	it("should keep the list of the new gateway when a rename of the old one answers late", async () => {
		let answer = () => {};
		const { result: hook, rerender } = await renderLoaded({
			...inMemorySavedItems([], [growing]),
			renameScreen: () =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		});
		act(() => {
			hook.current.rename(growing, newName);
		});
		const second = inMemorySavedItems([], [growing]);
		rerender({ gateway: second });
		await act(async () => {});

		const expectedResult = [growing];

		await act(async () => answer());
		const { shown: result } = await held(hook.current, second);

		expect(result).toEqual(expectedResult);
	});
});
