import { describe, expect, it } from "vitest";

import { goldCompanyFiles } from "../../test/fixtures/company/gold-company-files";
import {
	minimalCompanyFile,
	minimalMetrics,
} from "../../test/fixtures/company/minimal-company-file";
import {
	InvalidCompanyFile,
	UnequalColumnLengths,
	UnexpectedSchemaVersion,
} from "./errors";
import { parseCompanyFile } from "./parseCompanyFile";

describe("parseCompanyFile on the gold fixtures", () => {
	it.each(Object.entries(goldCompanyFiles))(
		"should read the main ticker when it parses the file of %s",
		(ticker, json) => {
			const expectedResult = ticker;

			const result = parseCompanyFile(json).company.tickers[0];

			expect(result).toBe(expectedResult);
		},
	);

	it("should label the latest fiscal year of NVIDIA by its January year end when it parses the file", () => {
		const expectedResult = { endsOn: "2026-01-25", label: "FY2026" };

		const result = parseCompanyFile(goldCompanyFiles.NVDA).financials.annual
			.periods[12];

		expect(result).toEqual(expectedResult);
	});

	it("should label the latest quarter of NVIDIA by its January year end when it parses the file", () => {
		const expectedResult = { endsOn: "2026-07-26", label: "Q2 FY2027" };

		const result = parseCompanyFile(goldCompanyFiles.NVDA).financials.quarterly
			.periods[50];

		expect(result).toEqual(expectedResult);
	});

	it("should keep a null as null when a quarter has no capital expenditures", () => {
		const expectedResult = null;

		const result = parseCompanyFile(
			goldCompanyFiles.AAPL,
		).financials.quarterly.line("CapitalExpenditures")[0];

		expect(result).toBe(expectedResult);
	});

	it("should read all null when the company does not report a line", () => {
		const file = parseCompanyFile(goldCompanyFiles.AMZN);

		const expectedResult = file.financials.annual.periods.map(() => null);

		const result = file.financials.annual.line("ResearchDevelopment");

		expect(result).toEqual(expectedResult);
	});

	it("should keep a null metric as null when an input of the metric is missing", () => {
		const expectedResult = null;

		const result = parseCompanyFile(goldCompanyFiles.AMZN).financials.annual
			.metrics.researchDevelopmentShare[11];

		expect(result).toBe(expectedResult);
	});

	it("should mark a derived quarter when the file flags it", () => {
		const expectedResult = true;

		const result = parseCompanyFile(
			goldCompanyFiles.AAPL,
		).financials.quarterly.derived("CapitalExpenditures")[1];

		expect(result).toBe(expectedResult);
	});

	it("should read the latest filing as a row when it parses the file of Apple", () => {
		const expectedResult = {
			accessionNumber: "0000320193-26-000026",
			form: "10-K",
			filedOn: "2026-11-03",
			periodOfReport: "2026-09-26",
			fiscalYear: 2026,
			fiscalPeriod: "FY",
		};

		const result = parseCompanyFile(goldCompanyFiles.AAPL).filings.at(-1);

		expect(result).toEqual(expectedResult);
	});

	it("should read the segment names when it parses the file of Meta", () => {
		const expectedResult = ["Family of Apps", "Reality Labs"];

		const result = parseCompanyFile(
			goldCompanyFiles.META,
		).segments.segments.map((segment) => segment.name);

		expect(result).toEqual(expectedResult);
	});
});

describe("parseCompanyFile on a made-up file", () => {
	it("should read the company and the date of the data when the file is valid", () => {
		const expectedResult = {
			cik: "0000000001",
			name: "EXAMPLE CORP",
			tickers: ["EXMP"],
			currency: "USD",
			fiscalYearEndMonth: 1,
			sic: null,
			asOf: "2026-12-04",
		};

		const result = parseCompanyFile(minimalCompanyFile()).company;

		expect(result).toEqual(expectedResult);
	});

	it("should label each share count as a quarter when the file is valid", () => {
		const expectedResult = [
			{
				period: { endsOn: "2025-10-26", label: "Q3 FY2026" },
				sharesOutstanding: 1000,
				splitFactor: 1,
			},
			{
				period: { endsOn: "2026-01-25", label: "Q4 FY2026" },
				sharesOutstanding: 1010,
				splitFactor: 1,
			},
		];

		const result = parseCompanyFile(minimalCompanyFile()).shares;

		expect(result).toEqual(expectedResult);
	});

	it("should keep a segment loss, a zero, and a null when the file is valid", () => {
		const expectedResult = {
			member: "exmp:WidgetsMember",
			name: "Widgets",
			revenue: [60, -5],
			operatingIncome: [null, 0],
		};

		const result = parseCompanyFile(minimalCompanyFile()).segments.segments[0];

		expect(result).toEqual(expectedResult);
	});

	it("should label the segment years as fiscal years when the file is valid", () => {
		const expectedResult = ["FY2025", "FY2026"];

		const result = parseCompanyFile(
			minimalCompanyFile(),
		).segments.fiscalYears.map((year) => year.label);

		expect(result).toEqual(expectedResult);
	});

	it("should list the concepts that the company reports when the file is valid", () => {
		const expectedResult = ["Revenue"];

		const result = parseCompanyFile(minimalCompanyFile()).financials.annual
			.concepts;

		expect(result).toEqual(expectedResult);
	});

	it("should read no derived quarter when a line has no derived flags", () => {
		const expectedResult = [false, false];

		const result = parseCompanyFile(
			minimalCompanyFile(),
		).financials.annual.derived("Revenue");

		expect(result).toEqual(expectedResult);
	});

	it("should read each metric from its gold field when the file is valid", () => {
		const expectedResult = {
			grossMargin: [0.1, 0.11],
			operatingMargin: [0.2, 0.21],
			netMargin: [0.3, 0.31],
			researchDevelopmentShare: [0.4, 0.41],
			freeCashFlow: [5, 6],
			freeCashFlowMargin: [0.5, 0.51],
			shareholderReturns: [7, 8],
			cashAndInvestments: [9, 10],
			revenueGrowth: [null, 0.6],
		};

		const result = parseCompanyFile(minimalCompanyFile()).financials.annual
			.metrics;

		expect(result).toEqual(expectedResult);
	});

	it("should name the year of the annual label when a quarter ends with a year that ends in the first days of a month", () => {
		const file = minimalCompanyFile();
		file.financials.annual.period_ends = ["2025-01-04", "2026-01-03"];
		file.financials.quarterly.period_ends = ["2025-10-04", "2026-01-03"];

		const expectedResult = ["Q3 FY2025", "Q4 FY2025"];

		const result = parseCompanyFile(file).financials.quarterly.periods.map(
			(period) => period.label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should take the year end month from the annual periods when the fiscal year end month is null", () => {
		const file = minimalCompanyFile();
		file.company.fiscal_year_end_month = null;

		const expectedResult = ["Q3 FY2026", "Q4 FY2026"];

		const result = parseCompanyFile(file).financials.quarterly.periods.map(
			(period) => period.label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should count calendar quarters when the file has no annual period and no fiscal year end month", () => {
		const file = minimalCompanyFile();
		file.company.fiscal_year_end_month = null;
		file.financials.annual = {
			period_ends: [],
			lines: { Revenue: [] },
			derived: {},
			metrics: minimalMetrics(0),
		};

		const expectedResult = ["Q4 FY2025", "Q1 FY2026"];

		const result = parseCompanyFile(file).financials.quarterly.periods.map(
			(period) => period.label,
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("parseCompanyFile errors", () => {
	it("should throw UnexpectedSchemaVersion when the schema version is 2", () => {
		const file = { ...minimalCompanyFile(), schema_version: 2 };

		const expectedResult = UnexpectedSchemaVersion;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should name the version it found when the schema version is 2", () => {
		const file = { ...minimalCompanyFile(), schema_version: 2 };

		const expectedResult =
			"[UnexpectedSchemaVersion] The company file has a schema version other than 1, Input: '2'";

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw UnexpectedSchemaVersion when the schema version is missing", () => {
		const { schema_version: _, ...file } = minimalCompanyFile();

		const expectedResult = UnexpectedSchemaVersion;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw UnequalColumnLengths when a line is shorter than the periods", () => {
		const file = minimalCompanyFile();
		file.financials.annual.lines.Revenue = [100];

		const expectedResult = UnequalColumnLengths;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw UnequalColumnLengths when a derived column is longer than the periods", () => {
		const file = minimalCompanyFile();
		file.financials.quarterly.derived.Revenue = [false, true, false];

		const expectedResult = UnequalColumnLengths;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw UnequalColumnLengths when a metric is shorter than the periods", () => {
		const file = minimalCompanyFile();
		file.financials.annual.metrics.gross_margin = [0.1];

		const expectedResult = UnequalColumnLengths;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw UnequalColumnLengths when the split factors are shorter than the dates", () => {
		const file = minimalCompanyFile();
		file.shares.split_factor = [1];

		const expectedResult = UnequalColumnLengths;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw UnequalColumnLengths when a segment has more values than fiscal years", () => {
		const file = minimalCompanyFile();
		file.segments.segments[0].revenue = [60, -5, 7];

		const expectedResult = UnequalColumnLengths;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw UnequalColumnLengths when a filings column is shorter than the accession numbers", () => {
		const file = minimalCompanyFile();
		file.filings.form = [];

		const expectedResult = UnequalColumnLengths;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should name the short column when a line is shorter than the periods", () => {
		const file = minimalCompanyFile();
		file.financials.annual.lines.Revenue = [100];

		const expectedResult =
			"[UnequalColumnLengths] Two columns of one table differ in length, Reason: 'financials.annual.lines.Revenue has 1 of 2 entries'";

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyFile when the input is not an object", () => {
		const expectedResult = InvalidCompanyFile;

		const result = () => parseCompanyFile("not a file");

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyFile when a section is missing", () => {
		const { segments: _, ...file } = minimalCompanyFile();

		const expectedResult = InvalidCompanyFile;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyFile when a value is text where a number belongs", () => {
		const file = minimalCompanyFile();
		file.financials.quarterly.lines.Revenue = [20, "30" as unknown as number];

		const expectedResult =
			"[InvalidCompanyFile] The company file does not match schema version 1, Reason: 'financials.quarterly.lines.Revenue[1] is not a number'";

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyFile when a period end is not a real date", () => {
		const file = minimalCompanyFile();
		file.financials.annual.period_ends = ["2025-01-26", "2026-02-30"];

		const expectedResult = InvalidCompanyFile;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyFile when a filing has an unknown form", () => {
		const file = minimalCompanyFile();
		file.filings.form = ["8-K"];

		const expectedResult = InvalidCompanyFile;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyFile when the fiscal year end month is 13", () => {
		const file = minimalCompanyFile();
		file.company.fiscal_year_end_month = 13;

		const expectedResult = InvalidCompanyFile;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyFile when a derived flag is not a boolean", () => {
		const file = minimalCompanyFile();
		file.financials.quarterly.derived.Revenue = [
			false,
			1 as unknown as boolean,
		];

		const expectedResult = InvalidCompanyFile;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});
});
