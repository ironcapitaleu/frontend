import { renderHook, waitFor } from "@testing-library/react";
import { act, createElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { CompanySourceProvider } from "../contexts/CompanySourceContext";
import type { CompanyListSource } from "../lib/company/source";
import { alwaysFailingCompanyListSource } from "../test/fixtures/company/always-failing";
import { alwaysLoadedCompanyListSource } from "../test/fixtures/company/always-loaded";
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

/** A list source that fails on its first call and lists the fixtures after it. */
function failingOnceListSource(): CompanyListSource {
	const failing = alwaysFailingCompanyListSource();
	const loaded = alwaysLoadedCompanyListSource();
	let calls = 0;
	return {
		list: () => {
			calls += 1;
			return calls === 1 ? failing.list() : loaded.list();
		},
	};
}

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
		const { result: hook } = renderCompanyList(failingOnceListSource());
		await settled(hook);

		const expectedResult = "loaded";

		act(() => hook.current.retry());
		await settled(hook);
		const result = hook.current.state.status;

		expect(result).toBe(expectedResult);
	});
});
