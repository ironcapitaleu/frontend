import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Ticker } from "../lib/domain/ticker";

describe("CompanySourceProvider", () => {
	afterEach(() => {
		document.head.replaceChildren();
		vi.unstubAllGlobals();
		vi.resetModules();
	});

	it("should load the company file first when the host named the company", async () => {
		document.head.innerHTML =
			'<meta name="arkadic-company" content="AAPL 0000320193">';
		const fetched: string[] = [];
		vi.stubGlobal("fetch", async (address: string) => {
			fetched.push(address);
			throw new TypeError("offline");
		});
		// The module reads the tag once, when it loads.
		vi.resetModules();
		const { CompanySourceProvider, useCompanySource } = await import(
			"./CompanySourceContext"
		);
		const { result: source } = renderHook(useCompanySource, {
			wrapper: CompanySourceProvider,
		});

		const expectedResult = "0000320193";

		await source.current.load(Ticker.parse("AAPL")).catch(() => {});
		const result = fetched[0];

		expect(result).toContain(expectedResult);
	});
});
