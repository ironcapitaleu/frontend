import { describe, expect, it } from "vitest";

import { goldCompanyFiles } from "../../test/fixtures/company/gold-company-files";
import { goldCompanyList } from "../../test/fixtures/company/gold-company-list";
import { goldStatementLayouts } from "../../test/fixtures/company/gold-statement-layouts";
import { provenanceCompanyFile } from "../../test/fixtures/company/provenance-company-file";
import servedCompanyList from "../../../scripts/gold-files/fixtures/companies.json?raw";
import { Ticker } from "../domain/ticker";
import type { FetchFile } from "../screener/fileScreenerSource";
import {
	FailedCompanyRequest,
	InvalidCompanyFile,
	InvalidCompanyList,
	MissingCompany,
	UnexpectedSchemaVersion,
} from "./errors";
import {
	fileCompanySource,
	LISTED_COMPANIES_FILE,
	parseCompanyList,
	parseCompanyListings,
} from "./fileCompanySource";
import { GOLD_FILES_URL } from "./goldFilePaths";
import { parseCompanyFile, parseCompanyOrigins } from "./parseCompanyFile";

/** The fixture files by the URL under {@link GOLD_FILES_URL} where the site serves each. */
const servedFiles: ReadonlyMap<string, unknown> = new Map([
	[`${GOLD_FILES_URL}/companies.json`, goldCompanyList],
	[`${GOLD_FILES_URL}/layouts.json`, goldStatementLayouts],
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

describe("fileCompanySource on the origins of values", () => {
	const FACTS_PATH = "facts/147.json";
	const { provenance, ...withoutFacts } = provenanceCompanyFile();
	const separate = parseCompanyFile({
		...withoutFacts,
		provenance_path: FACTS_PATH,
	});

	/** A facts file with the company and a second one without facts. */
	const factsFile = {
		"0000000147": { ...provenance, values: [] },
		[separate.company.cik]: provenance,
	};

	/** A {@link FetchFile} that serves `body` with `status`, and records each URL. */
	function servingFacts(
		requested: string[] = [],
		status = 200,
		body: unknown = factsFile,
	): FetchFile {
		return async (url) => {
			requested.push(url);
			return { ok: status === 200, status, json: async () => body };
		};
	}

	it("should resolve the origins of the company when the facts file holds two companies", async () => {
		const source = fileCompanySource({ fetchFile: servingFacts() });

		const expectedResult = parseCompanyOrigins(provenance);

		const result = await source.origins(separate);

		expect(result).toEqual(expectedResult);
	});

	it("should request the path under the base URL when the company file names one", async () => {
		const requested: string[] = [];
		const source = fileCompanySource({ fetchFile: servingFacts(requested) });

		const expectedResult = [`${GOLD_FILES_URL}/${FACTS_PATH}`];

		await source.origins(separate);
		const result = requested;

		expect(result).toEqual(expectedResult);
	});

	it("should request the facts file once when two cards ask with the same company file", async () => {
		const requested: string[] = [];
		const source = fileCompanySource({ fetchFile: servingFacts(requested) });

		const expectedResult = [`${GOLD_FILES_URL}/${FACTS_PATH}`];

		await source.origins(separate);
		await source.origins(separate);
		const result = requested;

		expect(result).toEqual(expectedResult);
	});

	it("should request the new facts file when a new company file names another path", async () => {
		const requested: string[] = [];
		const source = fileCompanySource({ fetchFile: servingFacts(requested) });
		const republished = parseCompanyFile({
			...withoutFacts,
			provenance_path: "facts/148.json",
		});

		const expectedResult = [
			`${GOLD_FILES_URL}/${FACTS_PATH}`,
			`${GOLD_FILES_URL}/facts/148.json`,
		];

		await source.origins(separate);
		await source.origins(republished);
		const result = requested;

		expect(result).toEqual(expectedResult);
	});

	it("should request the facts file again when the first request failed", async () => {
		const requested: string[] = [];
		const source = fileCompanySource({
			fetchFile: servingFacts(requested, 404),
		});

		const expectedResult = 2;

		await source.origins(separate).catch(() => null);
		await source.origins(separate).catch(() => null);
		const result = requested.length;

		expect(result).toBe(expectedResult);
	});

	it("should request nothing when the company file includes the facts", async () => {
		const requested: string[] = [];
		const source = fileCompanySource({ fetchFile: servingFacts(requested) });

		const expectedResult: string[] = [];

		await source.origins(parseCompanyFile(provenanceCompanyFile()));
		const result = requested;

		expect(result).toEqual(expectedResult);
	});

	it("should reject with InvalidCompanyFile when the facts file does not hold the company", async () => {
		const source = fileCompanySource({ fetchFile: servingFacts([], 200, {}) });

		const expectedResult = new InvalidCompanyFile("provenance", "an object");

		const result = source.origins(separate);

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should reject with FailedCompanyRequest when the facts file is missing", async () => {
		const source = fileCompanySource({ fetchFile: servingFacts([], 404) });

		const expectedResult = new FailedCompanyRequest("HTTP status 404");

		const result = source.origins(separate);

		await expect(result).rejects.toEqual(expectedResult);
	});
});

describe("fileCompanySource", () => {
	it("should request the list that listFile names when a source has one", async () => {
		const requested: string[] = [];
		const source = fileCompanySource({
			listFile: LISTED_COMPANIES_FILE,
			fetchFile: servingFixtures(requested),
		});

		const expectedResult = ["/data/listed-companies.json"];

		await source.list().catch(() => null);
		const result = requested;

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["AAPL", ["/data/companies/0000320193.json"]],
		["MSFT", ["/data/companies.json", "/data/companies/0000789019.json"]],
	])(
		"should ask the list for the CIK of %s only when the host named another company",
		async (ticker, files) => {
			const requested: string[] = [];
			const source = fileCompanySource({
				fetchFile: servingFixtures(requested),
				served: { symbol: "AAPL", cik: "0000320193" },
			});

			const expectedResult = files;

			await source.load(Ticker.parse(ticker)).catch(() => null);
			const result = requested;

			expect(result).toEqual(expectedResult);
		},
	);

	it("should resolve the company file of the CIK that companies.json lists when loaded with a main ticker", async () => {
		const source = fileCompanySource({ fetchFile: servingFixtures() });

		const expectedResult = "APPLE INC.";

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

		const expectedResult = "APPLE INC.";

		const result = (await source.load(Ticker.parse("0000320193"))).company.name;

		expect(result).toBe(expectedResult);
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

	it("should load the file of the second company when another company loaded before", async () => {
		const source = fileCompanySource({ fetchFile: servingFixtures() });
		await source.load(Ticker.parse("AAPL"));

		const expectedResult = "0001652044";

		const file = await source.load(Ticker.parse("GOOGL"));
		const result = file.company.cik;

		expect(result).toBe(expectedResult);
	});

	it("should request a company file once when the page and the head load the same company", async () => {
		const requested: string[] = [];
		const source = fileCompanySource({ fetchFile: servingFixtures(requested) });

		const expectedResult = 1;

		await Promise.all([
			source.load(Ticker.parse("GOOGL")),
			source.load(Ticker.parse("GOOG")),
		]);
		const result = requested.filter((url) =>
			url.includes("/companies/"),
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
	it("should map the main ticker of each company when given the list that the build serves", () => {
		const expectedResult = "0001652044";

		const result = parseCompanyList(JSON.parse(servedCompanyList)).get("GOOGL");

		expect(result).toBe(expectedResult);
	});

	it("should map every ticker and every CIK of the fixture to its CIK when given the fixture", () => {
		const expectedResult = [
			["0000320193", "0000320193"],
			["AAPL", "0000320193"],
			["0000789019", "0000789019"],
			["MSFT", "0000789019"],
			["0001018724", "0001018724"],
			["AMZN", "0001018724"],
			["0001045810", "0001045810"],
			["NVDA", "0001045810"],
			["0001326801", "0001326801"],
			["META", "0001326801"],
			["METAM", "0001326801"],
			["0001652044", "0001652044"],
			["GOOGL", "0001652044"],
			["GOOG", "0001652044"],
			["GOOGN", "0001652044"],
			["GOOGM", "0001652044"],
		];

		const result = [...parseCompanyList(goldCompanyList)];

		expect(result).toEqual(expectedResult);
	});

	it("should map a ticker in upper case when the file writes it in lower case", () => {
		const file = listWith((list) => {
			(list.columns as { tickers: string[][] }).tickers[0] = ["brk.b"];
		});

		const expectedResult = "0000320193";

		const result = parseCompanyList(file).get("BRK.B");

		expect(result).toBe(expectedResult);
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

describe("parseCompanyListings", () => {
	it("should list the CIK, both forms of the name and the tickers of Alphabet when given the fixture list", () => {
		const expectedResult = {
			cik: "0001652044",
			name: "ALPHABET INC.",
			filedName: "Alphabet Inc.",
			tickers: ["GOOGL", "GOOG", "GOOGN", "GOOGM"],
		};

		const result = parseCompanyListings(goldCompanyList)[5];

		expect(result).toEqual(expectedResult);
	});

	it("should write the name in capitals without its state tag when the list holds it in mixed case", () => {
		const file = listWith((list) => {
			(list.columns as { name: string[] }).name[0] = "Microsoft Corp /WA/";
		});

		const expectedResult = "MICROSOFT CORP";

		const result = parseCompanyListings(file)[0].name;

		expect(result).toBe(expectedResult);
	});

	it("should list no ticker when a company has none", () => {
		const file = listWith((list) => {
			(list.columns as { tickers: string[][] }).tickers[0] = [];
		});

		const expectedResult: readonly string[] = [];

		const result = parseCompanyListings(file)[0].tickers;

		expect(result).toEqual(expectedResult);
	});

	it("should throw InvalidCompanyList when the name column is shorter than the tickers", () => {
		const file = listWith((list) => {
			(list.columns as { name: string[] }).name.pop();
		});

		const expectedResult = new InvalidCompanyList(
			"columns.name has 5 of 6 entries",
		);

		const result = () => parseCompanyListings(file);

		expect(result).toThrow(expectedResult);
	});
});

describe("fileCompanySource list", () => {
	it("should list the six companies of companies.json when it lists the companies", async () => {
		const source = fileCompanySource({ fetchFile: servingFixtures() });

		const expectedResult = 6;

		const result = (await source.list()).length;

		expect(result).toBe(expectedResult);
	});

	it("should request companies.json once when it lists the companies and then loads one", async () => {
		const requested: string[] = [];
		const source = fileCompanySource({ fetchFile: servingFixtures(requested) });

		const expectedResult = 1;

		await source.list();
		await source.load(Ticker.parse("AAPL"));
		const result = requested.filter((url) =>
			url.endsWith("/companies.json"),
		).length;

		expect(result).toBe(expectedResult);
	});
});

describe("fileCompanySource layouts", () => {
	it("should give the first row of a bank when it reads layouts.json", async () => {
		const source = fileCompanySource({ fetchFile: servingFixtures() });

		const expectedResult = "Interest income";

		const result = (await source.layouts()).bank.income[0].label;

		expect(result).toBe(expectedResult);
	});

	it("should request layouts.json once when it reads the layouts twice", async () => {
		const requested: string[] = [];
		const source = fileCompanySource({ fetchFile: servingFixtures(requested) });

		const expectedResult = ["/data/layouts.json"];

		await source.layouts();
		await source.layouts();
		const result = requested;

		expect(result).toEqual(expectedResult);
	});

	it("should reject with FailedCompanyRequest when layouts.json is missing", async () => {
		const source = fileCompanySource({
			fetchFile: failingAt(`${GOLD_FILES_URL}/layouts.json`, 404),
		});

		const expectedResult = new FailedCompanyRequest("HTTP status 404");

		const result = source.layouts();

		await expect(result).rejects.toThrow(expectedResult);
	});
});
