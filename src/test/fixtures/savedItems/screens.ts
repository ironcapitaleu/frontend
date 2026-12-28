import type { SavedScreen } from "../../../lib/savedItems/gateway";
import { fakeScreenSettings } from "./settings";

/** A saved screen with two filters. */
export const fakeSavedScreen: SavedScreen = {
	id: "9f1c2d64-5b0e-4a57-8c1e-2f6a7d3b9e10",
	name: "Growing and profitable",
	settings: fakeScreenSettings,
	savedAt: new Date("2026-12-01"),
};

/** Three saved screens, the newest save first. The last one has no filter. */
export const fakeSavedScreens: readonly SavedScreen[] = [
	fakeSavedScreen,
	{
		id: "3b7a90e2-1c4d-4f0b-9a35-7e8c5d2f6a41",
		name: "Large, no net debt",
		settings: {
			...fakeScreenSettings,
			filters: {
				search: "",
				ranges: {
					revenueTtm: { min: 10_000_000_000, max: null },
					netDebt: { min: null, max: 0 },
				},
			},
		},
		savedAt: new Date("2026-11-20"),
	},
	{
		id: "c58e1f07-6d29-4b8e-b1f4-0a9d3e7c2b56",
		name: "All companies by net margin",
		settings: { ...fakeScreenSettings, filters: { search: "", ranges: {} } },
		savedAt: new Date("2026-11-02"),
	},
];
