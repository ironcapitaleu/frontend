import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { SavedItemsGateway } from "../lib/savedItems/gateway";
import { alwaysFailingSavedItems } from "../test/fixtures/savedItems/always-failing";
import { inMemorySavedItems } from "../test/fixtures/savedItems/in-memory";
import { useSavedCompany } from "./useSavedCompany";

const APPLE = "0000320193";
const NIKE = "0000320187";
const savedApple = { cik: APPLE, savedAt: new Date("2026-12-01") };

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
		["the list holds the company", inMemorySavedItems([savedApple]), true],
		["the list misses the company", inMemorySavedItems(), false],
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
		"should hold the new state when the company is %s",
		async (_, companies, saved) => {
			const { result: hook } = await renderLoaded(
				inMemorySavedItems(companies),
			);

			const expectedResult = { saved, pending: false };

			await act(async () => {
				await hook.current.change(saved);
			});
			const result = hook.current;

			expect(result).toMatchObject(expectedResult);
		},
	);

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

	it("should not mark the next company as saved when the change of the last one answers late", async () => {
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
