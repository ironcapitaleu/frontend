import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ENDPOINT } from "./notice.mjs";
import { sendNoticeFromState } from "./state.mjs";

const COMPANY_SITEMAP = "https://arkadic.com/sitemap-companies.xml";
const APPLE =
	"<url><loc>https://arkadic.com/companies/AAPL</loc><lastmod>2026-11-03</lastmod></url>";
const MICROSOFT =
	"<url><loc>https://arkadic.com/companies/MSFT</loc><lastmod>2026-10-28</lastmod></url>";

let folder = "";
let stateFile = "";

beforeEach(async () => {
	folder = await mkdtemp(join(tmpdir(), "index-now-test-"));
	stateFile = join(folder, "last-sitemaps.xml");
});

afterEach(() => rm(folder, { recursive: true }));

/** @param {string} xml @param {number} [noticeStatus] The status of the answer to a notice. */
function fakeFetch(xml, noticeStatus = 200) {
	return async (url) =>
		new Response(url === COMPANY_SITEMAP ? xml : "", {
			status: url === ENDPOINT ? noticeStatus : 200,
		});
}

describe("sendNoticeFromState", () => {
	it("should drop a page from the file when it left the sitemap and no other page changed", async () => {
		await writeFile(stateFile, APPLE + MICROSOFT);

		const expectedResult = APPLE;

		await sendNoticeFromState(stateFile, fakeFetch(APPLE));
		const result = await readFile(stateFile, "utf8");

		expect(result).toBe(expectedResult);
	});

	it("should keep the file when the notice fails", async () => {
		await writeFile(stateFile, APPLE);

		const expectedResult = APPLE;

		await sendNoticeFromState(
			stateFile,
			fakeFetch(APPLE + MICROSOFT, 429),
		).catch(() => null);
		const result = await readFile(stateFile, "utf8");

		expect(result).toBe(expectedResult);
	});

	it("should name every page when the file is missing", async () => {
		const expectedResult = { sent: 2, compared: 2 };

		const result = await sendNoticeFromState(
			stateFile,
			fakeFetch(APPLE + MICROSOFT),
		);

		expect(result).toEqual(expectedResult);
	});
});
