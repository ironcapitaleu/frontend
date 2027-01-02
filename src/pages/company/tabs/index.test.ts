import { readdirSync, readFileSync } from "node:fs";

import { afterEach, describe, expect, it, vi } from "vitest";

import type { PageOnDemand } from "../../../lib/pages/pageOnDemand";
import { loadTab, TAB_PANELS, type TabPanelProps } from "./index";

const segments = TAB_PANELS.segments as PageOnDemand<TabPanelProps>;

/** The path of each module of the app. */
const APP_MODULES = readdirSync("src", { recursive: true })
	.map((path) => `src/${path}`)
	.filter(
		(path) =>
			/(?<!\.stories|\.test)\.tsx?$/.test(path) &&
			!path.startsWith("src/test/"),
	);

const DIRECT_IMPORT =
	/(from|import)\s+"[^"]*\/(Financials|Segments|ShareholderReturns|CapitalStructure|Filings)Panel(\.tsx)?"/;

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

		const result = APP_MODULES.filter((path) =>
			DIRECT_IMPORT.test(readFileSync(path, "utf8")),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should load each tab other than Overview on demand when the page opens", () => {
		const expectedResult = ["overview"];

		const result = Object.entries(TAB_PANELS)
			.filter(([, panel]) => !("load" in panel))
			.map(([key]) => key);

		expect(result).toEqual(expectedResult);
	});
});
