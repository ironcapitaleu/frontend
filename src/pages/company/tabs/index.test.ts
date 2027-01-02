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

	it("should stay silent when the code does not load", async () => {
		// Vitest fails the run on an unhandled rejection, so this test guards the `catch`.
		const load = vi.spyOn(segments, "load").mockRejectedValue(new Error("404"));

		const expectedResult = 1;

		loadTab("segments");
		await Promise.resolve();
		const result = load.mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});
