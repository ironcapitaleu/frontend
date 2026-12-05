import { describe, expect, it } from "vitest";

import { goldCompanyFiles } from "../../test/fixtures/company/gold-company-files";
import { goldCompanyList } from "../../test/fixtures/company/gold-company-list";
import servedCompanyList from "../../../scripts/gold-files/fixtures/companies.json?raw";
import { Ticker } from "../domain/ticker";
import type { FetchFile } from "../screener/fileScreenerSource";
import {
	FailedCompanyRequest,
	InvalidCompanyList,
	MissingCompany,
	UnexpectedSchemaVersion,
} from "./errors";
import {
	fileCompanySource,
	GOLD_FILES_URL,
	parseCompanyList,
} from "./fileCompanySource";

/** The fixture files by the URL under {@link GOLD_FILES_URL} where the site serves each. */
const servedFiles: ReadonlyMap<string, unknown> = new Map([
	[`${GOLD_FILES_URL}/companies.json`, goldCompanyList],
	[`${GOLD_FILES_URL}/companies/0000320193.json`, goldCompanyFiles.AAPL],
	[`${GOLD_FILES_URL}/companies/0001652044.json`, goldCompanyFiles.GOOGL],
]);

/** A {@link FetchFile} that serves {@link servedFiles}, answers 404 for any other URL, and records each URL. */
function servingFixtures(requested: string[] = []): FetchFile {
	return async (url) => {
		requested.push(url);
		const body = servedFiles.get(url);
		return {
			ok: body !== undefined,
			status: body === undefined ? 404 : 200,
			json: async () => body,
		};
	};
}

/** A {@link FetchFile} that answers `status` for `failingUrl` and serves the fixtures otherwise. */
function failingAt(failingUrl: string, status: number): FetchFile {
	const serve = servingFixtures();
	return async (url) =>
		url === failingUrl
			? { ok: false, status, json: async () => null }
			: serve(url);
}

/** The fixture list with `change` applied to a copy of it. */
function listWith(change: (file: Record<string, unknown>) => void): unknown {
	const file = structuredClone(goldCompanyList) as Record<string, unknown>;
	change(file);
	return file;
}

describe("fileCompanySource", () => {
	it("should resolve the company file of the CIK that companies.json lists when loaded with a main ticker", async () => {
		const source = fileCompanySource({ fetchFile: servingFixtures() });

		const expectedResult = "Apple Inc.";

		const result = (await source.load(Ticker.parse("AAPL"))).company.name;

		expect(result).toBe(expectedResult);
	});

	it("should resolve the company file of the company when loaded with its second ticker", async () => {
		const source = fileCompanySource({ fetchFile: servingFixtures() });

		const expectedResult = "0001652044";

		const result = (await source.load(Ticker.parse("GOOG"))).company.cik;

		expect(result).toBe(expectedResult);
	});

	it("should resolve the company file of the CIK when loaded with the CIK", async () => {
		const source = fileCompanySource({ fetchFile: servingFixtures() });

		const expectedResult = "Apple Inc.";

		const result = (await source.load(Ticker.parse("0000320193"))).company.name;

		expect(result).toBe(expectedResult);
	});

	it("should resolve a ticker in upper case when the file writes it in lower case", async () => {
		const serve = servingFixtures();
		const lowerCaseList = listWith((list) => {
			(list.columns as { tickers: string[][] }).tickers[0] = ["brk.b"];
		});
		const fetchFile: FetchFile = async (url) =>
			url.endsWith("/companies.json")
				? { ok: true, status: 200, json: async () => lowerCaseList }
				: serve(url);
		const source = fileCompanySource({ fetchFile });

		const expectedResult = "0000320193";

		const result = (await source.load(Ticker.parse("BRK.B"))).company.cik;

		expect(result).toBe(expectedResult);
	});

	it("should list the companies of companies.json when asked for the list", async () => {
		const source = fileCompanySource({ fetchFile: servingFixtures() });

		const expectedResult = parseCompanyList(goldCompanyList);

		const result = await source.listCompanies();

		expect(result).toEqual(expectedResult);
	});

	it("should request companies.json once when asked for the list and then loaded", async () => {
		const requested: string[] = [];
		const source = fileCompanySource({ fetchFile: servingFixtures(requested) });

		const expectedResult = 1;

		await source.listCompanies();
		await source.load(Ticker.parse("AAPL"));
		const result = requested.filter((url) =>
			url.endsWith("/companies.json"),
		).length;

		expect(result).toBe(expectedResult);
	});

	it("should reject with FailedCompanyRequest when companies.json answers 500 to the list", async () => {
		const source = fileCompanySource({
			fetchFile: failingAt(`${GOLD_FILES_URL}/companies.json`, 500),
		});

		const expectedResult = new FailedCompanyRequest("HTTP status 500");

		const result = source.listCompanies();

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should read both files from the base URL when given a base URL", async () => {
		const requested: string[] = [];
		const serve = servingFixtures();
		const fetchFile: FetchFile = async (url) => {
			requested.push(url);
			return serve(url.replace("https://cdn.example", GOLD_FILES_URL));
		};
		const source = fileCompanySource({
			baseUrl: "https://cdn.example",
			fetchFile,
		});

		const expectedResult = [
			"https://cdn.example/companies.json",
			"https://cdn.example/companies/0000320193.json",
		];

		await source.load(Ticker.parse("AAPL"));
		const result = requested;

		expect(result).toEqual(expectedResult);
	});

	it("should request companies.json once when loaded twice", async () => {
		const requested: string[] = [];
		const source = fileCompanySource({ fetchFile: servingFixtures(requested) });

		const expectedResult = 1;

		await source.load(Ticker.parse("AAPL"));
		await source.load(Ticker.parse("GOOGL"));
		const result = requested.filter((url) =>
			url.endsWith("/companies.json"),
		).length;

		expect(result).toBe(expectedResult);
	});

	it("should request companies.json again when the first request failed", async () => {
		let calls = 0;
		const serve = servingFixtures();
		const fetchFile: FetchFile = async (url) => {
			calls += 1;
			if (calls === 1) {
				throw new TypeError("Failed to fetch");
			}
			return serve(url);
		};
		const source = fileCompanySource({ fetchFile });
		await source.load(Ticker.parse("AAPL")).catch(() => null);

		const expectedResult = "0000320193";

		const result = (await source.load(Ticker.parse("AAPL"))).company.cik;

		expect(result).toBe(expectedResult);
	});

	it("should reject with MissingCompany when companies.json does not list the ticker", async () => {
		const source = fileCompanySource({ fetchFile: servingFixtures() });
		const ticker = Ticker.parse("MRDN");

		const expectedResult = new MissingCompany(ticker);

		const result = source.load(ticker);

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should reject with the HTTP status in the reason when companies.json answers with an error status", async () => {
		const source = fileCompanySource({
			fetchFile: failingAt(`${GOLD_FILES_URL}/companies.json`, 503),
		});

		const expectedResult = new FailedCompanyRequest("HTTP status 503");

		const result = source.load(Ticker.parse("AAPL"));

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should reject with the HTTP status in the reason when the company file answers with an error status", async () => {
		const source = fileCompanySource({
			fetchFile: failingAt(`${GOLD_FILES_URL}/companies/0000320193.json`, 404),
		});

		const expectedResult = new FailedCompanyRequest("HTTP status 404");

		const result = source.load(Ticker.parse("AAPL"));

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should reject with the message of the thrown error when the request throws", async () => {
		const source = fileCompanySource({
			fetchFile: async () => {
				throw new TypeError("Failed to fetch");
			},
		});

		const expectedResult = new FailedCompanyRequest("Failed to fetch");

		const result = source.load(Ticker.parse("AAPL"));

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should keep the thrown error as the cause when the request throws", async () => {
		const thrown = new TypeError("Failed to fetch");
		const source = fileCompanySource({
			fetchFile: async () => {
				throw thrown;
			},
		});

		const expectedResult = thrown;

		const result = await source
			.load(Ticker.parse("AAPL"))
			.catch((error: FailedCompanyRequest) => error.cause);

		expect(result).toBe(expectedResult);
	});

	it("should share one request of companies.json when two loads start before it answers", async () => {
		const requested: string[] = [];
		const source = fileCompanySource({ fetchFile: servingFixtures(requested) });

		const expectedResult = 1;

		await Promise.all([
			source.load(Ticker.parse("AAPL")),
			source.load(Ticker.parse("GOOGL")),
		]);
		const result = requested.filter((url) =>
			url.endsWith("/companies.json"),
		).length;

		expect(result).toBe(expectedResult);
	});

	it("should reject with no reason when the request throws a value that is not an error", async () => {
		const source = fileCompanySource({
			fetchFile: async () => {
				throw "offline";
			},
		});

		const expectedResult = new FailedCompanyRequest();

		const result = source.load(Ticker.parse("AAPL"));

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should reject with FailedCompanyRequest when the body is not JSON", async () => {
		const source = fileCompanySource({
			fetchFile: async () => ({
				ok: true,
				status: 200,
				json: async () => {
					throw new SyntaxError("Unexpected token");
				},
			}),
		});

		const expectedResult = new FailedCompanyRequest("Unexpected token");

		const result = source.load(Ticker.parse("AAPL"));

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should reject with the error of the parser when the company file has another schema version", async () => {
		const serve = servingFixtures();
		const fetchFile: FetchFile = async (url) =>
			url.endsWith("/0000320193.json")
				? { ok: true, status: 200, json: async () => ({ schema_version: 1 }) }
				: serve(url);
		const source = fileCompanySource({ fetchFile });

		const expectedResult = new UnexpectedSchemaVersion("1");

		const result = source.load(Ticker.parse("AAPL"));

		await expect(result).rejects.toEqual(expectedResult);
	});
});

describe("parseCompanyList", () => {
	it("should read the main ticker of each company when given the list that the build serves", () => {
		const expectedResult = "GOOGL";

		const result = parseCompanyList(JSON.parse(servedCompanyList)).find(
			(listing) => listing.cik === "0001652044",
		)?.tickers[0];

		expect(result).toBe(expectedResult);
	});

	it("should read the CIK, name and tickers of each company when given the fixture", () => {
		const expectedResult = [
			{ cik: "0000320193", name: "Apple Inc.", tickers: ["AAPL"] },
			{ cik: "0000789019", name: "MICROSOFT CORP", tickers: ["MSFT"] },
			{ cik: "0001018724", name: "AMAZON COM INC", tickers: ["AMZN"] },
			{ cik: "0001045810", name: "NVIDIA CORP", tickers: ["NVDA"] },
			{
				cik: "0001326801",
				name: "Meta Platforms, Inc.",
				tickers: ["META", "METAM"],
			},
			{
				cik: "0001652044",
				name: "Alphabet Inc.",
				tickers: ["GOOGL", "GOOG", "GOOGN", "GOOGM"],
			},
		];

		const result = parseCompanyList(goldCompanyList);

		expect(result).toEqual(expectedResult);
	});

	it("should read an empty list of tickers when a company has no ticker", () => {
		const file = listWith((list) => {
			(list.columns as { tickers: string[][] }).tickers[0] = [];
		});

		const expectedResult: readonly string[] = [];

		const result = parseCompanyList(file)[0].tickers;

		expect(result).toEqual(expectedResult);
	});

	it("should throw InvalidCompanyList when the file is not an object", () => {
		const expectedResult = new InvalidCompanyList("the file is not an object");

		const result = () => parseCompanyList([]);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyList when the schema version is 1", () => {
		const file = listWith((list) => {
			list.schema_version = 1;
		});

		const expectedResult = new InvalidCompanyList("schema_version is not 2");

		const result = () => parseCompanyList(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyList when columns is not an object", () => {
		const file = listWith((list) => {
			list.columns = null;
		});

		const expectedResult = new InvalidCompanyList("columns is not an object");

		const result = () => parseCompanyList(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyList when a column is not an array", () => {
		const file = listWith((list) => {
			(list.columns as Record<string, unknown>).cik = "0000320193";
		});

		const expectedResult = new InvalidCompanyList(
			"columns.cik is not an array",
		);

		const result = () => parseCompanyList(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyList when a CIK has fewer than ten digits", () => {
		const file = listWith((list) => {
			(list.columns as { cik: string[] }).cik[2] = "1018724";
		});

		const expectedResult = new InvalidCompanyList(
			"columns.cik[2] is not a CIK of ten digits",
		);

		const result = () => parseCompanyList(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyList when an entry of tickers holds an empty text", () => {
		const file = listWith((list) => {
			(list.columns as { tickers: string[][] }).tickers[1] = [""];
		});

		const expectedResult = new InvalidCompanyList(
			"columns.tickers[1] is not a list of texts",
		);

		const result = () => parseCompanyList(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyList when a name is an empty text", () => {
		const file = listWith((list) => {
			(list.columns as { name: string[] }).name[3] = "";
		});

		const expectedResult = new InvalidCompanyList(
			"columns.name[3] is not a text",
		);

		const result = () => parseCompanyList(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyList when name is shorter than cik", () => {
		const file = listWith((list) => {
			(list.columns as { name: string[] }).name.pop();
		});

		const expectedResult = new InvalidCompanyList(
			"columns.name has 5 of 6 entries",
		);

		const result = () => parseCompanyList(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyList when tickers is shorter than cik", () => {
		const file = listWith((list) => {
			(list.columns as { tickers: string[][] }).tickers.pop();
		});

		const expectedResult = new InvalidCompanyList(
			"columns.tickers has 5 of 6 entries",
		);

		const result = () => parseCompanyList(file);

		expect(result).toThrow(expectedResult);
	});
});
