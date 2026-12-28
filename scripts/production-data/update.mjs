import {
	FailedDeployHookCall,
	InvalidDeployHook,
	MissingDataDate,
	MissingUpdate,
} from "./errors.mjs";

/** The data file of arkadic.com that holds the date of the data. */
export const PRODUCTION_FILE = "https://arkadic.com/data/screener.json";

/** The same file of arkadic.dev, which gets new data first. */
export const DEVELOPMENT_FILE = "https://arkadic.dev/data/screener.json";

/** The checks after the start of a build, one a minute. */
export const CHECK_LIMIT = 20;

const CHECK_INTERVAL_MS = 60_000;
const REQUEST_TIMEOUT_MS = 10_000;
const DEPLOY_HOOK =
	/^https:\/\/api\.cloudflare\.com\/client\/v4\/pages\/webhooks\/deploy_hooks\/[A-Za-z0-9-]+$/;

/**
 * Starts a build of arkadic.com if arkadic.dev serves newer data, and waits
 * until arkadic.com serves it. The build takes the commit of `main` that is
 * already released. Without a deploy hook, the update is off, and nothing is
 * requested.
 *
 * @param {string} hookUrl The deploy hook of the branch `main`. It is a secret.
 *   If the secret is not set, this is an empty string.
 * @param {typeof globalThis.fetch} fetch The function that sends each request.
 * @param {(ms: number) => Promise<unknown>} wait Resolves after the given time.
 * @returns {Promise<{ started: boolean, date: string | null }>} Whether a build
 *   started, and the date of the data that arkadic.com serves now. The date is
 *   null if the update is off.
 * @throws {MissingDataDate} If a site does not serve the date of its data.
 * @throws {InvalidDeployHook} If `hookUrl` is no deploy hook of Cloudflare Pages.
 * @throws {FailedDeployHookCall} If the hook confirms no build.
 * @throws {MissingUpdate} If arkadic.com serves the old data after the last check.
 */
export async function updateProductionData(hookUrl, fetch, wait) {
	if (hookUrl === "") {
		return { started: false, date: null };
	}
	const [served, expected] = await Promise.all([
		dataDate(fetch, PRODUCTION_FILE),
		dataDate(fetch, DEVELOPMENT_FILE),
	]);
	if (served >= expected) {
		return { started: false, date: served };
	}
	await startBuild(hookUrl, fetch);
	return {
		started: true,
		date: await waitForDate(served, expected, fetch, wait),
	};
}

/**
 * @param {string} hookUrl
 * @param {typeof globalThis.fetch} fetch
 */
async function startBuild(hookUrl, fetch) {
	if (!DEPLOY_HOOK.test(hookUrl)) {
		throw new InvalidDeployHook();
	}
	let response = null;
	try {
		response = await fetch(hookUrl, {
			method: "POST",
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
		});
	} catch {
		// The error of `fetch` can hold the address, which is the secret.
		throw new FailedDeployHookCall("network error");
	}
	if (!response.ok) {
		throw new FailedDeployHookCall(`HTTP ${response.status}`);
	}
}

/**
 * @param {string} served
 * @param {string} expected
 * @param {typeof globalThis.fetch} fetch
 * @param {(ms: number) => Promise<unknown>} wait
 * @returns {Promise<string>}
 */
async function waitForDate(served, expected, fetch, wait) {
	let date = served;
	let failedRead = null;
	for (let check = 0; check < CHECK_LIMIT && date < expected; check += 1) {
		await wait(CHECK_INTERVAL_MS);
		try {
			date = await dataDate(fetch, PRODUCTION_FILE);
			failedRead = null;
		} catch (error) {
			// A failed read says nothing about the build. The next check reads again.
			failedRead = error;
		}
	}
	if (date < expected) {
		throw failedRead ?? new MissingUpdate(date, expected);
	}
	return date;
}

/**
 * @param {typeof globalThis.fetch} fetch
 * @param {string} url
 * @returns {Promise<string>} The date in the form `2026-12-25`.
 */
async function dataDate(fetch, url) {
	let date = null;
	try {
		const response = await fetch(url, {
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
		});
		if (!response.ok) {
			throw new MissingDataDate(url, `HTTP ${response.status}`);
		}
		date = await firstDate(response);
	} catch (error) {
		throw error instanceof MissingDataDate
			? error
			: new MissingDataDate(url, "network error");
	}
	if (date === null) {
		throw new MissingDataDate(url, "no as_of");
	}
	return date;
}

/**
 * Reads `as_of` of a data file, and stops the download there. The file has
 * several megabytes, and the date is at its start.
 *
 * @param {Response} response
 * @returns {Promise<string | null>} The date, or null if the file has none.
 */
async function firstDate(response) {
	let text = "";
	for await (const part of response.body.pipeThrough(new TextDecoderStream())) {
		text += part;
		const date = text.match(/"as_of":\s*"(\d{4}-\d{2}-\d{2})"/)?.[1];
		if (date !== undefined) {
			return date;
		}
	}
	return null;
}
