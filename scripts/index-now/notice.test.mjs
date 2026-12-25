import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
	ADDRESS_LIMIT,
	ENDPOINT,
	KEY,
	KEY_ADDRESS,
	sendNotice,
} from "./notice.mjs";

const FIXED_SITEMAP = "https://arkadic.com/sitemap.xml";
const COMPANY_SITEMAP = "https://arkadic.com/sitemap-companies.xml";

/** @param {string} symbol @param {string} date */
function entry(symbol, date) {
	return `<url><loc>https://arkadic.com/companies/${symbol}</loc><lastmod>${date}</lastmod></url>`;
}

/**
 * Serves a sitemap of company pages and one of the fixed pages, and keeps each
 * notice.
 *
 * @param {string} xml
 * @param {Record<string, number>} [statuses] The status of an address that does not answer 200.
 * @param {string} [fixedXml] The sitemap of the fixed pages.
 */
function fakeSite(xml, statuses = {}, fixedXml = "") {
	const bodies = { [COMPANY_SITEMAP]: xml, [FIXED_SITEMAP]: fixedXml };
	const notices = [];
	const fetch = async (url, init) => {
		if (url === ENDPOINT && init.method === "POST") {
			notices.push(JSON.parse(init.body));
		}
		return new Response(bodies[url] ?? "", { status: statuses[url] ?? 200 });
	};
	return { fetch, notices };
}

describe("sendNotice", () => {
	it("should name only the new and the changed page when the last comparison holds others", async () => {
		const same = entry("AAPL", "2026-11-03");
		const { fetch, notices } = fakeSite(
			same + entry("MSFT", "2026-10-28") + entry("NEW", "2026-12-01"),
		);

		const expectedResult = [
			{
				host: "arkadic.com",
				key: KEY,
				urlList: [
					"https://arkadic.com/companies/MSFT",
					"https://arkadic.com/companies/NEW",
				],
			},
		];

		await sendNotice(same + entry("MSFT", "2026-07-29"), fetch);
		const result = notices;

		expect(result).toEqual(expectedResult);
	});

	it("should name a fixed page when its entry spans several lines and has no date", async () => {
		const { fetch, notices } = fakeSite(
			"",
			{},
			"<url>\n  <loc>https://arkadic.com/about</loc>\n</url>",
		);

		const expectedResult = ["https://arkadic.com/about"];

		await sendNotice("", fetch);
		const result = notices.flatMap(({ urlList }) => urlList);

		expect(result).toEqual(expectedResult);
	});

	it("should send nothing when no page changed since the last comparison", async () => {
		const { fetch, notices } = fakeSite(entry("AAPL", "2026-11-03"));

		const expectedResult = [];

		const { xml } = await sendNotice(entry("AAPL", "2026-11-03"), fetch);
		await sendNotice(xml, fetch);
		const result = notices;

		expect(result).toEqual(expectedResult);
	});

	it("should split the notice when more pages changed than one request accepts", async () => {
		const { fetch, notices } = fakeSite(
			Array.from({ length: ADDRESS_LIMIT + 1 }, (_, index) =>
				entry(`A${index}`, "2026-11-03"),
			).join(""),
		);

		const expectedResult = [ADDRESS_LIMIT, 1];

		await sendNotice("", fetch);
		const result = notices.map(({ urlList }) => urlList.length);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["a sitemap", COMPANY_SITEMAP, 404],
		["the key file", KEY_ADDRESS, 404],
		["IndexNow", ENDPOINT, 429],
	])("should throw when %s answers with an error", async (_, url, status) => {
		const { fetch } = fakeSite(entry("AAPL", "2026-11-03"), { [url]: status });

		const expectedResult = `[FailedNoticeRequest] The request to '${url}' failed, Reason: 'HTTP ${status}'`;

		const result = sendNotice("", fetch);

		await expect(result).rejects.toThrow(expectedResult);
	});

	it("should send no notice when the key file is missing", async () => {
		const { fetch, notices } = fakeSite(entry("AAPL", "2026-11-03"), {
			[KEY_ADDRESS]: 404,
		});

		const expectedResult = [];

		await sendNotice("", fetch).catch(() => null);
		const result = notices;

		expect(result).toEqual(expectedResult);
	});

	it("should name the address in the error when the network fails", async () => {
		const fetch = async () => {
			throw new Error("fetch failed");
		};

		const expectedResult = `[FailedNoticeRequest] The request to '${FIXED_SITEMAP}' failed, Reason: 'fetch failed'`;

		const result = sendNotice("", fetch);

		await expect(result).rejects.toThrow(expectedResult);
	});
});

describe("KEY", () => {
	it("should equal the text of its file when the build serves `public/`", () => {
		const expectedResult = KEY;

		const result = readFileSync(`public/${KEY}.txt`, "utf8");

		expect(result).toBe(expectedResult);
	});
});
