import { afterEach, describe, expect, it, vi } from "vitest";

import type { PageOnDemand } from "../../../lib/pages/pageOnDemand";
import { loadTab, TAB_PANELS, type TabPanelProps } from "./index";

const segments = TAB_PANELS.segments as PageOnDemand<TabPanelProps>;

/** The text of each module of the app, by its path. */
const APP_MODULES = import.meta.glob<string>(
	["/src/**/*.{ts,tsx}", "!/src/**/*.{test,stories}.{ts,tsx}", "!/src/test/**"],
	{ query: "?raw", import: "default", eager: true },
);

const DIRECT_IMPORT =
	/(from|import)\s+"[^"]*\/(Financials|Segments|ShareholderReturns|CapitalStructure|Filings)Panel"/;

describe("loadTab", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should load the code of a tab when the tab has its own code", () => {
		const load = vi.spyOn(segments, "load").mockResolvedValue();

		const expectedResult = 1;

		loadTab("segments");
		const result = load.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should handle the failure when the code does not load", () => {
		const failure = Promise.reject(new Error("404"));
		const handle = vi.spyOn(failure, "catch");
		vi.spyOn(segments, "load").mockReturnValue(failure);

		const expectedResult = 1;

		loadTab("segments");
		const result = handle.mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});

describe("TAB_PANELS", () => {
	// A direct import puts the code of the tab back into the first view, and the build says nothing.
	it("should be the only way to a tab with its own code when the app imports it", () => {
		const expectedResult: string[] = [];

		const result = Object.keys(APP_MODULES).filter((path) =>
			DIRECT_IMPORT.test(APP_MODULES[path]),
		);

		expect(result).toEqual(expectedResult);
	});
});
