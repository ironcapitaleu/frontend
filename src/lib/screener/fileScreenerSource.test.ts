import { describe, expect, it } from "vitest";

import servedScreenerFile from "../../../scripts/gold-files/fixtures/screener.json?raw";
import screenerFile from "../../test/fixtures/screener/screener.json";
import {
	FailedScreenerRequest,
	InvalidScreenerFile,
	UnequalColumnLengths,
	UnexpectedSchemaVersion,
} from "./errors";
import {
	type FetchFile,
	fileScreenerSource,
	parseScreenerFile,
	SCREENER_FILE_URL,
} from "./fileScreenerSource";
import type { ScreenerRow } from "./source";

/** The fixture file with `change` applied to a copy of its columns. */
function fixtureWith(
	change: (columns: Record<string, unknown>) => void,
): unknown {
	const file = structuredClone(screenerFile);
	change(file.columns);
	return file;
}

/** A {@link FetchFile} that answers every request with `status` and `body`. */
function answering(status: number, body: () => Promise<unknown>): FetchFile {
	return async () => ({ ok: status < 400, status, json: body });
}

describe("parseScreenerFile", () => {
	it("should map every column of the first company onto its row when given the fixture", () => {
		const expectedResult: ScreenerRow = {
			cik: "0000320193",
			ticker: "AAPL",
			name: "Apple Inc.",
			currency: "USD",
			latestQuarterEnd: "2026-09-26",
			revenueTtm: 478834000000,
			revenueGrowthTtm: 0.150598,
			grossMarginTtm: 0.487856,
			operatingMarginTtm: 0.3301,
			netIncomeTtm: 132175000000,
			netMarginTtm: 0.276035,
			researchDevelopmentShareTtm: 0.095576,
			freeCashFlowTtm: 136056000000,
			freeCashFlowMarginTtm: 0.28414,
			cashAndInvestments: 56722000000,
			longTermDebt: 68208000000,
			netDebt: 11486000000,
			equity: 112093000000,
			sharesOutstanding: 14532259000,
			sharesChange1y: -0.016313,
		};

		const result = parseScreenerFile(screenerFile).rows[0];

		expect(result).toEqual(expectedResult);
	});

	it("should return one row per company when given the file that the build serves", () => {
		const expectedResult = 6;

		const result = parseScreenerFile(JSON.parse(servedScreenerFile)).rows
			.length;

		expect(result).toBe(expectedResult);
	});

	it("should return one row per company when given the fixture", () => {
		const expectedResult = 6;

		const result = parseScreenerFile(screenerFile).rows.length;

		expect(result).toBe(expectedResult);
	});

	it("should keep a null entry as null when an amount is missing", () => {
		const expectedResult = null;

		const result =
			parseScreenerFile(screenerFile).rows[2].researchDevelopmentShareTtm;

		expect(result).toBe(expectedResult);
	});

	it("should write the name in title case when the file holds it in capitals", () => {
		const file = fixtureWith((columns) => {
			(columns.name as unknown[])[0] = "MICROSOFT CORP /WA/";
		});

		const expectedResult = "Microsoft Corp";

		const result = parseScreenerFile(file).rows[0].name;

		expect(result).toBe(expectedResult);
	});

	it("should keep a null ticker as null when a company has no ticker", () => {
		const file = fixtureWith((columns) => {
			(columns.ticker as unknown[])[0] = null;
		});

		const expectedResult = null;

		const result = parseScreenerFile(file).rows[0].ticker;

		expect(result).toBe(expectedResult);
	});

	it("should return the as_of date as asOf when given the fixture", () => {
		const expectedResult = "2026-12-04";

		const result = parseScreenerFile(screenerFile).asOf;

		expect(result).toBe(expectedResult);
	});

	it("should return no rows when every column is empty", () => {
		const file = fixtureWith((columns) => {
			for (const name of Object.keys(columns)) {
				columns[name] = [];
			}
		});

		const expectedResult = 0;

		const result = parseScreenerFile(file).rows.length;

		expect(result).toBe(expectedResult);
	});

	it("should throw an UnexpectedSchemaVersion when the schema version is 1", () => {
		const file = { ...screenerFile, schema_version: 1 };

		const expectedResult = new UnexpectedSchemaVersion(1).message;

		const result = () => parseScreenerFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw an UnequalColumnLengths when a column is shorter than cik", () => {
		const file = fixtureWith((columns) => {
			(columns.ticker as unknown[]).pop();
		});

		const expectedResult = new UnequalColumnLengths("ticker", 5, 6).message;

		const result = () => parseScreenerFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw an InvalidScreenerFile when a column is missing", () => {
		const file = fixtureWith((columns) => {
			delete columns.equity;
		});

		const expectedResult = new InvalidScreenerFile(
			"column equity is not an array",
		).message;

		const result = () => parseScreenerFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw an InvalidScreenerFile when an amount is a text", () => {
		const file = fixtureWith((columns) => {
			(columns.revenue_ttm as unknown[])[1] = "346445000000";
		});

		const expectedResult = new InvalidScreenerFile(
			"entry 1 of revenue_ttm is not a number or null",
		).message;

		const result = () => parseScreenerFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw an InvalidScreenerFile when a name is null", () => {
		const file = fixtureWith((columns) => {
			(columns.name as unknown[])[3] = null;
		});

		const expectedResult = new InvalidScreenerFile(
			"entry 3 of name is not a text",
		).message;

		const result = () => parseScreenerFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw an InvalidScreenerFile when a share count is negative", () => {
		const file = fixtureWith((columns) => {
			(columns.shares_outstanding as unknown[])[0] = -1;
		});

		const expectedResult = new InvalidScreenerFile(
			"entry 0 of shares_outstanding is not a whole number of at least 0, or null",
		).message;

		const result = () => parseScreenerFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw an InvalidScreenerFile when as_of is not a date", () => {
		const file = { ...screenerFile, as_of: "4 December 2026" };

		const expectedResult = new InvalidScreenerFile("as_of is not a date")
			.message;

		const result = () => parseScreenerFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw an InvalidScreenerFile when columns is an array", () => {
		const file = { ...screenerFile, columns: [] };

		const expectedResult = new InvalidScreenerFile("columns is not an object")
			.message;

		const result = () => parseScreenerFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw an InvalidScreenerFile when the file is null", () => {
		const expectedResult = new InvalidScreenerFile("the file is not an object")
			.message;

		const result = () => parseScreenerFile(null);

		expect(result).toThrow(expectedResult);
	});
});

describe("fileScreenerSource", () => {
	it("should resolve the rows of the file when the request succeeds", async () => {
		const source = fileScreenerSource({
			fetchFile: answering(200, async () => screenerFile),
		});

		const expectedResult = parseScreenerFile(screenerFile);

		const result = await source.load();

		expect(result).toEqual(expectedResult);
	});

	it("should request the served path of the file when given no URL", async () => {
		const requested: string[] = [];
		const fetchFile: FetchFile = async (url) => {
			requested.push(url);
			return { ok: true, status: 200, json: async () => screenerFile };
		};
		const source = fileScreenerSource({ fetchFile });

		const expectedResult = [SCREENER_FILE_URL];

		await source.load();
		const result = requested;

		expect(result).toEqual(expectedResult);
	});

	it("should reject with a FailedScreenerRequest when the status is 404", async () => {
		const source = fileScreenerSource({
			fetchFile: answering(404, async () => null),
		});

		const expectedResult = new FailedScreenerRequest("HTTP status 404");

		const result = source.load();

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should reject with a FailedScreenerRequest that keeps the cause when the request throws", async () => {
		const cause = new TypeError("Failed to fetch");
		const source = fileScreenerSource({
			fetchFile: async () => {
				throw cause;
			},
		});

		const expectedResult = new FailedScreenerRequest("Failed to fetch", cause);

		const result = source.load();

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should reject with a FailedScreenerRequest without a reason when the request throws a non-error", async () => {
		const source = fileScreenerSource({
			fetchFile: async () => {
				throw "offline";
			},
		});

		const expectedResult = new FailedScreenerRequest(null, "offline");

		const result = source.load();

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should reject with a FailedScreenerRequest when the body is not JSON", async () => {
		const cause = new SyntaxError("Unexpected token '<'");
		const source = fileScreenerSource({
			fetchFile: answering(200, async () => {
				throw cause;
			}),
		});

		const expectedResult = new FailedScreenerRequest(
			"Unexpected token '<'",
			cause,
		);

		const result = source.load();

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should reject with an UnexpectedSchemaVersion when the file has schema version 1", async () => {
		const source = fileScreenerSource({
			fetchFile: answering(200, async () => ({
				...screenerFile,
				schema_version: 1,
			})),
		});

		const expectedResult = new UnexpectedSchemaVersion(1);

		const result = source.load();

		await expect(result).rejects.toEqual(expectedResult);
	});
});
