import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { CompanySourceProvider } from "../contexts/CompanySourceContext";
import { FailedCompanyRequest } from "../lib/company/errors";
import type { CompanySource } from "../lib/company/source";
import { alwaysFailingCompanySource } from "../test/fixtures/company/always-failing";
import { alwaysLoadedCompanySource } from "../test/fixtures/company/always-loaded";
import {
	type CompanyListingsState,
	useCompanyListings,
} from "./useCompanyListings";

/** Renders `useCompanyListings` inside a `CompanySourceProvider` that holds `source`. */
function renderListings(source: CompanySource, requested = true) {
	const wrapper = ({ children }: { children: ReactNode }) =>
		createElement(CompanySourceProvider, { source, children });
	return renderHook(
		({ requested: current }: { requested: boolean }) =>
			useCompanyListings(current),
		{ wrapper, initialProps: { requested } },
	);
}

async function settled(hook: { current: { state: CompanyListingsState } }) {
	await waitFor(() => {
		if (hook.current.state.status === "loading") throw new Error("loading");
	});
}

/** A source that counts the calls of `listCompanies` and serves the fixtures. */
function countingSource(): { source: CompanySource; calls: () => number } {
	const loaded = alwaysLoadedCompanySource();
	let calls = 0;
	return {
		source: {
			...loaded,
			listCompanies: () => {
				calls += 1;
				return loaded.listCompanies();
			},
		},
		calls: () => calls,
	};
}

describe("useCompanyListings", () => {
	it("should return the idle state when the list is not requested", () => {
		const { result: hook } = renderListings(alwaysLoadedCompanySource(), false);

		const expectedResult = { status: "idle" };

		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should not ask the source when the list is not requested", () => {
		const { source, calls } = countingSource();
		renderListings(source, false);

		const expectedResult = 0;

		const result = calls();

		expect(result).toBe(expectedResult);
	});

	it("should return the loading state when the source has not answered yet", () => {
		const source: CompanySource = {
			load: () => new Promise<never>(() => {}),
			listCompanies: () => new Promise<never>(() => {}),
		};
		const { result: hook } = renderListings(source);

		const expectedResult = { status: "loading" };

		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should return the six fixture companies when the source answers", async () => {
		const { result: hook } = renderListings(alwaysLoadedCompanySource());
		await settled(hook);

		const expectedResult = 6;

		const result =
			hook.current.state.status === "loaded"
				? hook.current.state.listings.length
				: null;

		expect(result).toBe(expectedResult);
	});

	it("should start the load when the request turns on after the first render", async () => {
		const { result: hook, rerender } = renderListings(
			alwaysLoadedCompanySource(),
			false,
		);
		rerender({ requested: true });
		await settled(hook);

		const expectedResult = "loaded";

		const result = hook.current.state.status;

		expect(result).toBe(expectedResult);
	});

	it("should return the failed state with the error when the source rejects", async () => {
		const { result: hook } = renderListings(alwaysFailingCompanySource());
		await settled(hook);

		const expectedResult = {
			status: "failed",
			error: new FailedCompanyRequest(),
		};

		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should return the failed state when the source throws instead of rejecting", async () => {
		const error = new TypeError("Cannot read the list");
		const source: CompanySource = {
			...alwaysLoadedCompanySource(),
			listCompanies: () => {
				throw error;
			},
		};
		const { result: hook } = renderListings(source);
		await settled(hook);

		const expectedResult = { status: "failed", error };

		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should load the list again when retry is called after a failure", async () => {
		let calls = 0;
		const loaded = alwaysLoadedCompanySource();
		const source: CompanySource = {
			...loaded,
			listCompanies: () => {
				calls += 1;
				return calls === 1
					? Promise.reject(new FailedCompanyRequest())
					: loaded.listCompanies();
			},
		};
		const { result: hook } = renderListings(source);
		await settled(hook);
		act(() => hook.current.retry());
		await settled(hook);

		const expectedResult = "loaded";

		const result = hook.current.state.status;

		expect(result).toBe(expectedResult);
	});
});
