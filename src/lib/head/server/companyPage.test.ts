// @vitest-environment node
// The function runs on Workers, so its tests use the Response of Node, not jsdom.
import { afterEach, describe, expect, it, vi } from "vitest";

import { answerCompanyPage, type CompanyPageHost } from "./companyPage";
import { LISTING_SHARDS, shardOf } from "./listingShard";

const APPLE = {
	cik: "0000320193",
	name: "APPLE INC.",
	tickers: ["AAPL"],
};

const FILES: Readonly<Record<string, string>> = {
	"/": "<head><title>Arkadic</title></head>",
	...Object.fromEntries(
		Array.from({ length: LISTING_SHARDS }, (_, index) => [
			`/data/listings/${index}.json`,
			"{}",
		]),
	),
	[`/data/listings/${shardOf("AAPL")}.json`]: JSON.stringify({ AAPL: APPLE }),
};

/** A host that serves `files`, and answers "as before" without the function. */
function hostOf(files: Readonly<Record<string, string>>): CompanyPageHost {
	return {
		loadAsset: async (path) =>
			path in files
				? new Response(files[path], {
						headers: {
							ETag: '"app"',
							"Content-Length": "36",
							"X-Robots-Tag": "noindex",
						},
					})
				: new Response(null, { status: 404 }),
		answerWithoutFunction: async () => new Response("as before"),
	};
}

describe("answerCompanyPage", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it.each([
		["a known company", "/companies/AAPL", 200],
		["a ticker in lower case", "/companies/aapl", 200],
		["a tab of a known company", "/companies/AAPL/financials", 200],
		["an unknown company", "/companies/ZZZZ", 404],
		["a symbol that is not a ticker", "/companies/a_b", 404],
		["an unknown tab", "/companies/AAPL/nope", 404],
	])(
		"should set the status when the address names %s",
		async (_, path, status) => {
			const expectedResult = status;

			const result = (await answerCompanyPage(path, hostOf(FILES))).status;

			expect(result).toBe(expectedResult);
		},
	);

	it("should name the company in the title when the company is known", async () => {
		const expectedResult =
			"<title>APPLE INC. (AAPL) Financials and SEC Filings | Arkadic</title>";

		const response = await answerCompanyPage("/companies/AAPL", hostOf(FILES));
		const result = await response.text();

		expect(result).toContain(expectedResult);
	});

	it("should keep the headers of the app without its ETag and length when it writes a head", async () => {
		const expectedResult = { etag: null, length: null, robots: "noindex" };

		const { headers } = await answerCompanyPage(
			"/companies/AAPL",
			hostOf(FILES),
		);
		const result = {
			etag: headers.get("ETag"),
			length: headers.get("Content-Length"),
			robots: headers.get("X-Robots-Tag"),
		};

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["the HTML of the app does not load", { ...FILES, "/": undefined }],
		["the shard does not load", { "/": FILES["/"] }],
		[
			"the shard is not JSON",
			{ ...FILES, [`/data/listings/${shardOf("AAPL")}.json`]: "<html>" },
		],
		["the HTML of the app has no head", { ...FILES, "/": "<body></body>" }],
	])("should answer as before when %s", async (_, files) => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const present = Object.fromEntries(
			Object.entries(files).filter(([, text]) => text !== undefined),
		) as Record<string, string>;

		const expectedResult = "as before";

		const response = await answerCompanyPage(
			"/companies/AAPL",
			hostOf(present),
		);
		const result = await response.text();

		expect(result).toBe(expectedResult);
	});

	it("should log the failure when a step fails", async () => {
		const error = vi.spyOn(console, "error").mockImplementation(() => {});

		const expectedResult = "company_page_failure";

		await answerCompanyPage("/companies/AAPL", hostOf({}));
		const result = JSON.parse(String(error.mock.calls[0]?.[0])).event;

		expect(result).toBe(expectedResult);
	});

	it.each(["/companies", "/companies/AAPL/", "/companies/AAPL/filings/x"])(
		"should answer as before when the address is %s",
		async (path) => {
			const expectedResult = "as before";

			const response = await answerCompanyPage(path, hostOf(FILES));
			const result = await response.text();

			expect(result).toBe(expectedResult);
		},
	);
});
