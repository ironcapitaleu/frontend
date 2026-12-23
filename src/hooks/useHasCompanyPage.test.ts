import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { CompanySourceProvider } from "../contexts/CompanySourceContext";
import type { CompanySource } from "../lib/company/source";
import { alwaysFailingCompanySource } from "../test/fixtures/company/always-failing";
import { alwaysLoadedCompanySource } from "../test/fixtures/company/always-loaded";
import { alwaysMissingCompanySource } from "../test/fixtures/company/always-missing";
import { useHasCompanyPage } from "./useHasCompanyPage";

/** Renders `useHasCompanyPage` inside a `CompanySourceProvider` that holds `source`. */
function renderHasCompanyPage(source: CompanySource, symbol: string | null) {
	const wrapper = ({ children }: { children: ReactNode }) =>
		createElement(CompanySourceProvider, { source, children });
	return renderHook(
		({ symbol: current }: { symbol: string | null }) =>
			useHasCompanyPage(current),
		{ wrapper, initialProps: { symbol } },
	);
}

/** Wraps `source` so a test can wait until every load it started has settled. */
function watched(source: CompanySource): {
	source: CompanySource;
	settled: () => Promise<unknown>;
} {
	const loads: Promise<unknown>[] = [];
	return {
		source: {
			load: (ticker) => {
				const load = source.load(ticker);
				loads.push(load.catch(() => null));
				return load;
			},
		},
		settled: () => Promise.all(loads),
	};
}

describe("useHasCompanyPage", () => {
	it("should return true when the source loads the company file of the symbol", async () => {
		const { result: hook } = renderHasCompanyPage(
			alwaysLoadedCompanySource(),
			"AAPL",
		);

		const expectedResult = true;

		await waitFor(() => {
			if (hook.current === null) throw new Error("not answered yet");
		});
		const result = hook.current;

		expect(result).toBe(expectedResult);
	});

	it("should return null when the symbol changes after the source answered", async () => {
		const source: CompanySource = {
			load: (ticker) =>
				ticker.value === "AAPL"
					? alwaysLoadedCompanySource().load(ticker)
					: new Promise<never>(() => {}),
		};
		const { result: hook, rerender } = renderHasCompanyPage(source, "AAPL");
		await waitFor(() => {
			if (hook.current === null) throw new Error("not answered yet");
		});

		const expectedResult = null;

		rerender({ symbol: "MSFT" });
		const result = hook.current;

		expect(result).toBe(expectedResult);
	});

	it("should return null when the source has not answered yet", () => {
		const source: CompanySource = { load: () => new Promise<never>(() => {}) };
		const { result: hook } = renderHasCompanyPage(source, "AAPL");

		const expectedResult = null;

		const result = hook.current;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["companies.json does not list the ticker", alwaysMissingCompanySource()],
		["the company file does not load", alwaysFailingCompanySource()],
	])("should return false when %s", async (_, source) => {
		const loads = watched(source);
		const { result: hook } = renderHasCompanyPage(loads.source, "AAPL");

		const expectedResult = false;

		await act(loads.settled);
		const result = hook.current;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["the symbol is null", null],
		["the symbol is not a valid ticker", "AA..PL"],
	])("should start no load when %s", (_, symbol) => {
		const loads: string[] = [];
		const source: CompanySource = {
			load: async (ticker) => {
				loads.push(ticker.value);
				throw new Error("No load is expected");
			},
		};
		renderHasCompanyPage(source, symbol);

		const expectedResult: string[] = [];

		const result = loads;

		expect(result).toEqual(expectedResult);
	});

	it("should return false when the source throws instead of rejecting", async () => {
		const source: CompanySource = {
			load: () => {
				throw new Error("The adapter throws");
			},
		};
		const { result: hook } = renderHasCompanyPage(source, "AAPL");

		const expectedResult = false;

		await waitFor(() => {
			if (hook.current === null) throw new Error("not answered yet");
		});
		const result = hook.current;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["the symbol is null", null],
		["the symbol is not a valid ticker", "AA..PL"],
	])("should return false when %s", (_, symbol) => {
		const source: CompanySource = { load: () => new Promise<never>(() => {}) };
		const { result: hook } = renderHasCompanyPage(source, symbol);

		const expectedResult = false;

		const result = hook.current;

		expect(result).toBe(expectedResult);
	});

	it("should skip the symbols that a fast reader passes when the symbol changes several times", () => {
		vi.useFakeTimers();
		onTestFinished(() => {
			vi.useRealTimers();
		});
		const loads: string[] = [];
		const source: CompanySource = {
			load: (ticker) => {
				loads.push(ticker.value);
				return new Promise<never>(() => {});
			},
		};
		const { rerender } = renderHasCompanyPage(source, "AAPL");

		const expectedResult = ["AAPL", "NVDA"];

		for (const symbol of ["MSFT", "AMZN", "NVDA"]) {
			vi.advanceTimersByTime(50);
			rerender({ symbol });
		}
		vi.advanceTimersByTime(1000);
		const result = loads;

		expect(result).toEqual(expectedResult);
	});
});
