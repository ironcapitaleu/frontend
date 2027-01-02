import { afterEach, describe, expect, it, vi } from "vitest";

import type { PageOnDemand } from "../../../lib/pages/pageOnDemand";
import { loadTab, TAB_PANELS, type TabPanelProps } from "./index";

const segments = TAB_PANELS.segments as PageOnDemand<TabPanelProps>;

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
	it("should load each tab other than Overview on demand when the page opens", () => {
		const expectedResult = ["overview"];

		const result = Object.entries(TAB_PANELS)
			.filter(([, panel]) => !("load" in panel))
			.map(([key]) => key);

		expect(result).toEqual(expectedResult);
	});
});
