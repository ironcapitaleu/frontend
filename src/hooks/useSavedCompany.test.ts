import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type {
	SavedCompany,
	SavedItemsGateway,
} from "../lib/savedItems/gateway";
import { alwaysFailingSavedItems } from "../test/fixtures/savedItems/always-failing";
import { inMemorySavedItems } from "../test/fixtures/savedItems/in-memory";
import { useSavedCompany } from "./useSavedCompany";

const APPLE = "0000320193";
const NIKE = "0000320187";
const savedApple = { cik: APPLE, savedAt: new Date("2026-12-01") };
const savedNike = { cik: NIKE, savedAt: new Date("2026-12-02") };

/** Tells whether the account behind `gateway` holds Apple. */
const holdsApple = async (gateway: SavedItemsGateway) =>
	(await gateway.listCompanies()).some(({ cik }) => cik === APPLE);

/** Renders the hook and waits for the first load. */
async function renderLoaded(gateway: SavedItemsGateway) {
	const view = renderHook(({ cik }) => useSavedCompany(gateway, cik), {
		initialProps: { cik: APPLE },
	});
	await act(async () => {});
	return view;
}

describe("useSavedCompany", () => {
	it("should be pending when the first load runs", async () => {
		const gateway = inMemorySavedItems();

		const expectedResult = true;

		const { result: hook } = renderHook(() => useSavedCompany(gateway, APPLE));
		const result = hook.current.pending;
		await act(async () => {});

		expect(result).toBe(expectedResult);
	});

	it.each([
		[
			"the list holds the company",
			inMemorySavedItems([savedNike, savedApple]),
			true,
		],
		["the list misses the company", inMemorySavedItems([savedNike]), false],
		["the load fails", alwaysFailingSavedItems(), false],
	])(
		"should tell whether the company is saved when %s",
		async (_, gateway, saved) => {
			const expectedResult = { saved, pending: false };

			const { result: hook } = await renderLoaded(gateway);
			const result = hook.current;

			expect(result).toMatchObject(expectedResult);
		},
	);

	it.each([
		["saved", [], true],
		["removed", [savedApple], false],
	])(
		"should hold and store the new state when the company is %s",
		async (_, companies, saved) => {
			const gateway = inMemorySavedItems(companies);
			const { result: hook } = await renderLoaded(gateway);

			const expectedResult = { saved, pending: false, stored: saved };

			await act(async () => {
				await hook.current.change(saved);
			});
			const result = { ...hook.current, stored: await holdsApple(gateway) };

			expect(result).toMatchObject(expectedResult);
		},
	);

	it("should be pending when a change runs", async () => {
		const { result: hook } = await renderLoaded({
			...inMemorySavedItems(),
			saveCompany: () => new Promise(() => {}),
		});

		const expectedResult = true;

		act(() => {
			hook.current.change(true);
		});
		const result = hook.current.pending;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["works", inMemorySavedItems(), true],
		["fails", alwaysFailingSavedItems(), false],
	])(
		"should resolve whether the change worked when it %s",
		async (_, gateway, expectedResult) => {
			const { result: hook } = await renderLoaded(gateway);

			const result = await act(() => hook.current.change(true));

			expect(result).toBe(expectedResult);
		},
	);

	it("should refuse a change when the first load still runs", async () => {
		const gateway = inMemorySavedItems();
		const { result: hook } = renderHook(() => useSavedCompany(gateway, APPLE));

		const expectedResult = { worked: false, stored: false };

		const worked = await act(() => hook.current.change(true));
		const result = { worked, stored: await holdsApple(gateway) };

		expect(result).toEqual(expectedResult);
	});

	it("should refuse a second change when the first one still runs", async () => {
		const gateway: SavedItemsGateway = {
			...inMemorySavedItems([savedApple]),
			saveCompany: () => new Promise(() => {}),
		};
		const { result: hook } = await renderLoaded(gateway);
		act(() => {
			hook.current.change(true);
		});

		const expectedResult = { worked: false, stored: true };

		const worked = await act(() => hook.current.change(false));
		const result = { worked, stored: await holdsApple(gateway) };

		expect(result).toEqual(expectedResult);
	});

	it("should keep the state when a change fails", async () => {
		const { result: hook } = await renderLoaded({
			...alwaysFailingSavedItems(),
			listCompanies: async () => [savedApple],
		});

		const expectedResult = { saved: true, pending: false };

		await act(async () => {
			await hook.current.change(false);
		});
		const result = hook.current;

		expect(result).toMatchObject(expectedResult);
	});

	it("should keep the state of the company when the load of the previous one answers late", async () => {
		const answers: ((companies: SavedCompany[]) => void)[] = [];
		const { result: hook, rerender } = await renderLoaded({
			...inMemorySavedItems(),
			listCompanies: () =>
				new Promise((resolve) => {
					answers.push(resolve);
				}),
		});
		rerender({ cik: NIKE });
		await act(async () => answers[1]([savedNike]));

		const expectedResult = { saved: true, pending: false };

		await act(async () => answers[0]([]));
		const result = hook.current;

		expect(result).toMatchObject(expectedResult);
	});

	it("should drop the state of the old gateway when the load of the new one still runs", async () => {
		const { result: hook, rerender } = renderHook(
			({ gateway }) => useSavedCompany(gateway, APPLE),
			{ initialProps: { gateway: inMemorySavedItems([savedApple]) } },
		);
		await act(async () => {});

		const expectedResult = { saved: false, pending: true };

		rerender({
			gateway: {
				...inMemorySavedItems(),
				listCompanies: () => new Promise(() => {}),
			},
		});
		const result = hook.current;

		expect(result).toMatchObject(expectedResult);
	});

	it("should not mark the next company as saved when the change of the previous one answers late", async () => {
		let answer = () => {};
		const { result: hook, rerender } = await renderLoaded({
			...inMemorySavedItems(),
			saveCompany: () =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		});
		act(() => {
			hook.current.change(true);
		});
		rerender({ cik: NIKE });
		await act(async () => {});

		const expectedResult = { saved: false, pending: false };

		await act(async () => answer());
		const result = hook.current;

		expect(result).toMatchObject(expectedResult);
	});
});
