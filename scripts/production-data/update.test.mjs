import { describe, expect, it } from "vitest";

import {
	CHECK_LIMIT,
	DEVELOPMENT_FILE,
	PRODUCTION_FILE,
	updateProductionData,
} from "./update.mjs";

const HOOK =
	"https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/0a1b-2c3d";
const OLD = "2026-12-24";
const NEW = "2026-12-25";

const doNotWait = async () => {};

/** @param {string} date */
function dataFile(date) {
	return new Response(`{"schema_version":4,"as_of":"${date}","columns":{}}`);
}

/**
 * Serves both sites and the hook, and counts the builds.
 *
 * @param {object} site
 * @param {string[]} site.production The date that arkadic.com serves at each request. The last one stays.
 * @param {string} [site.development] The date that arkadic.dev serves.
 * @param {() => Response} [site.answerHook] The answer of the hook.
 */
function fakeSites({
	production,
	development = NEW,
	answerHook = () => new Response("{}"),
}) {
	const dates = [...production];
	const calls = { builds: 0, checks: 0 };
	const fetch = async (url, init) => {
		if (url === HOOK && init.method === "POST") {
			calls.builds += 1;
			return answerHook();
		}
		if (url === DEVELOPMENT_FILE) return dataFile(development);
		calls.checks += 1;
		return dataFile(dates.length > 1 ? dates.shift() : dates[0]);
	};
	return { fetch, calls };
}

describe("updateProductionData", () => {
	it("should start one build and wait for the data when arkadic.dev is newer", async () => {
		const { fetch, calls } = fakeSites({ production: [OLD, OLD, NEW] });
		const waits = [];

		const expectedResult = {
			started: true,
			date: NEW,
			builds: 1,
			checks: 3,
			waits: [60_000, 60_000],
		};

		const update = await updateProductionData(HOOK, fetch, async (ms) => {
			waits.push(ms);
		});
		const result = { ...update, ...calls, waits };

		expect(result).toEqual(expectedResult);
	});

	it("should read again when arkadic.com does not answer one check", async () => {
		const { fetch: fetchSites, calls } = fakeSites({ production: [OLD, NEW] });
		let reads = 0;
		const fetch = async (url, init) => {
			if (url === PRODUCTION_FILE) {
				reads += 1;
				if (reads === 2) return new Response("", { status: 503 });
			}
			return fetchSites(url, init);
		};

		const expectedResult = { started: true, date: NEW, builds: 1 };

		const update = await updateProductionData(HOOK, fetch, doNotWait);
		const result = { ...update, builds: calls.builds };

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["the same", NEW, NEW],
		["older", OLD, NEW],
	])(
		"should start no build when the data of arkadic.dev is %s",
		async (_, development, production) => {
			const { fetch, calls } = fakeSites({
				production: [production],
				development,
			});

			const expectedResult = { started: false, date: production, builds: 0 };

			const update = await updateProductionData(HOOK, fetch, doNotWait);
			const result = { ...update, builds: calls.builds };

			expect(result).toEqual(expectedResult);
		},
	);

	it("should name the failed read when arkadic.com answers no check with a date", async () => {
		const { fetch: fetchSites } = fakeSites({ production: [OLD] });
		let reads = 0;
		const fetch = async (url, init) => {
			if (url === PRODUCTION_FILE) {
				reads += 1;
				if (reads > 1) return new Response("", { status: 503 });
			}
			return fetchSites(url, init);
		};

		const expectedResult = `[MissingDataDate] Found no data date in '${PRODUCTION_FILE}', Reason: 'HTTP 503'`;

		const result = await updateProductionData(HOOK, fetch, doNotWait).catch(
			(error) => error.message,
		);

		expect(result).toBe(expectedResult);
	});

	it("should name the old data when a later check reads it after a failed read", async () => {
		const { fetch: fetchSites } = fakeSites({ production: [OLD] });
		let reads = 0;
		const fetch = async (url, init) => {
			if (url === PRODUCTION_FILE) {
				reads += 1;
				if (reads === 2) return new Response("", { status: 503 });
			}
			return fetchSites(url, init);
		};

		const expectedResult = `[MissingUpdate] arkadic.com did not get the new data, Reason: '${OLD} instead of ${NEW}'`;

		const result = await updateProductionData(HOOK, fetch, doNotWait).catch(
			(error) => error.message,
		);

		expect(result).toBe(expectedResult);
	});

	it("should give each request a time limit when a build starts", async () => {
		const { fetch: fetchSites } = fakeSites({ production: [OLD, NEW] });
		const limited = [];
		const fetch = async (url, init) => {
			limited.push(init?.signal instanceof AbortSignal);
			return fetchSites(url, init);
		};

		const expectedResult = [true, true, true, true];

		await updateProductionData(HOOK, fetch, doNotWait);
		const result = limited;

		expect(result).toEqual(expectedResult);
	});

	it("should read the date when the download splits it into two parts", async () => {
		const parts = [
			'{"schema_version":4,"as_of":"2026-',
			'12-25","columns":{}}',
		];
		const fetch = async () =>
			new Response(
				ReadableStream.from(
					parts.map((part) => new TextEncoder().encode(part)),
				),
			);

		const expectedResult = { started: false, date: NEW };

		const result = await updateProductionData(HOOK, fetch, doNotWait);

		expect(result).toEqual(expectedResult);
	});

	it("should throw after the last check when arkadic.com keeps the old data", async () => {
		const { fetch, calls } = fakeSites({ production: [OLD] });

		const expectedResult = {
			message: `[MissingUpdate] arkadic.com did not get the new data, Reason: '${OLD} instead of ${NEW}'`,
			checks: CHECK_LIMIT + 1,
		};

		const message = await updateProductionData(HOOK, fetch, doNotWait).catch(
			(error) => error.message,
		);
		const result = { message, checks: calls.checks };

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["is empty", ""],
		["has another host", "https://example.com/deploy_hooks/0a1b"],
	])(
		"should throw without the address when the hook %s",
		async (_, hookUrl) => {
			const { fetch } = fakeSites({ production: [OLD] });

			const expectedResult =
				"[InvalidDeployHook] The secret PRODUCTION_DEPLOY_HOOK_URL holds no deploy hook of Cloudflare Pages";

			const result = await updateProductionData(
				hookUrl,
				fetch,
				doNotWait,
			).catch((error) => error.message);

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		[
			"answers with an error",
			() => new Response("", { status: 404 }),
			"HTTP 404",
		],
		[
			"does not answer",
			() => {
				throw new Error(`no route to ${HOOK}`);
			},
			"network error",
		],
	])(
		"should throw without the address when the hook %s",
		async (_, answerHook, reason) => {
			const { fetch } = fakeSites({ production: [OLD], answerHook });

			const expectedResult = `[FailedDeployHookCall] The deploy hook confirmed no build, Reason: '${reason}'`;

			const result = await updateProductionData(HOOK, fetch, doNotWait).catch(
				(error) => error.message,
			);

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		[
			"a site answers with an error",
			() => new Response("", { status: 503 }),
			"HTTP 503",
		],
		[
			"a site does not answer",
			() => {
				throw new TypeError("fetch failed");
			},
			"network error",
		],
		["the file has no date", () => new Response("{}"), "no as_of"],
	])("should throw when %s", async (_, answer, reason) => {
		const fetch = async (url) =>
			url === PRODUCTION_FILE ? answer() : dataFile(NEW);

		const expectedResult = `[MissingDataDate] Found no data date in '${PRODUCTION_FILE}', Reason: '${reason}'`;

		const result = await updateProductionData(HOOK, fetch, doNotWait).catch(
			(error) => error.message,
		);

		expect(result).toBe(expectedResult);
	});
});
