import { describe, expect, it } from "vitest";

import { FailedAuthRequest } from "../auth/errors";
import { FailedUsageRequest } from "./errors";
import { httpUsageGateway } from "./httpUsageGateway";

const BASE_URL = "https://api.arkadic.test";
const USAGE = {
	days: [
		{ day: "2026-12-23", calls: 0 },
		{ day: "2026-12-24", calls: 7 },
	],
	daily_limit: 1234,
	minute_limit: 56,
	resets_at: "2026-12-25T00:00:00Z",
	sources: [
		{
			kind: "api_key",
			key_id: "key-1",
			name: "laptop",
			is_revoked: true,
			calls_today: 4,
			calls: 5,
			rejected_by_daily_limit: 1,
			rejected_by_minute_limit: 2,
		},
		{
			kind: "connected_apps",
			key_id: null,
			name: null,
			is_revoked: false,
			calls_today: 0,
			calls: 2,
			rejected_by_daily_limit: 0,
			rejected_by_minute_limit: 0,
		},
	],
	sources_since: "2026-12-24",
};
const signedIn = async () => "access-token";

/** A fake `fetch` that always answers with `answer`. */
const answering =
	(answer: Response): typeof fetch =>
	async () =>
		answer;

/** Returns what `call` rejects with. */
function rejectionOf(call: Promise<unknown>): Promise<unknown> {
	return call.then(
		() => null,
		(error) => error,
	);
}

describe("httpUsageGateway", () => {
	it("should resolve the calls and the limits when the API answers", async () => {
		const send = answering(Response.json({ data: USAGE }));
		const gateway = httpUsageGateway(BASE_URL, signedIn, send);

		const expectedResult = {
			days: [
				{ day: "2026-12-23", calls: 0 },
				{ day: "2026-12-24", calls: 7 },
			],
			dailyLimit: 1234,
			minuteLimit: 56,
			resetsAt: new Date("2026-12-25T00:00:00Z"),
			sources: [
				{
					key: { id: "key-1", name: "laptop", isRevoked: true },
					callsToday: 4,
					calls: 5,
					refusedByDailyLimit: 1,
					refusedByMinuteLimit: 2,
				},
				{
					key: null,
					callsToday: 0,
					calls: 2,
					refusedByDailyLimit: 0,
					refusedByMinuteLimit: 0,
				},
			],
			sourcesSince: "2026-12-24",
		};

		const result = await gateway.readUsage();

		expect(result).toEqual(expectedResult);
	});

	it("should ask the usage route with the access token when the user is signed in", async () => {
		const requests: { url: string; authorization: string | null }[] = [];
		const send: typeof fetch = async (url, init) => {
			const authorization = new Headers(init?.headers).get("Authorization");
			requests.push({ url: String(url), authorization });
			return Response.json({ data: USAGE });
		};
		const gateway = httpUsageGateway(BASE_URL, signedIn, send);

		const expectedResult = [
			{
				url: "https://api.arkadic.test/v1/account/usage",
				authorization: "Bearer access-token",
			},
		];

		await gateway.readUsage();
		const result = requests;

		expect(result).toEqual(expectedResult);
	});

	it("should resolve no limits when the plan has no API calls", async () => {
		const usage = { ...USAGE, daily_limit: null, minute_limit: null };
		const send = answering(Response.json({ data: usage }));
		const gateway = httpUsageGateway(BASE_URL, signedIn, send);

		const expectedResult = { dailyLimit: null, minuteLimit: null };

		const result = await gateway.readUsage();

		expect(result).toMatchObject(expectedResult);
	});

	it("should resolve no first day when no source has a count", async () => {
		const usage = { ...USAGE, sources: [], sources_since: null };
		const send = answering(Response.json({ data: usage }));
		const gateway = httpUsageGateway(BASE_URL, signedIn, send);

		const expectedResult = { sources: [], sourcesSince: null };

		const result = await gateway.readUsage();

		expect(result).toMatchObject(expectedResult);
	});

	it("should reject with the status when the API answers an error", async () => {
		const send = answering(new Response("Bad gateway", { status: 502 }));
		const gateway = httpUsageGateway(BASE_URL, signedIn, send);

		const expectedResult = new FailedUsageRequest("HTTP status 502");

		const result = await rejectionOf(gateway.readUsage());

		expect(result).toEqual(expectedResult);
	});

	it("should name the auth failure as the cause when the token cannot be read", async () => {
		const failure = new FailedAuthRequest("Failed to fetch");
		const gateway = httpUsageGateway(BASE_URL, () => Promise.reject(failure));

		const expectedResult = `[FailedUsageRequest] The request about the API calls did not complete, Caused by: ${failure.message}`;

		const result = await rejectionOf(gateway.readUsage());

		expect(result).toHaveProperty("message", expectedResult);
	});

	it.each([
		["the data is missing", undefined, "object"],
		["the days are missing", { ...USAGE, days: null }, "days"],
		[
			"a day is not a date",
			{ ...USAGE, days: [{ day: "today", calls: 1 }] },
			"day",
		],
		[
			"a count is below 0",
			{ ...USAGE, days: [{ day: "2026-12-24", calls: -1 }] },
			"calls",
		],
		[
			"a day is not in the calendar",
			{ ...USAGE, days: [{ day: "2026-02-30", calls: 1 }] },
			"day",
		],
		[
			"a count has a fraction",
			{ ...USAGE, days: [{ day: "2026-12-24", calls: 1.5 }] },
			"calls",
		],
		[
			"the limit per minute is a text",
			{ ...USAGE, minute_limit: "56" },
			"minute_limit",
		],
		["a limit is missing", { ...USAGE, daily_limit: undefined }, "daily_limit"],
		["the sources are missing", { ...USAGE, sources: undefined }, "sources"],
		[
			"a key has no name",
			{ ...USAGE, sources: [{ ...USAGE.sources[0], name: null }] },
			"name",
		],
		[
			"a key does not say if it is revoked",
			{ ...USAGE, sources: [{ ...USAGE.sources[0], is_revoked: undefined }] },
			"is_revoked",
		],
		[
			"a source has an unknown kind",
			{ ...USAGE, sources: [{ ...USAGE.sources[0], kind: "website" }] },
			"kind",
		],
		[
			"the first day of the sources is missing",
			{ ...USAGE, sources_since: undefined },
			"sources_since",
		],
		["the reset is not a time", { ...USAGE, resets_at: "soon" }, "resets_at"],
	])("should name the field when %s", async (_condition, data, field) => {
		const send = answering(Response.json({ data }));
		const gateway = httpUsageGateway(BASE_URL, signedIn, send);

		const expectedResult = `[FailedUsageRequest] The request about the API calls did not complete, Reason: 'the answer has no valid ${field}'`;

		const result = await rejectionOf(gateway.readUsage());

		expect(result).toHaveProperty("message", expectedResult);
	});
});
