import { describe, expect, expectTypeOf, it } from "vitest";

import type {
	DimensionalFact,
	ValueOrigin,
} from "../../../lib/company/companyFile";
import {
	parseCompanyFile,
	parseCompanyOrigins,
} from "../../../lib/company/parseCompanyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import type { IsoDate } from "../../../lib/company/types";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { statementLayouts } from "../../../test/fixtures/company/gold-statement-layouts";
import { minimalMetrics } from "../../../test/fixtures/company/minimal-company-file";
import { provenanceCompanyFile } from "../../../test/fixtures/company/provenance-company-file";
import {
	jpmorganCompanyFile,
	travelersCompanyFile,
} from "../../../test/fixtures/company/template-company-files";
import { overviewCards } from "./overviewCards";
import { STATEMENTS, type StatementKey } from "./statementTable";
import {
	allNodes,
	layoutOf,
	statementColumns,
	statementTree,
	TTM,
} from "./statementTree";
import {
	type Calculation,
	factRows,
	type FactsFigure,
	factsFigures,
	restsOnDerivedQuarter,
	rowFigure,
	statementFigures,
	trailingFacts,
	valueFacts,
} from "./valueFacts";

const [FREE_CASH_FLOW, SHAREHOLDER_RETURNS, OPERATING_LINE] = [
	...factsFigures([{ key: "freeCashFlow" }, { key: "shareholderReturns" }]),
	{
		key: "operating",
		parts: [
			{
				name: "Operating cash flow",
				concept: "OperatingCashFlow",
				operator: "+",
			},
		],
	} as const,
];

const [CASH_AND_INVESTMENTS] = factsFigures([{ key: "cashAndInvestments" }]);

const YEAR = "1 Feb 2025 to 31 Jan 2026";
const NINE_MONTHS = "1 Feb 2025 to 31 Oct 2025";

/** The facts behind a value of `file`, FY2026 unless given. */
function factsOf(
	file: ReturnType<typeof provenanceCompanyFile>,
	view: PeriodView = "annual",
	figure = FREE_CASH_FLOW,
	endsOn = "2026-01-31",
) {
	const origins = parseCompanyOrigins(file.provenance).values;
	return valueFacts(parseCompanyFile(file), origins, view, figure, endsOn);
}

describe("valueFacts", () => {
	it("should subtract the capital expenditures when the figure is the free cash flow", () => {
		const file = provenanceCompanyFile();

		const expectedResult = {
			value: "$1,120,314,000",
			parts: [
				["+", "Operating cash flow", "$1,221,942,000"],
				["−", "Capital expenditures", "$101,628,000"],
			],
		};

		const facts = factsOf(file);
		const result = {
			value: facts?.value,
			parts: facts?.parts.map(({ operator, name, value }) => [
				operator,
				name,
				value,
			]),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should link a fact to its filing when the file lists the filing", () => {
		const file = provenanceCompanyFile();

		const expectedResult = {
			name: "Net cash provided by (used in) operating activities",
			element: "NetCashProvidedByUsedInOperatingActivities",
			period: YEAR,
			value: "$1,221,942,000",
			filing: "10-K, filed 20 Mar 2026",
			url: "https://www.sec.gov/Archives/edgar/data/1640147/000164014726000008/0001640147-26-000008-index.htm",
		};

		const result = factsOf(file)?.facts[0];

		expect(result).toEqual(expectedResult);
	});

	it("should give no steps when the file names a rule and no facts for a line", () => {
		const file = provenanceCompanyFile();
		file.provenance.values[0].add = [];

		const expectedResult: unknown[] = [];

		const result = factsOf(file)?.parts[1]?.origin?.steps;

		expect(result).toEqual(expectedResult);
	});

	it("should name the accession number when the file does not list the filing", () => {
		const file = provenanceCompanyFile();
		file.provenance.facts.accession_number[0] = "0001640147-26-000099";

		const expectedResult = "Filing 0001640147-26-000099";

		const result = factsOf(file)?.facts[0]?.filing;

		expect(result).toBe(expectedResult);
	});

	it("should list the facts that do not count too when it lists the filed facts", () => {
		const file = provenanceCompanyFile();

		const expectedResult = [
			"NetCashProvidedByUsedInOperatingActivities",
			"PaymentsToAcquirePropertyPlantAndEquipment",
			"PaymentsToDevelopSoftware",
			"PaymentsToAcquireIntangibleAssets",
		];

		const result = factsOf(file)?.facts.map(({ element }) => element);

		expect(result).toEqual(expectedResult);
	});

	it("should give the two values of a derived quarter when the quarter subtracts a shorter period", () => {
		const file = provenanceCompanyFile();

		const expectedResult = [
			["+", YEAR, "$1,221,942,000"],
			["−", NINE_MONTHS, "$440,788,000"],
		];

		const result = factsOf(file, "quarterly")?.parts[0]?.origin?.steps.map(
			({ operator, period, value }) => [operator, period, value],
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give one step with its signs when a value subtracts a fact of the same period", () => {
		const file = provenanceCompanyFile();
		file.provenance.values[2].subtract = [3];

		const expectedResult = [
			{
				period: YEAR,
				operator: "+",
				value: "$1,218,841,000",
				facts: [
					{
						name: "Net cash provided by (used in) operating activities",
						operator: "+",
						value: "$1,221,942,000",
					},
					{
						name: "Payments to acquire intangible assets",
						operator: "−",
						value: "$3,101,000",
					},
				],
			},
		];

		const result = factsOf(file)?.parts[0]?.origin?.steps;

		expect(result).toEqual(expectedResult);
	});

	it("should give each period its own sign when a quarter adds two periods and subtracts one", () => {
		const file = provenanceCompanyFile();
		const accession = file.provenance.facts.accession_number[0];
		file.provenance.facts = {
			element: Array(3).fill("PaymentsToAcquireProductiveAssets"),
			value: [48000, 431000, 375000],
			period_start: ["2019-01-01", "2018-04-01", "2018-04-01"],
			period_end: ["2019-06-30", "2019-03-31", "2018-12-31"],
			accession_number: Array(3).fill(accession),
		};
		const quarter = file.provenance.values[3];
		quarter.add = [0, 2];
		quarter.subtract = [1];
		file.provenance.values = [quarter];

		const expectedResult = [
			["+", "1 Jan 2019 to 30 Jun 2019", "$48,000"],
			["−", "1 Apr 2018 to 31 Mar 2019", "$431,000"],
			["+", "1 Apr 2018 to 31 Dec 2018", "$375,000"],
		];

		const result = factsOf(file, "quarterly")?.parts[0]?.origin?.steps.map(
			({ operator, period, value }) => [operator, period, value],
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give one step to each period when two periods end on the same day", () => {
		const file = provenanceCompanyFile();
		file.provenance.facts.period_end[4] = "2026-01-31";
		file.provenance.facts.period_start[4] = "2025-11-01";

		const expectedResult = [
			["+", YEAR, "$1,221,942,000"],
			["−", "1 Nov 2025 to 31 Jan 2026", "$440,788,000"],
		];

		const result = factsOf(file, "quarterly")?.parts[0]?.origin?.steps.map(
			({ operator, period, value }) => [operator, period, value],
		);

		expect(result).toEqual(expectedResult);
	});

	it("should write a true minus when the shorter period of a quarter is below zero", () => {
		const file = provenanceCompanyFile();
		file.provenance.facts.value[4] = -5000;

		const expectedResult = "−$5,000";

		const result = factsOf(file, "quarterly")?.parts[0]?.origin?.steps[1]
			?.value;

		expect(result).toBe(expectedResult);
	});

	it("should name the reason when a fact does not count", () => {
		const file = provenanceCompanyFile();

		const expectedResult = [
			{
				name: "Payments to acquire intangible assets",
				period: YEAR,
				value: "$3,101,000",
				reason:
					"It pays for intangible or crypto assets, not for property or equipment.",
			},
		];

		const result = factsOf(file)?.parts[1]?.origin?.leftOut;

		expect(result).toEqual(expectedResult);
	});

	it("should say that the reason is not known when the app does not know it", () => {
		const file = provenanceCompanyFile();
		file.provenance.values[0].left_out[0].reason = "a_later_reason";

		const expectedResult = "The page does not know the reason.";

		const result = factsOf(file)?.parts[1]?.origin?.leftOut[0]?.reason;

		expect(result).toBe(expectedResult);
	});

	it("should hold no facts when the file names none for the value", () => {
		const file = provenanceCompanyFile();

		const expectedResult = {
			value: "$884,052,000",
			facts: [],
			parts: [
				{
					name: "Operating cash flow",
					operator: "+",
					value: "$959,764,000",
					origin: null,
				},
				{
					name: "Capital expenditures",
					operator: "−",
					value: "$75,712,000",
					origin: null,
				},
			],
		};

		const result = factsOf(file, "annual", FREE_CASH_FLOW, "2025-01-31");

		expect(result).toEqual(expectedResult);
	});

	it("should leave a line out when the file holds no value for it", () => {
		const file = provenanceCompanyFile();

		const expectedResult = ["Share repurchases"];

		const result = factsOf(file, "annual", SHAREHOLDER_RETURNS)?.parts.map(
			({ name }) => name,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should return null when the figure has no value in the period", () => {
		const file = provenanceCompanyFile();
		const figure = { ...FREE_CASH_FLOW, metric: "grossMargin" } as const;

		const expectedResult = null;

		const result = factsOf(file, "annual", figure);

		expect(result).toBe(expectedResult);
	});

	it("should name the date of a balance when a fact has no first day", () => {
		const file = provenanceCompanyFile();
		const cash = {
			...file.provenance.values[2],
			concept: "CashAndEquivalents",
		};
		file.provenance.facts.element[0] = "CashAndCashEquivalentsAtCarryingValue";
		file.provenance.facts.period_start[0] = null;
		file.provenance.values = [cash];
		const { annual } = file.financials;
		const withCash = {
			...file,
			financials: {
				...file.financials,
				annual: {
					...annual,
					lines: { CashAndEquivalents: [1, 2828163000] },
					metrics: { ...annual.metrics, cash_and_investments: [1, 2828163000] },
				},
			},
		};

		const expectedResult = "At 31 Jan 2026";

		const result = valueFacts(
			parseCompanyFile(withCash),
			parseCompanyOrigins(file.provenance).values,
			"annual",
			CASH_AND_INVESTMENTS,
			"2026-01-31",
		)?.facts[0].period;

		expect(result).toBe(expectedResult);
	});
});

describe("valueFacts of a ratio", () => {
	/** The file with a revenue at each of `ends`, which grows by 25% in the last period. */
	function growingFile(ends: readonly string[], revenue: readonly number[]) {
		const file = provenanceCompanyFile();
		const nulls = ends.map(() => null);
		const annual = {
			period_ends: [...ends],
			lines: { Revenue: [...revenue], NetIncome: ends.map(() => 20) },
			derived: {},
			metrics: {
				...minimalMetrics(ends.length),
				free_cash_flow: nulls,
				net_margin: [...nulls.slice(1), 0.16],
				revenue_growth: [...nulls.slice(1), 0.25],
			},
		};
		return parseCompanyFile({
			...file,
			financials: { ...file.financials, annual },
		});
	}
	const [NET_MARGIN, GROWTH] = factsFigures([
		{ key: "netMargin" },
		{ key: "revenueGrowth" },
	]);

	it("should divide by the revenue when the figure is a margin", () => {
		const file = growingFile(["2025-01-31", "2026-01-31"], [100, 125]);

		const expectedResult = {
			value: "16.0%",
			parts: [
				["+", "Net income", "$20"],
				["÷", "Revenue", "$125"],
			],
			less: undefined,
		};

		const facts = valueFacts(file, [], "annual", NET_MARGIN, "2026-01-31");
		const result = {
			value: facts?.value,
			parts: facts?.parts.map(({ operator, name, value }) => [
				operator,
				name,
				value,
			]),
			less: facts?.less,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should divide by the revenue a year before and subtract 100% when the figure is a growth", () => {
		const file = growingFile(["2025-01-31", "2026-01-31"], [100, 125]);

		const expectedResult = {
			value: "25.0%",
			parts: [
				["+", "Revenue, FY2026", "$125"],
				["÷", "Revenue, FY2025", "$100"],
			],
			less: { name: "The year before", value: "100.0%" },
		};

		const facts = valueFacts(file, [], "annual", GROWTH, "2026-01-31");
		const result = {
			value: facts?.value,
			parts: facts?.parts.map(({ operator, name, value }) => [
				operator,
				name,
				value,
			]),
			less: facts?.less,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should take the period nearest to 365 days when three periods end about a year before", () => {
		const file = growingFile(
			["2025-01-25", "2025-01-31", "2025-02-08", "2026-01-31"],
			[90, 100, 110, 125],
		);

		const expectedResult = ["$125", "$100"];

		const result = valueFacts(
			file,
			[],
			"annual",
			GROWTH,
			"2026-01-31",
		)?.parts.map(({ value }) => value);

		expect(result).toEqual(expectedResult);
	});
	it("should skip a period when it ends less than 355 days before", () => {
		const file = growingFile(
			["2025-01-31", "2025-10-31", "2026-01-31"],
			[100, 90, 125],
		);

		const expectedResult = ["$125", "$100"];

		const result = valueFacts(
			file,
			[],
			"annual",
			GROWTH,
			"2026-01-31",
		)?.parts.map(({ value }) => value);

		expect(result).toEqual(expectedResult);
	});
	it("should name the gap when no period ends a year before", () => {
		const file = growingFile(["2026-01-31"], [125]);

		const expectedResult = {
			value: "25.0%",
			less: undefined,
			notes: ["Our data has no value for the year before."],
		};

		const facts = valueFacts(file, [], "annual", GROWTH, "2026-01-31");
		const result = {
			value: facts?.value,
			less: facts?.less,
			notes: facts?.notes,
		};

		expect(result).toEqual(expectedResult);
	});
});

describe("restsOnDerivedQuarter", () => {
	const { financials } = parseCompanyFile(goldCompanyFiles.AAPL);
	const net = {
		name: "Net income",
		concept: "NetIncome",
		operator: "+",
	} as const;
	const cash = {
		name: "Operating cash flow",
		concept: "OperatingCashFlow",
		operator: "+",
	} as const;
	const always = { needed: false, insteadOf: [] };

	it.each<[string, FactsFigure, PeriodView, string, boolean]>([
		[
			"its line is filed",
			{ key: "a", parts: [net] },
			"quarterly",
			"2026-06-27",
			false,
		],
		[
			"its line is derived",
			{ key: "a", parts: [cash] },
			"quarterly",
			"2026-06-27",
			true,
		],
		[
			"one of two lines is derived",
			{ key: "a", parts: [net, cash] },
			"quarterly",
			"2026-06-27",
			true,
		],
		[
			"its derived line does not count",
			{
				key: "a",
				parts: [net, cash],
				rest: [
					{ ...net, ...always },
					{ ...cash, ...always, insteadOf: ["NetIncome"] },
				],
			},
			"quarterly",
			"2026-06-27",
			false,
		],
	])(
		"should say whether the value rests on a derived quarter when %s",
		(_, figure, view, end, expectedResult) => {
			const block = financials[view];
			const index = block.periods.findIndex(({ endsOn }) => endsOn === end);

			const result = restsOnDerivedQuarter(block, view, figure, index);

			expect(result).toBe(expectedResult);
		},
	);

	it("should say that the value rests on no derived quarter when the file flags its line in a year", () => {
		const { annual } = financials;
		const flagged = {
			...annual,
			derived: () => annual.periods.map(() => true),
		};
		const figure = { key: "a", parts: [cash] };
		const latest = annual.periods.length - 1;

		const expectedResult = false;

		const result = restsOnDerivedQuarter(flagged, "annual", figure, latest);

		expect(result).toBe(expectedResult);
	});
});

describe("valueFacts of a return", () => {
	const ENDS = ["2025-01-31", "2026-01-31"] as IsoDate[];

	/** The view of the return `key` for FY2026, with a net income of $30 and the given `lines`. */
	function returnFacts(
		key: string,
		ends: readonly string[],
		lines: Readonly<Record<string, readonly (number | null)[]>>,
		known: readonly ValueOrigin[] = [],
	) {
		const file = provenanceCompanyFile();
		const annual = {
			period_ends: [...ends],
			lines: { NetIncome: ends.map(() => 30), ...lines },
			derived: {},
			metrics: minimalMetrics(ends.length),
		};
		const [figure] = factsFigures([{ key }]);
		return valueFacts(
			parseCompanyFile({
				...file,
				financials: { ...file.financials, annual },
			}),
			known,
			"annual",
			figure,
			"2026-01-31",
		);
	}

	it.each([
		["returnOnEquity", "Equity", "equity"],
		["returnOnAssets", "Assets", "assets"],
	])(
		"should divide by the average of the balance when the figure is %s",
		(key, concept, name) => {
			const lines = { [concept]: [100, 200] };

			const expectedResult = {
				value: "20.0%",
				lines: [
					{ name: "Net income", operator: "+", value: "$30" },
					{
						name: `Average ${name}, ($100 + $200) ÷ 2`,
						operator: "÷",
						value: "$150",
					},
				],
				notes: undefined,
				parts: [
					["Net income", "$30"],
					[`${concept}, FY2025`, "$100"],
					[`${concept}, FY2026`, "$200"],
				],
			};

			const facts = returnFacts(key, ENDS, lines);
			const result = {
				value: facts?.value,
				lines: facts?.lines,
				notes: facts?.notes,
				parts: facts?.parts.map(({ name, value }) => [name, value]),
			};

			expect(result).toEqual(expectedResult);
		},
	);

	it("should give each balance the facts of its own date when the origins hold both dates", () => {
		const equity = [100, 200];
		const known = ENDS.map(
			(endsOn, year): ValueOrigin => ({
				concept: "Equity",
				view: "annual",
				endsOn,
				rules: [],
				add: [
					{
						element: "StockholdersEquity",
						value: equity[year],
						startsOn: null,
						endsOn,
						accessionNumber: "0001640147-26-000008",
					},
				],
				subtract: [],
				leftOut: [],
			}),
		);

		const expectedResult = [
			["Equity, FY2025", ["At 31 Jan 2025", "$100"]],
			["Equity, FY2026", ["At 31 Jan 2026", "$200"]],
		];

		const facts = returnFacts(
			"returnOnEquity",
			ENDS,
			{ Equity: equity },
			known,
		);
		const result = facts?.parts
			.slice(1)
			.map(({ name, origin }) => [
				name,
				...(origin?.steps ?? []).map(({ period, value }) => [period, value]),
			]);

		expect(result).toEqual(expectedResult);
	});

	it("should show how the lines give the balance when the balance has more than one line", () => {
		const lines = {
			Equity: [120, 230],
			Goodwill: [20, 20],
			IntangibleAssets: [null, 10],
		};

		const expectedResult = {
			value: "20.0%",
			average: "Average tangible equity, ($100 + $200) ÷ 2",
			notes: [
				"FY2025: equity $120 − goodwill $20 − intangible assets without a value, which counts as zero = $100.",
				"FY2026: equity $230 − goodwill $20 − intangible assets $10 = $200.",
			],
			parts: [
				"Net income",
				"Equity, FY2025",
				"Goodwill, FY2025",
				"Equity, FY2026",
				"Goodwill, FY2026",
				"Intangible assets, FY2026",
			],
		};

		const facts = returnFacts("returnOnTangibleEquity", ENDS, lines);
		const result = {
			value: facts?.value,
			average: facts?.lines?.[1].name,
			notes: facts?.notes,
			parts: facts?.parts.map(({ name }) => name),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should put the balance at the end in parentheses when it is below zero", () => {
		const lines = { Equity: [10, -2] };

		const expectedResult = "Average equity, ($10 + (−$2)) ÷ 2";

		const result = returnFacts("returnOnEquity", ENDS, lines)?.lines?.[1].name;

		expect(result).toBe(expectedResult);
	});

	it("should print two decimals when the average ends in half a dollar", () => {
		const lines = { Equity: [100, 201] };

		const expectedResult = "$150.50";

		const result = returnFacts("returnOnEquity", ENDS, lines)?.lines?.[1].value;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["the file starts with the year", ["2026-01-31"], [200]],
		[
			"the period before ends less than a year earlier",
			["2025-10-31", "2026-01-31"],
			[100, 200],
		],
		["the average is not above zero", ENDS, [-300, 200]],
		["the balance at the start is missing", ENDS, [null, 200]],
		["the balance at the end is missing", ENDS, [100, null]],
	])("should be null when %s", (_, ends, equity) => {
		const lines = { Equity: equity };

		const expectedResult = null;

		const result = returnFacts("returnOnEquity", ends, lines);

		expect(result).toBe(expectedResult);
	});
});

describe("valueFacts of the interest expense", () => {
	const ENDS = ["2025-01-31", "2026-01-31"] as IsoDate[];

	/** The view of the figure `key` for FY2026, with an operating income of $50 and a free cash flow of $24. */
	function interestFacts(key: string, interest: number) {
		const file = provenanceCompanyFile();
		const twice = (value: number) => ENDS.map(() => value);
		const annual = {
			period_ends: [...ENDS],
			lines: {
				InterestExpense: twice(interest),
				OperatingIncome: twice(50),
				OperatingCashFlow: twice(30),
				CapitalExpenditures: twice(6),
				LongTermDebtIncludingCurrentMaturities: [100, 300],
			},
			derived: {},
			metrics: { ...minimalMetrics(ENDS.length), free_cash_flow: twice(24) },
		};
		const [figure] = factsFigures([{ key }]);
		return valueFacts(
			parseCompanyFile({
				...file,
				financials: { ...file.financials, annual },
			}),
			[],
			"annual",
			figure,
			ENDS[1],
		);
	}

	it.each([
		{
			key: "costOfDebt",
			value: "2.0%",
			lines: [
				["+", "Interest expense", "$4"],
				["÷", "Average long-term debt, ($100 + $300) ÷ 2", "$200"],
			],
		},
		{
			key: "operatingCoverage",
			value: "12.5×",
			lines: [
				["+", "Operating income", "$50"],
				["÷", "Interest expense", "$4"],
			],
		},
		{
			key: "cashCoverage",
			value: "6.0×",
			lines: [
				["+", "Free cash flow, $30 − $6", "$24"],
				["÷", "Interest expense", "$4"],
			],
		},
	])(
		"should write the calculation when the figure is $key",
		({ key, ...expectedResult }) => {
			const interest = 4;

			const facts = interestFacts(key, interest);
			const result = {
				value: facts?.value,
				lines: (facts?.lines ?? facts?.parts)?.map(
					({ operator, name, value }) => [operator, name, value],
				),
			};

			expect(result).toEqual(expectedResult);
		},
	);

	it.each(["costOfDebt", "operatingCoverage", "cashCoverage"])(
		"should return null when the interest expense is zero and the figure is %s",
		(key) => {
			const interest = 0;

			const expectedResult = null;

			const result = interestFacts(key, interest);

			expect(result).toBe(expectedResult);
		},
	);
});

describe("valueFacts of a figure without a metric", () => {
	it("should take the value from the line when the figure names no metric", () => {
		const file = provenanceCompanyFile();

		const expectedResult = "$1,221,942,000";

		const result = factsOf(file, "annual", OPERATING_LINE)?.value;

		expect(result).toBe(expectedResult);
	});
});

describe("factsFigures", () => {
	const statementCards = overviewCards(
		parseCompanyFile(provenanceCompanyFile()),
		"annual",
	).filter(({ number }) => number !== "1.6");

	it.each(statementCards)(
		"should have a figure for each series when card $number opens its filed facts",
		({ data: { series } }) => {
			const expectedResult = series.map(({ key }) => key);

			const result = factsFigures(series).map(({ key }) => key);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should name the lines of each figure when the series are those of cards 1.1 and 1.5", () => {
		const series = [
			{ key: "revenue" },
			{ key: "netIncome" },
			{ key: "cashAndInvestments" },
			{ key: "longTermDebt" },
			{ key: "totalLongTermDebt" },
		];

		const expectedResult = [
			["Revenue"],
			["NetIncome"],
			["CashAndEquivalents", "ShortTermInvestments"],
			["LongTermDebt"],
			["LongTermDebtIncludingCurrentMaturities"],
		];

		const result = factsFigures(series).map(({ parts }) =>
			parts.map(({ concept }) => concept),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should leave a series out when it has no figure", () => {
		const series = [{ key: "sharesOutstanding" }];

		const expectedResult: string[] = [];

		const result = factsFigures(series).map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});
});

describe("rowFigure", () => {
	it("should read the one line of the row when the row is a line of the file", () => {
		const row = { key: "Assets", label: "Total assets" };

		const expectedResult = {
			key: "Assets",
			parts: [{ name: "Total assets", concept: "Assets", operator: "+" }],
		};

		const result = rowFigure(row);

		expect(result).toEqual(expectedResult);
	});

	it("should divide the line by the revenue when the row is a margin", () => {
		const row = { key: "netMargin", label: "Net margin" };

		const expectedResult = [
			["+", "NetIncome"],
			["÷", "Revenue"],
		];

		const result = rowFigure(row).parts.map(({ operator, concept }) => [
			operator,
			concept,
		]);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["AAPL", goldCompanyFiles.AAPL, 381],
		["MSFT", goldCompanyFiles.MSFT, 380],
		["JPM", jpmorganCompanyFile, 368],
		["TRV", travelersCompanyFile, 333],
	])(
		"should show the size of each value of the latest columns when the company is %s",
		(_, json, compared) => {
			const file = parseCompanyFile(json);
			const layout = layoutOf(statementLayouts, file.company.template);
			const views: readonly PeriodView[] = ["annual", "quarterly"];
			// The view rounds a margin to 0.1% and an amount per share to cents.
			const matches = (shown: string, cell: number, kind: string) =>
				kind === "margin"
					? Math.abs(Number(shown) - Math.abs(cell) * 100) < 0.051
					: Math.abs(Number(shown) - Math.abs(cell)) < 0.0051;

			const expectedResult = { compared, mismatches: [] };

			const cells = views.flatMap((view) =>
				STATEMENTS.flatMap(({ key: statement }) => {
					const nodes = allNodes(statementTree(statement, layout));
					return statementColumns(file, statement, view)
						.slice(0, 3)
						.flatMap(({ key: end, label, read }) =>
							nodes.flatMap((node) => {
								const figure = rowFigure(node);
								const value = node.value(read);
								if (value === null) return [];
								const facts =
									end === TTM
										? trailingFacts(file, [], statement, figure)
										: valueFacts(file, [], view, figure, end);
								const shown = facts?.value;
								return [
									{
										name: `${node.label}, ${label}`,
										matches: matches(
											shown?.replace(/[^\d.]/g, "") ?? "none",
											value,
											node.kind,
										),
									},
								];
							}),
						);
				}),
			);
			const result = {
				compared: cells.length,
				mismatches: cells
					.filter((cell) => !cell.matches)
					.map(({ name }) => name),
			};

			expect(result).toEqual(expectedResult);
		},
	);
});

describe("statementFigures", () => {
	const file = parseCompanyFile(provenanceCompanyFile());
	const nodes = statementTree(
		"cashFlow",
		layoutOf(statementLayouts, file.company.template),
	);

	it("should open the first row with a value when the first row has none in the newest period", () => {
		const columns = statementColumns(file, "cashFlow", "annual");

		const expectedResult = {
			key: "OperatingCashFlow",
			end: "2026-01-31",
			label: "FY2026",
		};

		const result = statementFigures(nodes, columns).newest;

		expect(result).toEqual(expectedResult);
	});

	it("should offer the TTM column first when the statement has one", () => {
		const [latest, ...older] = statementColumns(file, "cashFlow", "annual");
		const ttm = { ...latest, key: TTM, label: "TTM", ttm: true };

		const expectedResult = ["ttm", "2026-01-31", "2025-01-31"];

		const result = statementFigures(nodes, [ttm, latest, ...older]).periods.map(
			({ key }) => key,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should leave a period out when no row has a value in it", () => {
		const [newest, ...older] = statementColumns(file, "cashFlow", "annual");
		const columns = [{ ...newest, read: () => null }, ...older];

		const expectedResult = [{ key: "2025-01-31", label: "FY2025" }];

		const result = statementFigures(nodes, columns).periods;

		expect(result).toEqual(expectedResult);
	});
});

describe('valueFacts of an "Other …" row', () => {
	const REST = [
		["Total assets", "Assets", "+", true, []],
		["Current assets", "CurrentAssets", "−", false, []],
		["Inventory, net", "Inventory", "−", false, ["CurrentAssets"]],
		["Goodwill", "Goodwill", "−", false, []],
	] as const;

	/** The view of the row "Other assets" in the newest period, with made-up amounts of four quarters. */
	function otherFacts(
		lines: Readonly<Record<string, readonly (number | null)[]>>,
		column: "quarter" | "ttm" | "latest" = "quarter",
	) {
		const file = provenanceCompanyFile();
		const ends = ["2025-10-31", "2026-01-31", "2026-04-30", "2026-07-31"];
		const quarterly = {
			period_ends: ends,
			lines,
			derived: {},
			metrics: minimalMetrics(ends.length),
		};
		const parsed = parseCompanyFile({
			...file,
			financials: { ...file.financials, quarterly },
		});
		const figure = rowFigure({
			key: "otherAssets",
			label: "Other assets",
			rest: REST.map(([name, concept, operator, needed, insteadOf]) => ({
				name,
				concept,
				operator,
				needed,
				insteadOf,
			})),
		});
		// The cash flow has no such lines, so its TTM column adds four quarters of each.
		const facts =
			column === "quarter"
				? valueFacts(parsed, [], "quarterly", figure, "2026-07-31")
				: trailingFacts(
						parsed,
						[],
						column === "ttm" ? "cashFlow" : "balance",
						figure,
					);
		return (
			facts && {
				value: facts.value,
				lines: (facts.lines ?? facts.parts).map(({ operator, name, value }) => [
					operator,
					name,
					value,
				]),
				notes: facts.notes,
			}
		);
	}

	const four = (value: number | null) => [value, value, value, value];

	it("should subtract each part when every part has a value", () => {
		const lines = {
			Assets: four(100),
			CurrentAssets: four(60),
			Inventory: four(20),
			Goodwill: four(10),
		};

		const expectedResult = {
			value: "$30",
			lines: [
				["+", "Total assets", "$100"],
				["−", "Current assets", "$60"],
				["−", "Goodwill", "$10"],
			],
			notes: undefined,
		};

		const result = otherFacts(lines);

		expect(result).toEqual(expectedResult);
	});

	it("should subtract the part below a line and name both gaps when the line has no value", () => {
		const lines = { Assets: four(100), Inventory: four(20) };

		const expectedResult = {
			value: "$80",
			lines: [
				["+", "Total assets", "$100"],
				["−", "Inventory, net", "$20"],
			],
			notes: [
				'Our data lacks a value for these lines, so the result can still hold them or a part of them: "Current assets", "Goodwill".',
			],
		};

		const result = otherFacts(lines);

		expect(result).toEqual(expectedResult);
	});

	it("should name a line and the one below it when neither has a value", () => {
		const lines = { Assets: four(100), Goodwill: four(10) };

		const expectedResult = [
			'Our data lacks a value for these lines, so the result can still hold them or a part of them: "Current assets", "Inventory, net".',
		];

		const result = otherFacts(lines)?.notes;

		expect(result).toEqual(expectedResult);
	});

	it("should put a later quarter in parentheses when its amount is below zero", () => {
		const lines = { Assets: [-1, -2, 3, 4], CurrentAssets: four(1) };

		const expectedResult = "Total assets, −$1 + (−$2) + $3 + $4";

		const result = otherFacts(lines, "ttm")?.lines[0][1];

		expect(result).toBe(expectedResult);
	});

	it("should leave a line out of TTM when one of its quarters has no value", () => {
		const lines = {
			Assets: four(100),
			CurrentAssets: four(60),
			Goodwill: [null, 10, 10, 10],
		};

		const expectedResult = {
			value: "$160",
			lines: [
				["+", "Total assets, $100 + $100 + $100 + $100", "$400"],
				["−", "Current assets, $60 + $60 + $60 + $60", "$240"],
			],
			notes: [
				'Our data lacks a value for these lines, so the result can still hold them or a part of them: "Goodwill".',
			],
		};

		const result = otherFacts(lines, "ttm");

		expect(result).toEqual(expectedResult);
	});

	it("should write each line without a formula when the balance sheet reads the latest quarter", () => {
		const lines = { Assets: four(100), CurrentAssets: four(60) };

		const expectedResult = [
			["+", "Total assets", "$100"],
			["−", "Current assets", "$60"],
		];

		const result = otherFacts(lines, "latest")?.lines;

		expect(result).toEqual(expectedResult);
	});

	it.each(["quarter", "ttm"] as const)(
		"should have no facts when the total has no value in the column %s",
		(column) => {
			const lines = { Assets: four(null), Goodwill: four(10) };

			const expectedResult = null;

			const result = otherFacts(lines, column);

			expect(result).toBe(expectedResult);
		},
	);
});

describe("trailingFacts", () => {
	type Quarter = readonly [
		end: string,
		revenue: number,
		income: number,
		capex: number,
	];

	const QUARTERS = [
		["2025-10-31", 10, 4, 1],
		["2026-01-31", 20, 5, 2],
		["2026-04-30", 30, 6, 3],
		["2026-07-31", 40, 10, 4],
	] as const satisfies readonly Quarter[];

	/** The view of the row `key` over four quarters, with made-up amounts. */
	function trailingFactsOf(
		statement: StatementKey,
		key: string,
		{
			quarters = QUARTERS,
			known = [],
		}: {
			quarters?: readonly Quarter[];
			known?: readonly ValueOrigin[];
		} = {},
	) {
		const file = provenanceCompanyFile();
		const lines = {
			Revenue: quarters.map(([, revenue]) => revenue),
			OperatingCashFlow: quarters.map(([, revenue]) => revenue),
			NetIncome: quarters.map(([, , income]) => income),
			CapitalExpenditures: quarters.map(([, , , capex]) => capex),
			CashAndRestrictedCash: quarters.map(([, revenue]) => revenue),
		};
		const quarterly = {
			period_ends: quarters.map(([end]) => end),
			lines,
			derived: {},
			metrics: minimalMetrics(quarters.length),
		};
		const figure = rowFigure({ key, label: key });
		return trailingFacts(
			parseCompanyFile({
				...file,
				financials: { ...file.financials, quarterly },
			}),
			known,
			statement,
			figure,
		);
	}

	it("should add the latest four quarters when the row is one line", () => {
		const expectedResult = {
			value: "$100",
			parts: [
				["+", "Revenue, Q3 FY2026", "$10"],
				["+", "Revenue, Q4 FY2026", "$20"],
				["+", "Revenue, Q1 FY2027", "$30"],
				["+", "Revenue, Q2 FY2027", "$40"],
			],
		};

		const facts = trailingFactsOf("income", "Revenue");
		const result = {
			value: facts?.value,
			parts: facts?.parts.map(({ operator, name, value }) => [
				operator,
				name,
				value,
			]),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should divide the sums of four quarters when the row is a margin", () => {
		const expectedResult = {
			value: "25.0%",
			lines: [
				{
					name: "Net income, $4 + $5 + $6 + $10",
					operator: "+",
					value: "$25",
				},
				{
					name: "Revenue, $10 + $20 + $30 + $40",
					operator: "÷",
					value: "$100",
				},
			],
		};

		const facts = trailingFactsOf("income", "netMargin");
		const result = { value: facts?.value, lines: facts?.lines };

		expect(result).toEqual(expectedResult);
	});

	it("should subtract the capital expenditures when the row is the free cash flow", () => {
		const expectedResult = "$90";

		const result = trailingFactsOf("cashFlow", "freeCashFlow")?.value;

		expect(result).toBe(expectedResult);
	});

	it("should take the latest quarter alone when the line states a moment", () => {
		const expectedResult = [["CashAndRestrictedCash, Q2 FY2027", "$40"]];

		const result = trailingFactsOf(
			"cashFlow",
			"CashAndRestrictedCash",
		)?.parts.map(({ name, value }) => [name, value]);

		expect(result).toEqual(expectedResult);
	});

	it("should give each quarter its own facts when the origins hold two views", () => {
		const origin = (view: PeriodView, value: number): ValueOrigin => ({
			concept: "Revenue",
			view,
			endsOn: "2026-01-31" as IsoDate,
			rules: [],
			add: [
				{
					element: "Revenues",
					value,
					startsOn: "2025-11-01" as IsoDate,
					endsOn: "2026-01-31" as IsoDate,
					accessionNumber: "0001640147-26-000008",
				},
			],
			subtract: [],
			leftOut: [],
		});
		const known = [origin("annual", 80), origin("quarterly", 20)];

		const expectedResult = ["$20"];

		const result = trailingFactsOf("income", "Revenue", { known })?.facts.map(
			({ value }) => value,
		);

		expect(result).toEqual(expectedResult);
	});

	it.each([0, -10])(
		"should have no facts when the revenue of each quarter is %d",
		(revenue) => {
			const quarters = QUARTERS.map(
				([end, , income, capex]): Quarter => [end, revenue, income, capex],
			);

			const expectedResult = null;

			const result = trailingFactsOf("income", "netMargin", { quarters });

			expect(result).toBe(expectedResult);
		},
	);

	it("should have no facts when the file holds fewer than four quarters", () => {
		const quarters = QUARTERS.slice(1);

		const expectedResult = null;

		const result = trailingFactsOf("income", "Revenue", { quarters });

		expect(result).toBe(expectedResult);
	});
});

describe("Calculation", () => {
	it("should reject the facts when it adds two facts of parts of the company", () => {
		type ExpectedResult = false;

		type Result = readonly [
			DimensionalFact,
			DimensionalFact,
		] extends Calculation["add"]
			? true
			: false;

		expectTypeOf<Result>().toEqualTypeOf<ExpectedResult>();
	});
});

describe("factRows", () => {
	it("should name the segment of the file, or the member as filed, when two facts differ only in the member", () => {
		const file = parseCompanyFile(goldCompanyFiles.GOOGL);
		const calculationOf = (member: string): Calculation => ({
			rules: [],
			add: [
				{
					element: "Revenues",
					value: 1,
					startsOn: "2025-01-01" as IsoDate,
					endsOn: "2025-12-31" as IsoDate,
					accessionNumber: "0000000000-26-000001",
					dimensions: [{ axis: "Geographical", member }],
				},
			],
			subtract: [],
			leftOut: [],
		});
		const calculations = [calculationOf("US"), calculationOf("LATAM")];

		const expectedResult = [
			"Geographical: United States",
			"Geographical: LATAM",
		];

		const result = factRows(file, calculations, String).map(
			({ covers }) => covers,
		);

		expect(result).toEqual(expectedResult);
	});
});
