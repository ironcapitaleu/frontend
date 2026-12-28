import type { IsoDate } from "../../../lib/company/types";
import type { ApiUsage } from "../../../lib/usage/gateway";

/** The calls of 30 days, with fewer calls on each weekend. */
const CALLS = [
	120, 143, 98, 12, 8, 131, 155, 162, 140, 171, 20, 9, 188, 204, 176, 190, 231,
	18, 14, 220, 245, 262, 240, 251, 33, 21, 284, 301, 318, 342,
];

const FIRST_DAY = Date.UTC(2026, 10, 25);
const DAY_IN_MS = 24 * 60 * 60 * 1000;

/**
 * The usage of an account on 24 December 2026. The numbers are made up, and
 * no plan has these limits.
 */
export const fakeUsage: ApiUsage = {
	days: CALLS.map((calls, index) => ({
		day: new Date(FIRST_DAY + index * DAY_IN_MS)
			.toISOString()
			.slice(0, 10) as IsoDate,
		calls,
	})),
	dailyLimit: 1234,
	minuteLimit: 56,
	resetsAt: new Date("2026-12-25T00:00:00Z"),
};
