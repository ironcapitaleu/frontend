import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { CompanySourceProvider } from "../contexts/CompanySourceContext";
import { PageTravelContext } from "../contexts/PageTravelContext";
import type { CompanyFile } from "../lib/company/companyFile";
import {
	FailedCompanyRequest,
	MissingCompany,
	UnexpectedSchemaVersion,
} from "../lib/company/errors";
import { fileCompanySource } from "../lib/company/fileCompanySource";
import type { CompanySource } from "../lib/company/source";
import { Ticker } from "../lib/domain/ticker";
import type { FetchFile } from "../lib/screener/fileScreenerSource";
import { alwaysFailingCompanySource } from "../test/fixtures/company/always-failing";
import { alwaysLoadedCompanySource } from "../test/fixtures/company/always-loaded";
import { goldCompanyFiles } from "../test/fixtures/company/gold-company-files";
import { goldCompanyList } from "../test/fixtures/company/gold-company-list";
import {
	type ComparisonSeries,
	useComparisonSeries,
} from "./useComparisonSeries";

/** Renders `useComparisonSeries` inside a `CompanySourceProvider` that holds `source`. */
function renderSeries(
	source: CompanySource,
	tickers: readonly (string | null)[],
) {
	const wrapper = ({ children }: { children: ReactNode }) =>
		createElement(CompanySourceProvider, { source, children });
	return renderHook(
		({ tickers: current }: { tickers: readonly (string | null)[] }) =>
			useComparisonSeries(current),
		{ wrapper, initialProps: { tickers } },
	);
}

async function settled(hook: { current: ComparisonSeries }) {
	await waitFor(() => {
		if (!hook.current.settled) throw new Error("still loading");
	});
}

/** A source that counts its loads and serves the six fixtures. */
function countingSource(): { source: CompanySource; loads: string[] } {
	const loaded = alwaysLoadedCompanySource();
	const loads: string[] = [];
	return {
		loads,
		source: {
			load: (ticker) => {
				loads.push(ticker.value);
				return loaded.load(ticker);
			},
		},
	};
}

/** A source that serves the fixtures with the currency of `symbol` set to `currency`. */
function reportingIn(symbol: string, currency: string): CompanySource {
	const loaded = alwaysLoadedCompanySource();
	return {
		load: async (ticker) => {
			const file = await loaded.load(ticker);
			return ticker.value === symbol
				? { ...file, company: { ...file.company, currency } }
				: file;
		},
	};
}

/** The world of a page while the mark travels: no wait ends. */
const TRAVELING = {
	isTraveling: true,
	whenStill: () => new Promise<void>(() => {}),
};

describe("useComparisonSeries", () => {
	it("should return a loading slot and settled false when the source has not answered yet", () => {
		const source: CompanySource = { load: () => new Promise<never>(() => {}) };
		const { result: hook } = renderSeries(source, ["AAPL"]);

		const expectedResult = { slots: [{ status: "loading" }], settled: false };

		const { slots, settled: isSettled } = hook.current;
		const result = { slots, settled: isSettled };

		expect(result).toEqual(expectedResult);
	});

	it("should load the main ticker of each company when five slots hold one", async () => {
		const tickers = ["AAPL", "MSFT", "AMZN", "NVDA", "META"];
		const { result: hook } = renderSeries(alwaysLoadedCompanySource(), tickers);

		const expectedResult = tickers;

		await settled(hook);
		const result = hook.current.slots.map((slot) =>
			slot?.status === "loaded" ? slot.company.ticker : slot?.status,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep a free slot as null when the ticker of a slot is null", async () => {
		const { result: hook } = renderSeries(alwaysLoadedCompanySource(), [
			"AAPL",
			null,
			"GOOGL",
		]);

		const expectedResult = [false, true, false];

		await settled(hook);
		const result = hook.current.slots.map((slot) => slot === null);

		expect(result).toEqual(expectedResult);
	});

	it("should return the missing state when no company has the ticker", async () => {
		const { result: hook } = renderSeries(alwaysLoadedCompanySource(), [
			"MRDN",
		]);

		const expectedResult = {
			status: "missing",
			error: new MissingCompany(Ticker.parse("MRDN")),
		};

		await settled(hook);
		const result = hook.current.slots[0];

		expect(result).toEqual(expectedResult);
	});

	it("should return the missing state when the ticker is not valid", async () => {
		const { result: hook } = renderSeries(alwaysLoadedCompanySource(), [
			"NOT A TICKER",
		]);

		const expectedResult = "missing";

		await settled(hook);
		const result = hook.current.slots[0]?.status;

		expect(result).toBe(expectedResult);
	});

	it("should return the failed state when the fetch fails", async () => {
		const { result: hook } = renderSeries(alwaysFailingCompanySource(), [
			"AAPL",
		]);

		const expectedResult = {
			status: "failed",
			error: new FailedCompanyRequest(),
		};

		await settled(hook);
		const result = hook.current.slots[0];

		expect(result).toEqual(expectedResult);
	});

	it("should return the failed state when the company file has an unknown schema version", async () => {
		const fetchFile: FetchFile = async (url) => ({
			ok: true,
			status: 200,
			json: async () =>
				url.endsWith("/companies.json")
					? goldCompanyList
					: { ...(goldCompanyFiles.AAPL as object), schema_version: 1 },
		});
		const { result: hook } = renderSeries(fileCompanySource({ fetchFile }), [
			"AAPL",
		]);

		const expectedResult = {
			status: "failed",
			error: new UnexpectedSchemaVersion("1"),
		};

		await settled(hook);
		const result = hook.current.slots[0];

		expect(result).toEqual(expectedResult);
	});

	it("should mark a company of a second currency and keep it when the lowest loaded slot reports in USD", async () => {
		const { result: hook } = renderSeries(reportingIn("MSFT", "EUR"), [
			"AAPL",
			"MSFT",
			"NVDA",
		]);

		const expectedResult = [true, false, true];

		await settled(hook);
		const result = hook.current.slots.map(
			(slot) => slot?.status === "loaded" && slot.inSlotCurrency,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should take the currency of the lowest loaded slot when the first slot failed", async () => {
		const loaded = reportingIn("AAPL", "EUR");
		const source: CompanySource = {
			load: (ticker) =>
				ticker.value === "MRDN"
					? Promise.reject(new FailedCompanyRequest())
					: loaded.load(ticker),
		};
		const { result: hook } = renderSeries(source, ["MRDN", "AAPL", "MSFT"]);

		const expectedResult = [false, true, false];

		await settled(hook);
		const result = hook.current.slots.map(
			(slot) => slot?.status === "loaded" && slot.inSlotCurrency,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should load a company once when a slot is added", async () => {
		const { source, loads } = countingSource();
		const { result: hook, rerender } = renderSeries(source, ["AAPL"]);
		await settled(hook);
		rerender({ tickers: ["AAPL", "MSFT"] });
		await settled(hook);

		const expectedResult = ["AAPL", "MSFT"];

		const result = loads;

		expect(result).toEqual(expectedResult);
	});

	it("should load a company once when two slots hold its ticker in different cases", async () => {
		const { source, loads } = countingSource();
		const { result: hook } = renderSeries(source, ["AAPL", "aapl"]);

		const expectedResult = ["AAPL"];

		await settled(hook);
		const result = loads;

		expect(result).toEqual(expectedResult);
	});

	it("should load every company again when the source changes", async () => {
		const first = countingSource();
		const second = countingSource();
		let source = first.source;
		const wrapper = ({ children }: { children: ReactNode }) =>
			createElement(CompanySourceProvider, { source, children });
		const { result: hook, rerender } = renderHook(
			() => useComparisonSeries(["AAPL"]),
			{ wrapper },
		);
		await settled(hook);
		source = second.source;
		rerender();
		await settled(hook);

		const expectedResult = ["AAPL"];

		const result = second.loads;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the result of the new source when the old source answers after it", async () => {
		let answerOld: (file: CompanyFile) => void = () => {};
		const oldSource: CompanySource = {
			load: () =>
				new Promise((resolve) => {
					answerOld = resolve;
				}),
		};
		const apple = await alwaysLoadedCompanySource().load(Ticker.parse("AAPL"));
		let source = oldSource;
		const wrapper = ({ children }: { children: ReactNode }) =>
			createElement(CompanySourceProvider, { source, children });
		const { result: hook, rerender } = renderHook(
			() => useComparisonSeries(["AAPL"]),
			{ wrapper },
		);
		source = alwaysLoadedCompanySource();
		rerender();
		await settled(hook);

		const expectedResult = true;

		await act(async () => answerOld(apple));
		const result = hook.current.settled;

		expect(result).toBe(expectedResult);
	});

	it("should return the state of each slot when settled", async () => {
		const { result: hook } = renderSeries(alwaysFailingCompanySource(), [
			"AAPL",
			"MSFT",
		]);

		const expectedResult = ["failed", "failed"];

		await settled(hook);
		const result = hook.current.slots.map((slot) => slot?.status);

		expect(result).toEqual(expectedResult);
	});

	it("should return the missing state when the ticker is blank", async () => {
		const { result: hook } = renderSeries(alwaysLoadedCompanySource(), ["  "]);

		const expectedResult = "missing";

		await settled(hook);
		const result = hook.current.slots[0]?.status;

		expect(result).toBe(expectedResult);
	});

	it("should return the missing state when the ticker holds a comma", async () => {
		const { result: hook } = renderSeries(alwaysLoadedCompanySource(), [
			"AAPL,MSFT",
		]);

		const expectedResult = "missing";

		await settled(hook);
		const result = hook.current.slots[0]?.status;

		expect(result).toBe(expectedResult);
	});

	it("should load the company again when retried after a failed load", async () => {
		let calls = 0;
		const loaded = alwaysLoadedCompanySource();
		const source: CompanySource = {
			load: (ticker) => {
				calls += 1;
				return calls === 1
					? Promise.reject(new FailedCompanyRequest())
					: loaded.load(ticker);
			},
		};
		const { result: hook } = renderSeries(source, ["AAPL"]);
		await settled(hook);

		const expectedResult = "loaded";

		act(() => hook.current.retry("aapl"));
		await settled(hook);
		const result = hook.current.slots[0]?.status;

		expect(result).toBe(expectedResult);
	});

	it("should ignore the result of the earlier load when retried while it runs", async () => {
		const answers: ((file: CompanyFile) => void)[] = [];
		const source: CompanySource = {
			load: () => new Promise((resolve) => answers.push(resolve)),
		};
		const loaded = alwaysLoadedCompanySource();
		const apple = await loaded.load(Ticker.parse("AAPL"));
		const microsoft = await loaded.load(Ticker.parse("MSFT"));
		const { result: hook } = renderSeries(source, ["AAPL"]);
		act(() => hook.current.retry("AAPL"));

		const expectedResult = "AAPL";

		await act(async () => answers[1](apple));
		await act(async () => answers[0](microsoft));
		const slot = hook.current.slots[0];
		const result = slot?.status === "loaded" ? slot.company.ticker : null;

		expect(result).toBe(expectedResult);
	});

	it("should throw when used outside a CompanySourceProvider", () => {
		const expectedResult =
			"useCompanySource must be used within a CompanySourceProvider";

		const result = () => renderHook(() => useComparisonSeries(["AAPL"]));

		expect(result).toThrow(expectedResult);
	});

	it("should stay loading when the source answers during a travel", async () => {
		const { result: hook } = renderHook(() => useComparisonSeries(["AAPL"]), {
			wrapper: ({ children }: { children: ReactNode }) =>
				createElement(
					PageTravelContext,
					{ value: TRAVELING },
					createElement(CompanySourceProvider, {
						source: alwaysLoadedCompanySource(),
						children,
					}),
				),
		});

		const expectedResult = "loading";

		await act(async () => {
			await new Promise((resolve) => setTimeout(resolve, 0));
		});
		const result = hook.current.slots[0]?.status;

		expect(result).toBe(expectedResult);
	});
});
