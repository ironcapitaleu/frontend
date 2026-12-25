import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type {
	SavedCompany,
	SavedItemsGateway,
} from "../lib/savedItems/gateway";
import { alwaysFailingSavedItems } from "../test/fixtures/savedItems/always-failing";
import { inMemorySavedItems } from "../test/fixtures/savedItems/in-memory";
import { useSavedCompanies } from "./useSavedCompanies";

const apple = { cik: "0000320193", savedAt: new Date("2026-12-01") };
const nike = { cik: "0000320187", savedAt: new Date("2026-12-02") };

const NONE = new Set<string>();

/** The list works, and each change fails. */
const failingChanges = (): SavedItemsGateway => ({
	...alwaysFailingSavedItems(),
	listCompanies: async () => [nike, apple],
});

/** A call that throws instead of rejecting. */
const throwing = (): never => {
	throw new TypeError("Cannot read the answer");
};

/** Renders the hook and waits for the first load. */
async function renderLoaded(first: SavedItemsGateway) {
	const view = renderHook(({ gateway }) => useSavedCompanies(gateway), {
		initialProps: { gateway: first },
	});
	await act(async () => {});
	return view;
}

describe("useSavedCompanies", () => {
	it("should be loading when the first load runs", async () => {
		const gateway = inMemorySavedItems([apple]);

		const expectedResult = { status: "loading" };

		const { result: hook } = renderHook(() => useSavedCompanies(gateway));
		const result = hook.current.state;
		await act(async () => {});

		expect(result).toEqual(expectedResult);
	});

	it.each([
		[
			"ready with the companies",
			"works",
			inMemorySavedItems([nike, apple]),
			{ status: "ready", items: [nike, apple], removing: NONE },
		],
		["failed", "fails", alwaysFailingSavedItems(), { status: "failed" }],
		[
			"failed",
			"throws instead of rejecting",
			{ ...alwaysFailingSavedItems(), listCompanies: throwing },
			{ status: "failed" },
		],
	])(
		"should be %s when the load %s",
		async (_, __, gateway, expectedResult) => {
			const { result: hook } = await renderLoaded(gateway);
			const result = hook.current.state;

			expect(result).toEqual(expectedResult);
		},
	);

	it("should load the companies when a retry follows a failure", async () => {
		let calls = 0;
		const { result: hook } = await renderLoaded({
			...inMemorySavedItems(),
			listCompanies: async () => {
				calls += 1;
				if (calls === 1) throw new Error("offline");
				return [apple];
			},
		});

		const expectedResult = { status: "ready", items: [apple] };

		await act(async () => hook.current.retry());
		const result = hook.current.state;

		expect(result).toMatchObject(expectedResult);
	});

	it("should be loading when a retry runs after a failure", async () => {
		const { result: hook } = await renderLoaded(alwaysFailingSavedItems());

		const expectedResult = { status: "loading" };

		act(() => hook.current.retry());
		const result = hook.current.state;
		await act(async () => {});

		expect(result).toEqual(expectedResult);
	});

	it("should drop the company from the list and the account when it is removed", async () => {
		const gateway = inMemorySavedItems([nike, apple]);
		const { result: hook } = await renderLoaded(gateway);

		const expectedResult = {
			worked: true,
			state: { status: "ready", items: [apple], removing: NONE },
			stored: [apple],
		};

		const worked = await act(() => hook.current.remove(nike));
		const result = {
			worked,
			state: hook.current.state,
			stored: await gateway.listCompanies(),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should name each company whose removal runs when two run at once", async () => {
		const { result: hook } = await renderLoaded({
			...inMemorySavedItems([nike, apple]),
			removeCompany: () => new Promise(() => {}),
		});

		const expectedResult = {
			status: "ready",
			items: [nike, apple],
			removing: new Set([nike.cik, apple.cik]),
		};

		act(() => {
			hook.current.remove(nike);
			hook.current.remove(apple);
		});
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should still name a removal that runs when another one ends", async () => {
		const { result: hook } = await renderLoaded({
			...inMemorySavedItems([nike, apple]),
			removeCompany: (cik) =>
				cik === nike.cik ? Promise.resolve() : new Promise(() => {}),
		});
		act(() => {
			hook.current.remove(apple);
		});

		const expectedResult = {
			status: "ready",
			items: [apple],
			removing: new Set([apple.cik]),
		};

		await act(() => hook.current.remove(nike));
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it.each(["remove", "restore"] as const)(
		"should keep the list when the call of %s fails",
		async (change) => {
			const { result: hook } = await renderLoaded(failingChanges());

			const expectedResult = {
				worked: false,
				state: { status: "ready", items: [nike, apple], removing: NONE },
			};

			const worked = await act(() => hook.current[change](nike));
			const result = { worked, state: hook.current.state };

			expect(result).toEqual(expectedResult);
		},
	);

	it("should hold a removed company once with its first date when it is restored twice", async () => {
		const gateway = inMemorySavedItems([nike, apple]);
		const { result: hook } = await renderLoaded(gateway);
		await act(() => hook.current.remove(nike));

		const expectedResult = {
			items: [nike, apple],
			stored: [nike.cik, apple.cik],
		};

		await act(async () => {
			await Promise.all([
				hook.current.restore(nike),
				hook.current.restore(nike),
			]);
		});
		const { state } = hook.current;
		const result = {
			items: state.status === "ready" ? state.items : null,
			stored: (await gateway.listCompanies()).map(({ cik }) => cik),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should drop the old list when the load of a new gateway still runs", async () => {
		const { result: hook, rerender } = await renderLoaded(
			inMemorySavedItems([apple]),
		);

		const expectedResult = { status: "loading" };

		rerender({
			gateway: {
				...inMemorySavedItems(),
				listCompanies: () => new Promise(() => {}),
			},
		});
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the list of the new gateway when the load of the old one answers late", async () => {
		let answer = (_: SavedCompany[]) => {};
		const { result: hook, rerender } = await renderLoaded({
			...inMemorySavedItems(),
			listCompanies: () =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		});
		rerender({ gateway: inMemorySavedItems([nike]) });
		await act(async () => {});

		const expectedResult = { status: "ready", items: [nike] };

		await act(async () => answer([apple]));
		const result = hook.current.state;

		expect(result).toMatchObject(expectedResult);
	});

	it("should keep the list of the new gateway when a removal of the old one answers late", async () => {
		let answer = () => {};
		const { result: hook, rerender } = await renderLoaded({
			...inMemorySavedItems([apple]),
			removeCompany: () =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		});
		act(() => {
			hook.current.remove(apple);
		});
		rerender({ gateway: inMemorySavedItems([nike, apple]) });
		await act(async () => {});

		const expectedResult = [nike, apple];

		await act(async () => answer());
		const { state } = hook.current;
		const result = state.status === "ready" ? state.items : null;

		expect(result).toEqual(expectedResult);
	});
});
