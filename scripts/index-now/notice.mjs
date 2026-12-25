import { changedPages } from "./changedPages.mjs";
import { FailedNoticeRequest } from "./errors.mjs";

const HOST = "arkadic.com";

const SITEMAPS = [
	`https://${HOST}/sitemap.xml`,
	`https://${HOST}/sitemap-companies.xml`,
];

/** One endpoint is enough, because it shares each address with every search engine of IndexNow. */
export const ENDPOINT = "https://api.indexnow.org/indexnow";

/**
 * Proves that the notice comes from the site: `public/<key>.txt` holds the same
 * text. The key is public.
 */
export const KEY = "3d00b2321a227df44d8d7c14acc9ebac";

/** The address where IndexNow checks the key. */
export const KEY_ADDRESS = `https://${HOST}/${KEY}.txt`;

/** The most addresses that IndexNow accepts in one request. */
export const ADDRESS_LIMIT = 10_000;

/**
 * Tells the search engines of IndexNow which pages of arkadic.com changed since
 * the last comparison. It sends nothing if no page changed.
 *
 * @param {string} previousXml The sitemaps of the last comparison, or an empty text before the first one.
 * @param {typeof globalThis.fetch} fetch The function that sends each request.
 * @returns {Promise<{ xml: string, sent: number, compared: number }>} The sitemaps that the next
 *   call needs, the number of addresses in this notice, and
 *   the number of addresses in the sitemaps.
 * @throws {FailedNoticeRequest} If a sitemap, the key file, or IndexNow does not
 *   answer, or answers with an error.
 */
export async function sendNotice(previousXml, fetch) {
	const sitemaps = await Promise.all(
		SITEMAPS.map(async (url) => (await request(fetch, url)).text()),
	);
	const xml = sitemaps.join("");
	const addresses = changedPages(previousXml, xml);
	if (addresses.length > 0) {
		// IndexNow can accept a notice before it checks the key, and drop it later.
		await request(fetch, KEY_ADDRESS);
	}
	for (let start = 0; start < addresses.length; start += ADDRESS_LIMIT) {
		await request(fetch, ENDPOINT, {
			method: "POST",
			headers: { "Content-Type": "application/json; charset=utf-8" },
			body: JSON.stringify({
				host: HOST,
				key: KEY,
				urlList: addresses.slice(start, start + ADDRESS_LIMIT),
			}),
		});
	}
	return {
		xml,
		sent: addresses.length,
		compared: changedPages("", xml).length,
	};
}

/**
 * @param {typeof globalThis.fetch} fetch
 * @param {string} url
 * @param {RequestInit} [init]
 * @returns {Promise<Response>}
 */
async function request(fetch, url, init) {
	let response = null;
	try {
		response = await fetch(url, init);
	} catch (error) {
		throw new FailedNoticeRequest(url, error.message);
	}
	if (!response.ok) {
		throw new FailedNoticeRequest(url, `HTTP ${response.status}`);
	}
	return response;
}
