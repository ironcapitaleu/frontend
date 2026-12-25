import type { ScreenSettings } from "../../../lib/savedItems/screenSettings";

/** The settings of a screen with two filters. */
export const fakeScreenSettings: ScreenSettings = {
	filters: {
		search: "",
		ranges: {
			revenueGrowthTtm: { min: 0.1, max: null },
			netMarginTtm: { min: 0.2, max: null },
		},
	},
	sort: { field: "netMarginTtm", direction: "desc" },
	columns: ["revenueTtm", "revenueGrowthTtm", "netMarginTtm"],
	includeStoppedFilers: false,
};
