import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { CompanySourceProvider } from "../contexts/CompanySourceContext";
import { PageTravelContext } from "../contexts/PageTravelContext";
import type { CompanyFile } from "../lib/company/companyFile";
import { FailedCompanyRequest, MissingCompany } from "../lib/company/errors";
import type { CompanySource } from "../lib/company/source";
import { Ticker } from "../lib/domain/ticker";
import { alwaysFailingCompanySource } from "../test/fixtures/company/always-failing";
import { alwaysLoadedCompanySource } from "../test/fixtures/company/always-loaded";
import { alwaysMissingCompanySource } from "../test/fixtures/company/always-missing";
import { useCompanyFile } from "./useCompanyFile";

/** Renders `useCompanyFile` inside a `CompanySourceProvider` that holds `source`. */
function renderCompanyFile(source: CompanySource, ticker: Ticker) {
	const wrapper = ({ children }: { children: ReactNode }) =>
		createElement(CompanySourceProvider, { source, children });
	return renderHook(
		({ ticker: current }: { ticker: Ticker }) => useCompanyFile(current),
		{ wrapper, initialProps: { ticker } },
	);
}

async function settled(hook: { current: { status: string } }) {
	await waitFor(() => {
		if (hook.current.status === "loading") throw new Error("still loading");
	});
}

/** A source whose loads wait until the test answers them, by symbol. */
function answeredByTest(): {
	source: CompanySource;
	answer: (symbol: string, file: CompanyFile) => void;
} {
	const answers = new Map<string, (file: CompanyFile) => void>();
	return {
		source: {
			load: (ticker) =>
				new Promise((resolve) => answers.set(ticker.value, resolve)),
		},
		answer: (symbol, file) => answers.get(symbol)?.(file),
	};
}

/** The world of a page while the mark travels: no wait ends. */
const TRAVELING = {
	isTraveling: true,
	whenStill: () => new Promise<void>(() => {}),
};

describe("useCompanyFile", () => {
	it("should return the loading state when the source has not answered yet", () => {
		const source: CompanySource = { load: () => new Promise<never>(() => {}) };
		const { result: hook } = renderCompanyFile(source, Ticker.parse("AAPL"));

		const expectedResult = { status: "loading" };

		const result = hook.current;

		expect(result).toEqual(expectedResult);
	});

	it("should return the loaded state with the file of the ticker when the source finds the company", async () => {
		const { result: hook } = renderCompanyFile(
			alwaysLoadedCompanySource(),
			Ticker.parse("NVDA"),
		);

		const expectedResult = { status: "loaded", cik: "0001045810" };

		await settled(hook);
		const state = hook.current;
		const result = {
			status: state.status,
			cik: state.status === "loaded" ? state.file.company.cik : null,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should return the missing state when the source rejects with MissingCompany", async () => {
		const ticker = Ticker.parse("MRDN");
		const { result: hook } = renderCompanyFile(
			alwaysMissingCompanySource(),
			ticker,
		);

		const expectedResult = {
			status: "missing",
			error: new MissingCompany(ticker),
		};

		await settled(hook);
		const result = hook.current;

		expect(result).toEqual(expectedResult);
	});

	it("should return the failed state when the source rejects with FailedCompanyRequest", async () => {
		const { result: hook } = renderCompanyFile(
			alwaysFailingCompanySource(),
			Ticker.parse("AAPL"),
		);

		const expectedResult = {
			status: "failed",
			error: new FailedCompanyRequest(),
		};

		await settled(hook);
		const result = hook.current;

		expect(result).toEqual(expectedResult);
	});

	it("should return the failed state when the source throws instead of rejecting", async () => {
		const error = new TypeError("Cannot read the list");
		const source: CompanySource = {
			load: () => {
				throw error;
			},
		};
		const { result: hook } = renderCompanyFile(source, Ticker.parse("AAPL"));

		const expectedResult = { status: "failed", error };

		await settled(hook);
		const result = hook.current;

		expect(result).toEqual(expectedResult);
	});

	it("should return the loading state when the symbol changes after a load", async () => {
		const { result: hook, rerender } = renderCompanyFile(
			alwaysFailingCompanySource(),
			Ticker.parse("AAPL"),
		);
		await settled(hook);

		const expectedResult = { status: "loading" };

		rerender({ ticker: Ticker.parse("MSFT") });
		const result = hook.current;

		expect(result).toEqual(expectedResult);
	});

	it("should ignore the result of the old symbol when the symbol changes before the first result", async () => {
		const loaded = alwaysLoadedCompanySource();
		const apple = await loaded.load(Ticker.parse("AAPL"));
		const { source, answer } = answeredByTest();
		const { result: hook, rerender } = renderCompanyFile(
			source,
			Ticker.parse("AAPL"),
		);
		rerender({ ticker: Ticker.parse("MSFT") });

		const expectedResult = { status: "loading" };

		await act(async () => answer("AAPL", apple));
		const result = hook.current;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the loaded state of the new symbol when the old symbol answers after it", async () => {
		const loaded = alwaysLoadedCompanySource();
		const apple = await loaded.load(Ticker.parse("AAPL"));
		const microsoft = await loaded.load(Ticker.parse("MSFT"));
		const { source, answer } = answeredByTest();
		const { result: hook, rerender } = renderCompanyFile(
			source,
			Ticker.parse("AAPL"),
		);
		rerender({ ticker: Ticker.parse("MSFT") });

		const expectedResult = { status: "loaded", file: microsoft };

		await act(async () => answer("MSFT", microsoft));
		await act(async () => answer("AAPL", apple));
		const result = hook.current;

		expect(result).toEqual(expectedResult);
	});

	it("should start no new load when a new Ticker instance has the same symbol", async () => {
		let loads = 0;
		const loaded = alwaysLoadedCompanySource();
		const source: CompanySource = {
			load: (ticker) => {
				loads += 1;
				return loaded.load(ticker);
			},
		};
		const { result: hook, rerender } = renderCompanyFile(
			source,
			Ticker.parse("AAPL"),
		);
		await settled(hook);

		const expectedResult = 1;

		rerender({ ticker: Ticker.parse("aapl") });
		await settled(hook);
		const result = loads;

		expect(result).toBe(expectedResult);
	});

	it("should throw when used outside a CompanySourceProvider", () => {
		const expectedResult =
			"useCompanySource must be used within a CompanySourceProvider";

		const result = () => renderHook(() => useCompanyFile(Ticker.parse("AAPL")));

		expect(result).toThrow(expectedResult);
	});

	it("should stay loading when the source answers during a travel", async () => {
		const { result: hook } = renderHook(
			() => useCompanyFile(Ticker.parse("AAPL")),
			{
				wrapper: ({ children }: { children: ReactNode }) =>
					createElement(
						PageTravelContext,
						{ value: TRAVELING },
						createElement(CompanySourceProvider, {
							source: alwaysLoadedCompanySource(),
							children,
						}),
					),
			},
		);

		const expectedResult = "loading";

		await act(async () => {
			await new Promise((resolve) => setTimeout(resolve, 0));
		});
		const result = hook.current.status;

		expect(result).toBe(expectedResult);
	});
});
