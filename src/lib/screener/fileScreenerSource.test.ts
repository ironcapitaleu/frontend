import { afterEach, describe, expect, it, vi } from "vitest";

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

/**
 * The fixture file as schema version 3: the third company stopped filing, and
 * the others file now.
 */
function version3With(
	change: (columns: Record<string, unknown>) => void = () => {},
): unknown {
	const file = fixtureWith((columns) => {
		columns.active = [true, true, false, true, true, true];
		columns.latest_filed = [
			"2026-10-31",
			"2026-10-29",
			"2024-02-02",
			"2026-08-27",
			"2026-10-30",
			"2026-10-30",
		];
		change(columns);
	});
	return { ...(file as object), schema_version: 3 };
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
			name: "APPLE INC.",
			currency: "USD",
			latestQuarterEnd: "2026-09-26",
			active: true,
			latestFiled: null,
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

	it("should write the name in capitals without its state tag when the file holds it in mixed case", () => {
		const file = fixtureWith((columns) => {
			(columns.name as unknown[])[0] = "Microsoft Corp /WA/";
		});

		const expectedResult = "MICROSOFT CORP";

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

	it("should read active as false when a file of version 3 marks the company as not active", () => {
		const file = version3With();

		const expectedResult = false;

		const result = parseScreenerFile(file).rows[2].active;

		expect(result).toBe(expectedResult);
	});

	it("should read latest_filed as latestFiled when given a file of version 3", () => {
		const file = version3With();

		const expectedResult = "2024-02-02";

		const result = parseScreenerFile(file).rows[2].latestFiled;

		expect(result).toBe(expectedResult);
	});

	it("should throw an InvalidScreenerFile when a file of version 3 has no active column", () => {
		const file = version3With((columns) => {
			delete columns.active;
		});

		const expectedResult = new InvalidScreenerFile(
			"column active is not an array",
		).message;

		const result = () => parseScreenerFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw an InvalidScreenerFile when a file of version 3 has no latest_filed column", () => {
		const file = version3With((columns) => {
			delete columns.latest_filed;
		});

		const expectedResult = new InvalidScreenerFile(
			"column latest_filed is not an array",
		).message;

		const result = () => parseScreenerFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw an InvalidScreenerFile when an active entry is null", () => {
		const file = version3With((columns) => {
			(columns.active as unknown[])[4] = null;
		});

		const expectedResult = new InvalidScreenerFile(
			"entry 4 of active is not true or false",
		).message;

		const result = () => parseScreenerFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw an InvalidScreenerFile when a latest_filed entry is null", () => {
		const file = version3With((columns) => {
			(columns.latest_filed as unknown[])[0] = null;
		});

		const expectedResult = new InvalidScreenerFile(
			"entry 0 of latest_filed is not a date",
		).message;

		const result = () => parseScreenerFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw an UnequalColumnLengths when the active column is shorter than cik", () => {
		const file = version3With((columns) => {
			(columns.active as unknown[]).pop();
		});

		const expectedResult = new UnequalColumnLengths("active", 5, 6).message;

		const result = () => parseScreenerFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should read the filing status when a version 4 file holds an industry template", () => {
		const fileOfVersion3 = version3With((columns) => {
			columns.template = [
				"industrial",
				"bank",
				"insurer",
				"real_estate",
				"broker_dealer",
				null,
			];
			columns.pretax_margin_ttm = [0.31, null, null, null, null, null];
		});
		const fileOfVersion4 = { ...(fileOfVersion3 as object), schema_version: 4 };

		const expectedResult = "2026-10-31";

		const result = parseScreenerFile(fileOfVersion4).rows[0].latestFiled;

		expect(result).toBe(expectedResult);
	});

	it("should throw an UnexpectedSchemaVersion when the schema version is 5", () => {
		const file = { ...screenerFile, schema_version: 5 };

		const expectedResult = new UnexpectedSchemaVersion(5).message;

		const result = () => parseScreenerFile(file);

		expect(result).toThrow(expectedResult);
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
	afterEach(() => {
		vi.unstubAllGlobals();
	});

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

	it("should download the whole file before the wait when it uses the browser", async () => {
		const steps: string[] = [];
		const body = new ReadableStream(
			{
				pull: (controller) => {
					steps.push("download");
					controller.enqueue(
						new TextEncoder().encode(JSON.stringify(screenerFile)),
					);
					controller.close();
				},
			},
			{ highWaterMark: 0 },
		);
		vi.stubGlobal("fetch", async () => new Response(body));

		const expectedResult = ["download", "wait"];

		await fileScreenerSource().load({
			beforeRead: async () => {
				steps.push("wait");
			},
		});
		const result = steps;

		expect(result).toEqual(expectedResult);
	});

	it("should read the file only after the wait when given one", async () => {
		const steps: string[] = [];
		const source = fileScreenerSource({
			fetchFile: async () => {
				steps.push("request");
				return {
					ok: true,
					status: 200,
					json: async () => {
						steps.push("read");
						return screenerFile;
					},
				};
			},
		});

		const expectedResult = ["request", "wait", "read"];

		await source.load({
			beforeRead: async () => {
				await Promise.resolve();
				steps.push("wait");
			},
		});
		const result = steps;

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
