// @vitest-environment node
// The function runs on Workers, so its tests use the Request, File and crypto of Node, not jsdom.
import { describe, expect, it } from "vitest";

import {
	alwaysFailingCountStore,
	memoryCountStore,
} from "../../../test/fixtures/feedback/report-limiter";
import {
	kvReportLimiter,
	REPORTS_PER_DAY,
	REPORTS_PER_HOUR,
} from "./kvReportLimiter";

const NOON = 1_797_854_400; // 2026-12-21T12:00:00Z

async function sendReports(
	limiter: ReturnType<typeof kvReportLimiter>,
	times: readonly number[],
): Promise<boolean[]> {
	const answers: boolean[] = [];
	for (const time of times) {
		answers.push(await limiter.allow("visitor", time));
	}
	return answers;
}

describe("kvReportLimiter", () => {
	it("should refuse a report when the visitor sent the hourly limit within the hour", async () => {
		const limiter = kvReportLimiter(memoryCountStore());
		const times = Array.from({ length: REPORTS_PER_HOUR + 1 }, () => NOON);

		const expectedResult = false;

		const result = (await sendReports(limiter, times)).at(-1);

		expect(result).toBe(expectedResult);
	});

	it("should allow a report when a new hour starts", async () => {
		const limiter = kvReportLimiter(memoryCountStore());
		const times = [
			...Array.from({ length: REPORTS_PER_HOUR }, () => NOON),
			NOON + 3600,
		];

		const expectedResult = true;

		const result = (await sendReports(limiter, times)).at(-1);

		expect(result).toBe(expectedResult);
	});

	it("should refuse a report when the visitor sent the daily limit within the day", async () => {
		const limiter = kvReportLimiter(memoryCountStore());
		const times = Array.from(
			{ length: REPORTS_PER_DAY + 1 },
			(_, index) =>
				NOON - 11 * 3600 + Math.floor(index / REPORTS_PER_HOUR) * 3600,
		);

		const expectedResult = false;

		const result = (await sendReports(limiter, times)).at(-1);

		expect(result).toBe(expectedResult);
	});

	it("should name the key by window and window number when it counts", async () => {
		const store = memoryCountStore();

		const expectedResult = [
			`hour:visitor:${Math.floor(NOON / 3600)}`,
			`day:visitor:${Math.floor(NOON / 86400)}`,
		];

		await kvReportLimiter(store).allow("visitor", NOON);
		const result = [...store.counts.keys()];

		expect(result).toEqual(expectedResult);
	});

	it("should allow the report when the store fails", async () => {
		const limiter = kvReportLimiter(alwaysFailingCountStore);

		const expectedResult = true;

		const result = await limiter.allow("visitor", NOON);

		expect(result).toBe(expectedResult);
	});

	it("should allow the report when no store is bound", async () => {
		const limiter = kvReportLimiter(null);

		const expectedResult = true;

		const result = await limiter.allow("visitor", NOON);

		expect(result).toBe(expectedResult);
	});
});
