// @vitest-environment node
// The function runs on Workers, so its tests use the Response of Node, not jsdom.
import { afterEach, describe, expect, it, vi } from "vitest";

import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { answerCompanyPage, type CompanyPageHost } from "./companyPage";
import { LISTING_SHARDS, shardOf } from "./listingShard";

const APPLE = {
	cik: "0000320193",
	name: "APPLE INC.",
	filedName: "Apple Inc.",
	tickers: ["AAPL"],
};

const FILES: Readonly<Record<string, string>> = {
	"/app-company":
		'<head><title>Arkadic</title><meta property="og:title" content="Arkadic" /></head><div id="root"></div>',
	"/data/companies/0000320193.json": JSON.stringify(goldCompanyFiles.AAPL),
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

	it("should name the company for the app when the symbol is in lower case", async () => {
		const expectedResult =
			'<meta name="arkadic-company" content="AAPL 0000320193">';

		const response = await answerCompanyPage("/companies/aapl", hostOf(FILES));
		const result = await response.text();

		expect(result).toContain(expectedResult);
	});

	it.each([
		"/companies/AAPL/nope",
		"/companies/AAPL/segments/nope",
		"/companies/ZZZZ",
	])(
		"should not name a company for the app when the address is %s",
		async (path) => {
			const expectedResult = "arkadic-company";

			const response = await answerCompanyPage(path, hostOf(FILES));
			const result = await response.text();

			expect(result).not.toContain(expectedResult);
		},
	);

	it("should name the company and its figures in the title when the company is known", async () => {
		const expectedResult =
			"<title>Apple Inc. (AAPL) Financials: Revenue, Profit, and Free Cash Flow | Arkadic</title>";

		const response = await answerCompanyPage("/companies/AAPL", hostOf(FILES));
		const result = await response.text();

		expect(result).toContain(expectedResult);
	});

	it.each([
		["a known company", "/companies/AAPL", true],
		["an unknown tab", "/companies/AAPL/nope", false],
		["an unknown company", "/companies/ZZZZ", false],
	])(
		"should hold structured data only for a page that exists when the address names %s",
		async (_, path, expectedResult) => {
			const response = await answerCompanyPage(path, hostOf(FILES));
			const result = (await response.text()).includes("application/ld+json");

			expect(result).toBe(expectedResult);
		},
	);

	it("should name the ticker in the structured data when the company is known", async () => {
		const expectedResult = '"propertyID":"ticker","value":"AAPL"';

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
		["the name", "Apple Inc.</h1>"],
		["the revenue", "$478.8B"],
		[
			"a link to a filing",
			"https://www.sec.gov/Archives/edgar/data/320193/000032019326000026/0000320193-26-000026-index.htm",
		],
	])(
		"should hold %s in the body when the company is known",
		async (_, text) => {
			const expectedResult = text;

			const response = await answerCompanyPage(
				"/companies/AAPL",
				hostOf(FILES),
			);
			const result = await response.text();

			expect(result).toContain(expectedResult);
		},
	);

	it.each([
		["does not load", undefined],
		["does not match its schema", "{}"],
	])(
		"should keep the head, the structured data, and the empty body when the company file %s",
		async (_, text) => {
			vi.spyOn(console, "error").mockImplementation(() => {});
			const { "/data/companies/0000320193.json": _file, ...rest } = FILES;
			const files =
				text === undefined
					? rest
					: { ...rest, "/data/companies/0000320193.json": text };

			const expectedResult = {
				title: true,
				structuredData: true,
				emptyBody: true,
			};

			const response = await answerCompanyPage(
				"/companies/AAPL",
				hostOf(files),
			);
			const html = await response.text();
			const result = {
				title: html.includes(
					"<title>Apple Inc. (AAPL) Financials and SEC Filings | Arkadic</title>",
				),
				structuredData: html.includes("application/ld+json"),
				emptyBody: html.includes('<div id="root"></div>'),
			};

			expect(result).toEqual(expectedResult);
		},
	);

	it("should hold the figures of the tab in the body when the address names a tab", async () => {
		const expectedResult = "Greater China";

		const response = await answerCompanyPage(
			"/companies/AAPL/segments",
			hostOf(FILES),
		);
		const result = await response.text();

		expect(result).toContain(expectedResult);
	});

	it("should hold the lines of the balance sheet in the body when the address names it", async () => {
		const expectedResult = "Current liabilities";

		const response = await answerCompanyPage(
			"/companies/AAPL/balance-sheet",
			hostOf(FILES),
		);
		const result = await response.text();

		expect(result).toContain(expectedResult);
	});

	it("should keep the body empty when the tab is unknown", async () => {
		const expectedResult = '<div id="root"></div>';

		const response = await answerCompanyPage(
			"/companies/AAPL/nope",
			hostOf(FILES),
		);
		const result = await response.text();

		expect(result).toContain(expectedResult);
	});

	it.each([
		[
			"the HTML of the app does not load",
			{ ...FILES, "/app-company": undefined },
		],
		["the shard does not load", { "/app-company": FILES["/app-company"] }],
		[
			"the shard is not JSON",
			{ ...FILES, [`/data/listings/${shardOf("AAPL")}.json`]: "<html>" },
		],
		[
			"the HTML of the app has no head",
			{ ...FILES, "/app-company": "<body></body>" },
		],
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

	it.each(["/companies", "/companies/AAPL/", "/companies/AAPL/segments/x/y"])(
		"should answer as before when the address is %s",
		async (path) => {
			const expectedResult = "as before";

			const response = await answerCompanyPage(path, hostOf(FILES));
			const result = await response.text();

			expect(result).toBe(expectedResult);
		},
	);
});
