import { describe, expect, it } from "vitest";

import { annualOnlyCompanyFile } from "../../test/fixtures/company/annual-only-company-file";
import { goldCompanyFiles } from "../../test/fixtures/company/gold-company-files";
import {
	minimalCompanyFile,
	minimalMetrics,
} from "../../test/fixtures/company/minimal-company-file";
import { provenanceCompanyFile } from "../../test/fixtures/company/provenance-company-file";
import { shareClassesCompanyFile } from "../../test/fixtures/company/share-classes-company-file";
import {
	exampleShareCounts,
	shareCountsCompanyFile,
} from "../../test/fixtures/company/share-counts-company-file";
import {
	dependentCompanies,
	largeCustomers,
} from "../../test/fixtures/company/with-large-customers";
import type {
	FiledShareCount,
	LargeCustomer,
	ShareClass,
	ShareSplit,
	ValueOrigin,
} from "./companyFile";
import {
	InvalidCompanyFile,
	UnequalColumnLengths,
	UnexpectedSchemaVersion,
} from "./errors";
import { parseCompanyFile, parseCompanyOrigins } from "./parseCompanyFile";

/** The company files that the build serves under `/data/companies/`, as text, by path. */
const servedCompanyFiles = import.meta.glob<string>(
	"../../../scripts/gold-files/fixtures/companies/*.json",
	{ eager: true, query: "?raw", import: "default" },
);

/** Empties the annual block of `file`, as for a company with no 10-K yet. */
function withoutAnnualPeriods(file: ReturnType<typeof minimalCompanyFile>) {
	file.financials.annual = {
		period_ends: [],
		lines: { Revenue: [] },
		derived: {},
		metrics: minimalMetrics(0),
	};
	return file;
}

describe("parseCompanyFile on a foreign company", () => {
	it.each(["20-F", "20-F/A", "40-F", "40-F/A"])(
		"should keep the form when the company files a report on form %s",
		(form) => {
			const json = minimalCompanyFile();
			json.filings.form = [form];

			const expectedResult = form;

			const result = parseCompanyFile(json).filings[0].form;

			expect(result).toBe(expectedResult);
		},
	);

	it("should label the share counts by fiscal year when the file has no quarters", () => {
		const json = annualOnlyCompanyFile("EUR");

		const expectedResult = { endsOn: "2026-09-26", label: "FY2026" };

		const result = parseCompanyFile(json).shares.at(-1)?.period;

		expect(result).toEqual(expectedResult);
	});

	it("should label a share count between two year ends by its quarter when the file has no quarters", () => {
		const json = annualOnlyCompanyFile("EUR");
		json.shares.period_ends[12] = "2026-03-28";

		const expectedResult = "Q2 FY2026";

		const result = parseCompanyFile(json).shares.at(-1)?.period.label;

		expect(result).toBe(expectedResult);
	});
});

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

	it("should read the axis and the name of each segment when it parses the file of Meta", () => {
		const expectedResult = [
			"business Family of Apps",
			"business Reality Labs",
			"geographic Asia-Pacific",
			"geographic Europe",
			"geographic Rest of World",
			"geographic United States",
			"geographic US & Canada",
		];

		const result = parseCompanyFile(
			goldCompanyFiles.META,
		).segments.segments.map((segment) => `${segment.axis} ${segment.name}`);

		expect(result).toEqual(expectedResult);
	});
});

describe("parseCompanyFile on the files that the build serves", () => {
	it.each(Object.entries(servedCompanyFiles))(
		"should parse %s when the build serves it",
		(path, text) => {
			const expectedResult = path.match(/(\d{10})\.json$/)?.[1];

			const result = parseCompanyFile(JSON.parse(text)).company.cik;

			expect(result).toBe(expectedResult);
		},
	);
});

describe("parseCompanyFile on a made-up file", () => {
	it("should read the company and the date of the data when the file is valid", () => {
		const expectedResult = {
			cik: "0000000001",
			name: "EXAMPLE CORP",
			filedName: "EXAMPLE CORP",
			tickers: ["EXMP"],
			currency: "USD",
			fiscalYearEndMonth: 1,
			sic: null,
			template: null,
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

	it("should read each share class with a null where it has no count when the file holds shares.classes", () => {
		const file = shareClassesCompanyFile();

		const expectedResult = [
			{
				member: "CommonClassA",
				name: "Class A",
				sharesOutstanding: [null, 600, 605, 610, 615, 620],
			},
			{
				member: "CommonClassB",
				name: "Class B",
				sharesOutstanding: [null, 300, 298, 296, null, 290],
			},
			{
				member: "CommonClassC",
				name: "Common Class C",
				sharesOutstanding: [null, 100, 100, 101, 102, 103],
			},
		];

		const result = parseCompanyFile(file).shareClasses;

		expect(result).toEqual(expectedResult);
	});

	it("should return no share class when the file has no shares.classes", () => {
		const file = minimalCompanyFile();

		const expectedResult: ShareClass[] = [];

		const result = parseCompanyFile(file).shareClasses;

		expect(result).toEqual(expectedResult);
	});

	it("should return no share class when shares.classes is empty", () => {
		const file = shareClassesCompanyFile([]);

		const expectedResult: ShareClass[] = [];

		const result = parseCompanyFile(file).shareClasses;

		expect(result).toEqual(expectedResult);
	});

	it("should read each filed share count with its dates when the file holds share_counts", () => {
		const file = shareCountsCompanyFile();

		const expectedResult = [
			{
				concept: "SharesBoughtBack",
				kind: null,
				measure: "bought_back",
				place: "company",
				member: null,
				name: null,
				values: [
					{
						startsOn: null,
						endsOn: "2025-01-26",
						value: 20,
						filedOn: "2025-03-01",
					},
					{
						startsOn: "2025-01-27",
						endsOn: "2026-01-25",
						value: 30,
						filedOn: "2026-03-01",
					},
				],
			},
			{
				concept: "SharesOutstanding",
				kind: "common",
				measure: "outstanding",
				place: "class",
				member: "CommonClassA",
				name: "Class A",
				values: [
					{
						startsOn: null,
						endsOn: "2025-01-26",
						value: 700,
						filedOn: "2025-03-01",
					},
					{
						startsOn: null,
						endsOn: "2026-01-25",
						value: 710,
						filedOn: "2026-03-01",
					},
				],
			},
		];

		const result = parseCompanyFile(file).filedShareCounts;

		expect(result).toEqual(expectedResult);
	});

	it("should read each split when the file holds share_counts.splits", () => {
		const file = shareCountsCompanyFile(
			[],
			[{ filed: "2025-08-01", ratio: 10 }],
		);

		const expectedResult = [{ filedOn: "2025-08-01", ratio: 10 }];

		const result = parseCompanyFile(file).shareSplits;

		expect(result).toEqual(expectedResult);
	});

	it.each(["common", "preferred", "redeemable", "treasury"])(
		"should read the kind %s when a filed share count has it",
		(kind) => {
			const [count] = exampleShareCounts();
			const file = shareCountsCompanyFile([{ ...count, kind }]);

			const expectedResult = kind;

			const result = parseCompanyFile(file).filedShareCounts[0].kind;

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		"outstanding",
		"issued",
		"authorized",
		"held",
		"bought_into_treasury",
		"bought_back",
		"bought_and_retired",
	])(
		"should read the measure %s when a filed share count has it",
		(measure) => {
			const [count] = exampleShareCounts();
			const file = shareCountsCompanyFile([{ ...count, measure }]);

			const expectedResult = measure;

			const result = parseCompanyFile(file).filedShareCounts[0].measure;

			expect(result).toBe(expectedResult);
		},
	);

	it.each(["company", "class", "component"])(
		"should read the place %s when a filed share count has it",
		(place) => {
			const [count] = exampleShareCounts();
			const file = shareCountsCompanyFile([{ ...count, place }]);

			const expectedResult = place;

			const result = parseCompanyFile(file).filedShareCounts[0].place;

			expect(result).toBe(expectedResult);
		},
	);

	it("should return no split when the file has no share_counts", () => {
		const file = minimalCompanyFile();

		const expectedResult: ShareSplit[] = [];

		const result = parseCompanyFile(file).shareSplits;

		expect(result).toEqual(expectedResult);
	});

	it("should return no filed share count when the file has no share_counts", () => {
		const file = minimalCompanyFile();

		const expectedResult: FiledShareCount[] = [];

		const result = parseCompanyFile(file).filedShareCounts;

		expect(result).toEqual(expectedResult);
	});

	it("should return no dependent company when the file has no dependent_companies", () => {
		const expectedResult = { count: 0, companies: [] };

		const result = parseCompanyFile(minimalCompanyFile()).dependentCompanies;

		expect(result).toEqual(expectedResult);
	});

	it("should read the count and each company when the file holds dependent_companies", () => {
		const file = {
			...minimalCompanyFile(),
			dependent_companies: dependentCompanies(
				[["2025-12-31", "Example Supplier Corp /DE/", 0.41, "0000000003"]],
				21,
			),
		};

		const expectedResult = {
			count: 21,
			companies: [
				{
					cik: "0000000003",
					name: "EXAMPLE SUPPLIER CORP",
					filedName: "Example Supplier Corp",
					fiscalYear: { endsOn: "2025-12-31", label: "FY2025" },
					share: 0.41,
					accessionNumber: "0000000003-26-000001",
				},
			],
		};

		const result = parseCompanyFile(file).dependentCompanies;

		expect(result).toEqual(expectedResult);
	});

	it("should name no concept as not reported when the file has no not_reported", () => {
		const expectedResult: unknown[] = [];

		const result = parseCompanyFile(minimalCompanyFile()).notReported;

		expect(result).toEqual(expectedResult);
	});

	it("should read each concept and its annual report when the file holds not_reported", () => {
		const file = {
			...minimalCompanyFile(),
			not_reported: [
				{
					concept: "OperatingIncome",
					accession_number: "0000000001-26-000001",
				},
			],
		};

		const expectedResult = [
			{
				concept: "OperatingIncome",
				accessionNumber: "0000000001-26-000001",
			},
		];

		const result = parseCompanyFile(file).notReported;

		expect(result).toEqual(expectedResult);
	});

	it("should return no large customer when the file has no large_customers", () => {
		const expectedResult: LargeCustomer[] = [];

		const result = parseCompanyFile(minimalCompanyFile()).largeCustomers;

		expect(result).toEqual(expectedResult);
	});

	it("should read each large customer when the file holds large_customers", () => {
		const file = {
			...minimalCompanyFile(),
			large_customers: largeCustomers([
				["2026-01-25", "Example Stores Inc.", 0.29, "0000000002"],
			]),
		};

		const expectedResult = [
			{
				fiscalYear: { endsOn: "2026-01-25", label: "FY2026" },
				member: "ExampleStoresInc",
				name: "Example Stores Inc.",
				share: 0.29,
				customerCik: "0000000002",
				isGroup: false,
				accessionNumber: "0000000001-26-000001",
			},
		];

		const result = parseCompanyFile(file).largeCustomers;

		expect(result).toEqual(expectedResult);
	});

	it("should mark a group when the file says that the member is one", () => {
		const file = {
			...minimalCompanyFile(),
			large_customers: largeCustomers([
				["2026-01-25", "Ten Largest Customers", 0.73, null, true],
			]),
		};

		const expectedResult = true;

		const result = parseCompanyFile(file).largeCustomers[0].isGroup;

		expect(result).toBe(expectedResult);
	});

	it("should keep a customer without a CIK when no listed company is known", () => {
		const file = {
			...minimalCompanyFile(),
			large_customers: largeCustomers([["2026-01-25", "Customer A", 0.1]]),
		};

		const expectedResult = null;

		const result = parseCompanyFile(file).largeCustomers[0].customerCik;

		expect(result).toBe(expectedResult);
	});

	it("should name the CIK when a large customer holds one without its leading zeros", () => {
		const file = {
			...minimalCompanyFile(),
			large_customers: largeCustomers([
				["2026-01-25", "Example Stores Inc.", 0.29, "2"],
			]),
		};

		const expectedResult = /large_customers\[0\]\.customer_cik/;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should name the share when a large customer holds a text there", () => {
		const [customer] = largeCustomers();
		const file = {
			...minimalCompanyFile(),
			large_customers: [{ ...customer, share: "29%" }],
		};

		const expectedResult = /large_customers\[0\]\.share/;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should keep a segment loss, a zero, and a null when the file is valid", () => {
		const expectedResult = {
			axis: "business",
			member: "exmp:WidgetsMember",
			name: "Widgets",
			parentMember: null,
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
			pretaxMargin: [null, null],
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

	it.each([0, -100])(
		"should drop each ratio over revenue when the revenue is %d",
		(revenue) => {
			const file = minimalCompanyFile();
			const annual = {
				...file.financials.annual,
				lines: { Revenue: [revenue, 120] },
				metrics: {
					...file.financials.annual.metrics,
					revenue_growth: [null, null],
				},
			};
			const fileWithNegativeRevenue = {
				...file,
				financials: { ...file.financials, annual },
			};

			const expectedResult = {
				grossMargin: [null, 0.11],
				operatingMargin: [null, 0.21],
				netMargin: [null, 0.31],
				pretaxMargin: [null, null],
				researchDevelopmentShare: [null, 0.41],
				freeCashFlow: [5, 6],
				freeCashFlowMargin: [null, 0.51],
				shareholderReturns: [7, 8],
				cashAndInvestments: [9, 10],
				revenueGrowth: [null, null],
			};

			const result = parseCompanyFile(fileWithNegativeRevenue).financials.annual
				.metrics;

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		["the revenue rises from below zero", [-100, 120], -2.2, null],
		["the revenue stays below zero", [-100, -50], -0.5, null],
		["the revenue falls below zero", [100, -50], -1.5, -1.5],
	] as const)(
		"should return the revenue growth over a revenue above zero alone when %s",
		(_condition, revenue, growth, expectedGrowth) => {
			const file = minimalCompanyFile();
			const annual = {
				...file.financials.annual,
				lines: { Revenue: revenue },
				metrics: {
					...file.financials.annual.metrics,
					revenue_growth: [null, growth],
				},
			};
			const fileWithGrowth = {
				...file,
				financials: { ...file.financials, annual },
			};

			const expectedResult = [null, expectedGrowth];

			const result =
				parseCompanyFile(fileWithGrowth).financials.annual.metrics
					.revenueGrowth;

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		["both lines hold a value", [25, 30], [100, 120], [0.25, 0.25]],
		["a line lacks a value", [null, 30], [100, null], [null, null]],
		["the revenue is zero", [25, 30], [0, 120], [null, 0.25]],
		["the revenue is below zero", [-25, 30], [-100, 120], [null, 0.25]],
	] as const)(
		"should return the pretax margin of each period when %s",
		(_condition, pretaxIncome, revenue, expectedResult) => {
			const file = minimalCompanyFile();
			const annual = {
				...file.financials.annual,
				lines: { Revenue: revenue, PretaxIncome: pretaxIncome },
			};
			const fileWithPretaxIncome = {
				...file,
				financials: { ...file.financials, annual },
			};

			const result =
				parseCompanyFile(fileWithPretaxIncome).financials.annual.metrics
					.pretaxMargin;

			expect(result).toEqual(expectedResult);
		},
	);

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

	it("should date the quarters by the latest annual report when the file has no annual period", () => {
		const file = withoutAnnualPeriods(minimalCompanyFile());
		file.financials.quarterly.period_ends = ["2025-10-04", "2026-01-03"];
		file.filings.period_of_report = ["2026-01-03"];

		const expectedResult = ["Q3 FY2025", "Q4 FY2025"];

		const result = parseCompanyFile(file).financials.quarterly.periods.map(
			(period) => period.label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should date the quarters by the latest annual report when an older one names another month", () => {
		const file = withoutAnnualPeriods(minimalCompanyFile());
		file.company.fiscal_year_end_month = 9;
		file.filings = {
			accession_number: [
				"0000000001-23-000001",
				"0000000001-26-000001",
				"0000000001-26-000002",
			],
			form: ["10-K", "10-K", "10-K/A"],
			filed: ["2023-08-20", "2026-03-01", "2026-04-01"],
			period_of_report: ["2023-06-30", "2026-01-31", "2024-12-31"],
			fiscal_year: [2023, 2026, 2024],
			fiscal_period: ["FY", "FY", "FY"],
		};

		const expectedResult = ["Q3 FY2026", "Q4 FY2026"];

		const result = parseCompanyFile(file).financials.quarterly.periods.map(
			(period) => period.label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should take the fiscal year end month when the file has no annual period and no annual report", () => {
		const file = withoutAnnualPeriods(minimalCompanyFile());
		file.company.fiscal_year_end_month = 9;
		file.filings.fiscal_period = ["Q3"];
		file.filings.period_of_report = ["2026-01-25"];

		const expectedResult = ["Q1 FY2026", "Q2 FY2026"];

		const result = parseCompanyFile(file).financials.quarterly.periods.map(
			(period) => period.label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should label each quarter by the year that ends with it or after it when the company moves its year end", () => {
		const file = minimalCompanyFile();
		file.financials.annual.period_ends = ["2024-12-31", "2026-06-30"];
		file.financials.quarterly.period_ends = ["2024-09-30", "2025-09-30"];

		const expectedResult = ["Q3 FY2024", "Q1 FY2026"];

		const result = parseCompanyFile(file).financials.quarterly.periods.map(
			(period) => period.label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should label a quarter of the transition period by the new year end when the company moves its year end", () => {
		const file = minimalCompanyFile();
		file.financials.annual.period_ends = ["2024-12-31", "2026-06-30"];
		file.financials.quarterly.period_ends = ["2025-03-31", "2025-06-30"];

		const expectedResult = ["Q3 FY2025", "Q4 FY2025"];

		const result = parseCompanyFile(file).financials.quarterly.periods.map(
			(period) => period.label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should label a quarter after the latest year by the new year end when a 10-KT ends a later period", () => {
		const file = minimalCompanyFile();
		file.financials.annual.period_ends = ["2023-12-31", "2024-12-31"];
		file.financials.quarterly.period_ends = ["2025-06-30", "2025-09-30"];
		file.filings = {
			accession_number: ["0000000001-25-000001", "0000000001-25-000002"],
			form: ["10-K", "10-KT"],
			filed: ["2025-02-20", "2025-08-20"],
			period_of_report: ["2024-12-31", "2025-06-30"],
			fiscal_year: [2024, 2025],
			fiscal_period: ["FY", "FY"],
		};

		const expectedResult = ["Q4 FY2025", "Q1 FY2026"];

		const result = parseCompanyFile(file).financials.quarterly.periods.map(
			(period) => period.label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should label a quarter after the latest year by that year end when the latest annual report ends within a week of it", () => {
		const file = minimalCompanyFile();
		file.financials.annual.period_ends = ["2025-01-04", "2026-01-03"];
		file.financials.quarterly.period_ends = ["2026-04-04", "2026-07-04"];
		file.filings.period_of_report = ["2026-01-08"];

		const expectedResult = ["Q1 FY2026", "Q2 FY2026"];

		const result = parseCompanyFile(file).financials.quarterly.periods.map(
			(period) => period.label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should label a quarter after the latest year by that year end when the latest annual report ends exactly a week after it", () => {
		const file = minimalCompanyFile();
		file.financials.annual.period_ends = ["2025-01-04", "2026-01-03"];
		file.financials.quarterly.period_ends = ["2026-04-04", "2026-07-04"];
		file.filings.period_of_report = ["2026-01-10"];

		const expectedResult = ["Q1 FY2026", "Q2 FY2026"];

		const result = parseCompanyFile(file).financials.quarterly.periods.map(
			(period) => period.label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should label a quarter after the latest year by the latest year end when the file is valid", () => {
		const file = minimalCompanyFile();
		file.financials.quarterly.period_ends = ["2026-04-26", "2026-07-26"];

		const expectedResult = ["Q1 FY2027", "Q2 FY2027"];

		const result = parseCompanyFile(file).financials.quarterly.periods.map(
			(period) => period.label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should count calendar quarters when the file has no annual period, no annual report, and no fiscal year end month", () => {
		const file = withoutAnnualPeriods(minimalCompanyFile());
		file.company.fiscal_year_end_month = null;

		const expectedResult = ["Q4 FY2025", "Q1 FY2026"];

		const result = parseCompanyFile(file).financials.quarterly.periods.map(
			(period) => period.label,
		);

		expect(result).toEqual(expectedResult);
	});
	it("should read the full name of a segment when the file holds one", () => {
		const file = minimalCompanyFile();
		const segment = {
			...file.segments.segments[0],
			name: "Berkshire Hathaway…",
			full_name: "Berkshire Hathaway Insurance Group",
		};
		const fileWithFullName = {
			...file,
			segments: { ...file.segments, segments: [segment] },
		};

		const expectedResult = "Berkshire Hathaway Insurance Group";

		const result = parseCompanyFile(fileWithFullName).segments.segments[0].name;

		expect(result).toEqual(expectedResult);
	});

	it("should read a null parent member when a version 2 segment carries a parent member", () => {
		const file = minimalCompanyFile();
		const segment = { ...file.segments.segments[0], parent_member: "x" };
		const fileOfVersion2 = {
			...file,
			segments: { ...file.segments, segments: [segment] },
		};

		const expectedResult = null;

		const result =
			parseCompanyFile(fileOfVersion2).segments.segments[0].parentMember;

		expect(result).toEqual(expectedResult);
	});
});

describe("parseCompanyFile on a file of schema version 3", () => {
	it("should read a product with its parent member when the file is version 3", () => {
		const file = minimalCompanyFile();
		const product = {
			axis: "product",
			member: "exmp:GadgetsMember",
			name: "Gadgets",
			parent_member: "exmp:WidgetsMember",
			revenue: [10, 20],
			operating_income: [null, null],
		};
		const fileOfVersion3 = {
			...file,
			schema_version: 3,
			segments: { ...file.segments, segments: [product] },
		};

		const expectedResult = {
			axis: "product",
			member: "exmp:GadgetsMember",
			name: "Gadgets",
			parentMember: "exmp:WidgetsMember",
			revenue: [10, 20],
			operatingIncome: [null, null],
		};

		const result = parseCompanyFile(fileOfVersion3).segments.segments[0];

		expect(result).toEqual(expectedResult);
	});

	it("should read a null parent member when a version 3 segment has no parent", () => {
		const file = minimalCompanyFile();
		const segment = { ...file.segments.segments[0], parent_member: null };
		const fileOfVersion3 = {
			...file,
			schema_version: 3,
			segments: { ...file.segments, segments: [segment] },
		};

		const expectedResult = null;

		const result =
			parseCompanyFile(fileOfVersion3).segments.segments[0].parentMember;

		expect(result).toEqual(expectedResult);
	});

	it("should read the subsegment axis when the file is version 3", () => {
		const file = minimalCompanyFile();
		const subsegment = {
			...file.segments.segments[0],
			axis: "subsegment",
			parent_member: "exmp:WidgetsMember",
		};
		const fileOfVersion3 = {
			...file,
			schema_version: 3,
			segments: { ...file.segments, segments: [subsegment] },
		};

		const expectedResult = "subsegment";

		const result = parseCompanyFile(fileOfVersion3).segments.segments[0].axis;

		expect(result).toEqual(expectedResult);
	});

	it("should throw InvalidCompanyFile when a version 3 segment has no parent member field", () => {
		const fileOfVersion3 = { ...minimalCompanyFile(), schema_version: 3 };

		const expectedResult = InvalidCompanyFile;

		const result = () => parseCompanyFile(fileOfVersion3);

		expect(result).toThrow(expectedResult);
	});
});

describe("parseCompanyFile on a file of schema version 4", () => {
	it.each([
		["industrial", "industrial"],
		["bank", "bank"],
		["insurer", "insurer"],
		["broker_dealer", "broker_dealer"],
		["real_estate", "real_estate"],
		["lender", null],
		[null, null],
	] as const)(
		"should read the template %s as %s when the file is of version 4",
		(template, expectedResult) => {
			const file = minimalCompanyFile();
			const fileOfVersion4 = {
				...file,
				schema_version: 4,
				company: { ...file.company, template, template_rule: null },
				segments: { ...file.segments, segments: [] },
			};

			const result = parseCompanyFile(fileOfVersion4).company.template;

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		["is missing", undefined],
		["is a number", 1],
	])(
		"should throw InvalidCompanyFile when the template %s",
		(_condition, template) => {
			const file = minimalCompanyFile();
			const fileOfVersion4 = {
				...file,
				schema_version: 4,
				company: { ...file.company, template },
				segments: { ...file.segments, segments: [] },
			};

			const expectedResult = InvalidCompanyFile;

			const result = () => parseCompanyFile(fileOfVersion4);

			expect(result).toThrow(expectedResult);
		},
	);

	it("should read a part with its parent member when the file holds an industry template", () => {
		const file = minimalCompanyFile();
		const subsegment = {
			axis: "subsegment",
			member: "exmp:GadgetsMember",
			name: "Gadgets",
			parent_member: "exmp:WidgetsMember",
			template: null,
			revenue: [10, 20],
			operating_income: [null, null],
		};
		const fileOfVersion4 = {
			...file,
			schema_version: 4,
			company: {
				...file.company,
				template: "bank",
				template_rule: "us-gaap/template/deposits@1",
			},
			segments: { ...file.segments, segments: [subsegment] },
		};

		const expectedResult = {
			axis: "subsegment",
			member: "exmp:GadgetsMember",
			name: "Gadgets",
			parentMember: "exmp:WidgetsMember",
			revenue: [10, 20],
			operatingIncome: [null, null],
		};

		const result = parseCompanyFile(fileOfVersion4).segments.segments[0];

		expect(result).toEqual(expectedResult);
	});
});

describe("parseCompanyFile errors", () => {
	it("should throw UnexpectedSchemaVersion when the schema version is 1", () => {
		const file = { ...minimalCompanyFile(), schema_version: 1 };

		const expectedResult = UnexpectedSchemaVersion;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should name the version it found when the schema version is 1", () => {
		const file = { ...minimalCompanyFile(), schema_version: 1 };

		const expectedResult =
			"[UnexpectedSchemaVersion] The company file has a schema version the app does not read, Input: '1'";

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw UnexpectedSchemaVersion when the schema version is 5", () => {
		const file = { ...minimalCompanyFile(), schema_version: 5 };

		const expectedResult = UnexpectedSchemaVersion;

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

	it("should throw UnequalColumnLengths when a share class has fewer counts than dates", () => {
		const file = shareClassesCompanyFile([
			{ member: "CommonClassA", name: "Class A", shares_outstanding: [1] },
		]);

		const expectedResult = UnequalColumnLengths;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyFile when a share class has no name", () => {
		const file = shareClassesCompanyFile();
		const { name: _name, ...nameless } = file.shares.classes[0];
		file.shares.classes[0] = nameless as (typeof file.shares.classes)[0];

		const expectedResult = InvalidCompanyFile;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw UnequalColumnLengths when a filed share count has fewer values than dates", () => {
		const [count] = exampleShareCounts();
		const file = shareCountsCompanyFile([{ ...count, values: [20] }]);

		const expectedResult = UnequalColumnLengths;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyFile when a filed share count has an unknown kind", () => {
		const [count] = exampleShareCounts();
		const file = shareCountsCompanyFile([{ ...count, kind: "golden" }]);

		const expectedResult = InvalidCompanyFile;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});
	it("should throw InvalidCompanyFile when a filed share count has an unknown measure", () => {
		const [count] = exampleShareCounts();
		const file = shareCountsCompanyFile([{ ...count, measure: "golden" }]);

		const expectedResult = InvalidCompanyFile;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});
	it("should throw InvalidCompanyFile when a filed share count has an unknown place", () => {
		const [count] = exampleShareCounts();
		const file = shareCountsCompanyFile([{ ...count, place: "golden" }]);

		const expectedResult = InvalidCompanyFile;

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
			"[InvalidCompanyFile] The company file does not match its schema, Reason: 'financials.quarterly.lines.Revenue[1] is not a number'";

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should reject the file when the currency is not a three-letter code", () => {
		const file = minimalCompanyFile();
		file.company.currency = "US Dollar";

		const expectedResult =
			"[InvalidCompanyFile] The company file does not match its schema, Reason: 'company.currency is not a three-letter currency code'";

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

	it("should throw InvalidCompanyFile when a segment has an unknown axis", () => {
		const file = minimalCompanyFile();
		file.segments.segments[0].axis = "region";

		const expectedResult = InvalidCompanyFile;

		const result = () => parseCompanyFile(file);

		expect(result).toThrow(expectedResult);
	});

	it("should throw InvalidCompanyFile when a version 2 segment has the product axis", () => {
		const file = minimalCompanyFile();
		file.segments.segments[0].axis = "product";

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

/** The dates and the filing of each fact of FY2026. */
const fiscalYear2026 = {
	startsOn: "2025-02-01",
	endsOn: "2026-01-31",
	accessionNumber: "0001640147-26-000008",
};

describe("parseCompanyFile on the place of the facts", () => {
	it("should hold no origin when the file names no facts", () => {
		const file = minimalCompanyFile();

		const expectedResult = {
			kind: "included",
			origins: { values: [], segments: [], shares: [], shareCounts: [] },
		};

		const result = parseCompanyFile(file).facts;

		expect(result).toEqual(expectedResult);
	});

	it("should hold the origins when the file has the section provenance", () => {
		const file = provenanceCompanyFile();

		const expectedResult = {
			kind: "included",
			origins: parseCompanyOrigins(file.provenance),
		};

		const result = parseCompanyFile(file).facts;

		expect(result).toEqual(expectedResult);
	});

	it("should name the facts file when the file has a path and the facts", () => {
		const path = "facts/147.json";
		const file = { ...provenanceCompanyFile(), provenance_path: path };

		const expectedResult = { kind: "separate", path };

		const result = parseCompanyFile(file).facts;

		expect(result).toEqual(expectedResult);
	});
});

describe("the values of parseCompanyOrigins", () => {
	it("should join the rules and the facts of a value when the file names them", () => {
		const file = provenanceCompanyFile();

		const expectedResult = {
			concept: "CapitalExpenditures",
			view: "annual",
			endsOn: "2026-01-31",
			rules: [
				{
					formula:
						"Payments for property, plant, and equipment + software + equipment to lease to others + mineral rights + other productive assets",
					reason:
						"The filing reports no total, so its lines add up. Purchased intangible assets and crypto assets do not count.",
				},
			],
			add: [
				{
					element: "PaymentsToAcquirePropertyPlantAndEquipment",
					value: 101628000,
					...fiscalYear2026,
				},
				{ element: "PaymentsToDevelopSoftware", value: 0, ...fiscalYear2026 },
			],
			subtract: [],
			leftOut: [
				{
					fact: {
						element: "PaymentsToAcquireIntangibleAssets",
						value: 3101000,
						...fiscalYear2026,
					},
					reason: "not_capital_expenditure",
				},
			],
		} as unknown as ValueOrigin;

		const result = parseCompanyOrigins(file.provenance).values[0];

		expect(result).toEqual(expectedResult);
	});

	it("should read the subtracted facts when a quarter is derived", () => {
		const file = provenanceCompanyFile();

		const expectedResult = [440788000];

		const result = parseCompanyOrigins(file.provenance).values[3]?.subtract.map(
			({ value }) => value,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep null when a fact has no first day", () => {
		const file = provenanceCompanyFile();
		file.provenance.facts.period_start[0] = null;

		const expectedResult = null;

		const result = parseCompanyOrigins(file.provenance).values[2]?.add[0]
			?.startsOn;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["zero", "zero"],
		["part_of_counted_fact", "part_of_counted_fact"],
		["not_capital_expenditure", "not_capital_expenditure"],
		["part_of_operating_cash_flow", "part_of_operating_cash_flow"],
		["covers_other_flows", "covers_other_flows"],
		["other_element_counts", "other_element_counts"],
		["a_later_reason", null],
	] as const)(
		"should read the reason %s as %s when a fact does not count",
		(reason, expectedResult) => {
			const file = provenanceCompanyFile();
			file.provenance.values[0].left_out[0].reason = reason;

			const result = parseCompanyOrigins(file.provenance).values[0]?.leftOut[0]
				?.reason;

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		{ what: "is past the end of the facts", position: 7 },
		{ what: "is below zero", position: -1 },
		{ what: "is not a whole number", position: 0.5 },
	])(
		"should throw InvalidCompanyFile when a position $what",
		({ position }) => {
			const file = provenanceCompanyFile();
			file.provenance.values[0].add = [position];

			const expectedResult = InvalidCompanyFile;

			const result = () => parseCompanyOrigins(file.provenance).values;

			expect(result).toThrow(expectedResult);
		},
	);

	it("should throw InvalidCompanyFile when a value names a rule that the file does not hold", () => {
		const file = provenanceCompanyFile();
		file.provenance.values[0].rules = ["us-gaap/unknown@1"];

		const expectedResult = InvalidCompanyFile;

		const result = () => parseCompanyOrigins(file.provenance).values;

		expect(result).toThrow(expectedResult);
	});

	it("should throw UnequalColumnLengths when a column of the facts is short", () => {
		const file = provenanceCompanyFile();
		file.provenance.facts.value.pop();

		const expectedResult = UnequalColumnLengths;

		const result = () => parseCompanyOrigins(file.provenance).values;

		expect(result).toThrow(expectedResult);
	});
});

describe("parseCompanyOrigins", () => {
	const filing = "0001652044-26-000018";
	const rule = {
		rule: "us-gaap/alias/revenue@1",
		formula: "Revenue as filed",
		reason: "The filing reports the total.",
	};
	const { rule: _, ...ruleText } = rule;

	/** A section that names one fact of a segment, one of the shares, and three of the filed share counts. */
	const section = () => ({
		rules: [rule],
		facts: {
			element: [],
			value: [],
			period_start: [],
			period_end: [],
			accession_number: [],
		},
		values: [],
		segments: {
			axis: ["subsegment"],
			parent_member: ["GoogleServices"],
			member: ["YouTubeAds"],
			measure: ["operating_income"],
			fiscal_year_end: ["2025-12-31"],
			rule: [rule.rule],
			element: ["OperatingIncomeLoss"],
			value: [40],
			period_start: ["2025-01-01"],
			period_end: ["2025-12-31"],
			accession_number: [filing],
			dimensions: [[{ axis: "ProductOrService", member: "YouTubeAds" }]],
		},
		shares: {
			period_end: ["2025-12-31"],
			member: [null],
			rule: [rule.rule],
			element: ["CommonStockSharesOutstanding"],
			value: [600],
			later_splits: [20],
			accession_number: [filing],
			dimensions: [[]],
		},
		share_counts: [
			{
				concept: "SharesOutstanding",
				place: "class",
				member: "CommonClassA",
				axis: "ClassOfStock",
				element: "CommonStockSharesOutstanding",
				period_starts: [null, null],
				period_ends: ["2024-12-31", "2025-12-31"],
				accession_numbers: [filing, filing],
			},
			{
				concept: "SharesBoughtBack",
				place: "company",
				member: null,
				axis: null,
				element: "StockRepurchasedDuringPeriodShares",
				period_starts: ["2025-01-01"],
				period_ends: ["2025-12-31"],
				accession_numbers: [filing],
			},
		],
	});

	it("should keep the parent, the measure, and the fact of each row when the section names two", () => {
		const { segments, ...rest } = section();
		const twoRows = Object.fromEntries(
			Object.entries(segments).map(([key, column]) => [
				key,
				[...column, ...column],
			]),
		);
		const json = {
			...rest,
			segments: {
				...twoRows,
				parent_member: [null, "GoogleServices"],
				measure: ["revenue", "operating_income"],
				value: [100, 40],
			},
		};

		const expectedResult = [
			[null, "revenue", 100],
			["GoogleServices", "operatingIncome", 40],
		];

		const result = parseCompanyOrigins(json).segments.map(
			({ parentMember, measure, fact }) => [parentMember, measure, fact.value],
		);

		expect(result).toEqual(expectedResult);
	});

	it("should join the rule and the fact of a segment when the section names them", () => {
		const json = section();

		const expectedResult = [
			{
				axis: "subsegment",
				parentMember: "GoogleServices",
				member: "YouTubeAds",
				measure: "operatingIncome",
				yearEnd: "2025-12-31",
				rule: ruleText,
				fact: {
					element: "OperatingIncomeLoss",
					value: 40,
					startsOn: "2025-01-01",
					endsOn: "2025-12-31",
					accessionNumber: filing,
					dimensions: [{ axis: "ProductOrService", member: "YouTubeAds" }],
				},
			},
		];

		const result = parseCompanyOrigins(json).segments;

		expect(result).toEqual(expectedResult);
	});

	it("should hold the filed count and the later splits when the section names the shares", () => {
		const json = section();

		const expectedResult = [
			{
				endsOn: "2025-12-31",
				member: null,
				rule: ruleText,
				laterSplits: 20,
				fact: {
					element: "CommonStockSharesOutstanding",
					value: 600,
					startsOn: null,
					endsOn: "2025-12-31",
					accessionNumber: filing,
					dimensions: [],
				},
			},
		];

		const result = parseCompanyOrigins(json).shares;

		expect(result).toEqual(expectedResult);
	});

	it("should hold one origin per period when an entry of the share counts names two", () => {
		const json = section();
		const ofClassA = {
			concept: "SharesOutstanding",
			place: "class",
			member: "CommonClassA",
		};
		const classFact = {
			element: "CommonStockSharesOutstanding",
			startsOn: null,
			accessionNumber: filing,
			dimensions: [{ axis: "ClassOfStock", member: "CommonClassA" }],
		};

		const expectedResult = [
			{ ...ofClassA, fact: { ...classFact, endsOn: "2024-12-31" } },
			{ ...ofClassA, fact: { ...classFact, endsOn: "2025-12-31" } },
			{
				concept: "SharesBoughtBack",
				place: "company",
				member: null,
				fact: {
					element: "StockRepurchasedDuringPeriodShares",
					startsOn: "2025-01-01",
					endsOn: "2025-12-31",
					accessionNumber: filing,
					dimensions: [],
				},
			},
		];

		const result = parseCompanyOrigins(json).shareCounts;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the class and its dimensions when a count of the shares names a class", () => {
		const { shares, ...rest } = section();
		const dimensions = [{ axis: "ClassOfStock", member: "CommonClassA" }];
		const json = {
			...rest,
			shares: { ...shares, member: ["CommonClassA"], dimensions: [dimensions] },
		};

		const expectedResult = [["CommonClassA", dimensions]];

		const result = parseCompanyOrigins(json).shares.map(({ member, fact }) => [
			member,
			fact.dimensions,
		]);

		expect(result).toEqual(expectedResult);
	});

	it.each(["segments", "shares", "shareCounts"] as const)(
		"should give an empty list of %s when the section holds none",
		(list) => {
			const { provenance } = provenanceCompanyFile();

			const expectedResult: readonly unknown[] = [];

			const result = parseCompanyOrigins(provenance)[list];

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		{
			what: "a fact of a segment names a rule that the section does not hold",
			change: { segments: { ...section().segments, rule: ["unknown@1"] } },
			expectedResult: InvalidCompanyFile,
		},
		{
			what: "a column of the segments is short",
			change: { segments: { ...section().segments, value: [] } },
			expectedResult: UnequalColumnLengths,
		},
		{
			what: "a column of the shares is short",
			change: { shares: { ...section().shares, later_splits: [] } },
			expectedResult: UnequalColumnLengths,
		},
		{
			what: "a share count has fewer filings than periods",
			change: {
				share_counts: [
					{ ...section().share_counts[0], accession_numbers: [filing] },
				],
			},
			expectedResult: UnequalColumnLengths,
		},
		{
			what: "a share count has a member and no axis",
			change: { share_counts: [{ ...section().share_counts[0], axis: null }] },
			expectedResult: InvalidCompanyFile,
		},
		{
			what: "a share count has an axis and no member",
			change: {
				share_counts: [{ ...section().share_counts[0], member: null }],
			},
			expectedResult: InvalidCompanyFile,
		},
	])("should throw when $what", ({ change, expectedResult }) => {
		const json = { ...section(), ...change };

		const result = () => parseCompanyOrigins(json);

		expect(result).toThrow(expectedResult);
	});
});
