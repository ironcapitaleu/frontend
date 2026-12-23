import { renderHook, waitFor } from "@testing-library/react";
import { act, createElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { CompanySourceProvider } from "../contexts/CompanySourceContext";
import { PageTravelContext } from "../contexts/PageTravelContext";
import type { CompanyListSource } from "../lib/company/source";
import { alwaysLoadedCompanyListSource } from "../test/fixtures/company/always-loaded";
import { failingOnceCompanyListSource } from "../test/fixtures/company/failing-once";
import { useCompanyList } from "./useCompanyList";

function renderCompanyList(list: CompanyListSource) {
	return renderHook(() => useCompanyList(), {
		wrapper: ({ children }: { children: ReactNode }) =>
			createElement(CompanySourceProvider, { list, children }),
	});
}

/** Waits until the load has settled. */
async function settled(hook: { current: { state: { status: string } } }) {
	await waitFor(() => {
		if (hook.current.state.status === "loading") throw new Error("loading");
	});
}

/** The world of a page while the mark travels: no wait ends. */
const TRAVELING = {
	isTraveling: true,
	whenStill: () => new Promise<void>(() => {}),
};

describe("useCompanyList", () => {
	it("should be loading when the source has not answered", () => {
		const list: CompanyListSource = { list: () => new Promise(() => {}) };

		const expectedResult = "loading";

		const result = renderCompanyList(list).result.current.state.status;

		expect(result).toBe(expectedResult);
	});

	it("should list six companies when the source serves the fixtures", async () => {
		const { result: hook } = renderCompanyList(alwaysLoadedCompanyListSource());

		const expectedResult = 6;

		await settled(hook);
		const { state } = hook.current;
		const result = state.status === "loaded" ? state.listings.length : 0;

		expect(result).toBe(expectedResult);
	});

	it("should load again when retry is called after a failure", async () => {
		const { result: hook } = renderCompanyList(failingOnceCompanyListSource());
		await settled(hook);

		const expectedResult = "loaded";

		act(() => hook.current.retry());
		await settled(hook);
		const result = hook.current.state.status;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["wait for the travel", true, "loading"],
		["load at once", false, "loaded"],
	])(
		"should %s when the source answers during a travel and afterTravel is %s",
		async (_, afterTravel, expectedResult) => {
			const { result: hook } = renderHook(() => useCompanyList(afterTravel), {
				wrapper: ({ children }: { children: ReactNode }) =>
					createElement(
						PageTravelContext,
						{ value: TRAVELING },
						createElement(CompanySourceProvider, {
							list: alwaysLoadedCompanyListSource(),
							children,
						}),
					),
			});

			await act(async () => {
				await new Promise((resolve) => setTimeout(resolve, 0));
			});
			const result = hook.current.state.status;

			expect(result).toBe(expectedResult);
		},
	);
});
