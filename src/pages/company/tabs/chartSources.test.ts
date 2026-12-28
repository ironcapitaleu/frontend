import { describe, expect, it } from "vitest";

import type { ChartSeriesProps } from "../../../components/company/ChartCard";
import type { ValueFacts } from "../../../components/company/ValueFactsSheet";
import {
	parseCompanyFile,
	parseCompanyOrigins,
} from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { minimalMetrics } from "../../../test/fixtures/company/minimal-company-file";
import { provenanceCompanyFile } from "../../../test/fixtures/company/provenance-company-file";
import { appleShareOrigins } from "../../../test/fixtures/company/share-origins";
import { chartSources } from "./chartSources";
import { edgarFilingIndexUrl } from "./filingsTable";
import { shareFacts } from "./shareFacts";
import { factsFigures, valueFacts } from "./valueFacts";

const snowflake = parseCompanyFile(provenanceCompanyFile());
const [TEN_K, TEN_Q] = ["0001640147-26-000008", "0001640147-26-000051"];
const { provenance } = provenanceCompanyFile();
const apple = parseCompanyFile(goldCompanyFiles.AAPL);
/** The filings of the two known share counts of Apple. */
const [BEFORE_THE_SPLIT_10_Q, LATEST_10_K] = [
	"0000320193-20-000062",
	"0000320193-26-000026",
];
const SHARE_REPORTS = [BEFORE_THE_SPLIT_10_Q, LATEST_10_K].map(
	(accessionNumber) => ({ ...apple.filings[0], accessionNumber }),
);
const PERIOD = "1 Feb 2025 to 31 Jan 2026";

/** A chart with one series of `values`, one value per year. */
function chartOf(...values: readonly (number | null)[]): ChartSeriesProps {
	return {
		periods: values.map((_, index) => ({
			label: `FY${2025 + index}`,
			end: `${2025 + index}-01-31`,
		})),
		series: [
			{
				key: "revenue",
				name: "Revenue",
				points: values.map((value) => ({ value })),
				format: String,
			},
		],
	};
}

/** A filed fact with its name, and the filing that holds it. */
type Filed = readonly [name: string, filing: string];

/** The facts of a value whose one line adds each fact of `counted`, and leaves out `leftOut`. */
function factsOf(
	counted: readonly Filed[],
	leftOut: readonly Filed[] = [],
): ValueFacts {
	return {
		value: "$1",
		facts: [...counted, ...leftOut].map(([name, filing]) => ({
			name,
			element: name,
			period: PERIOD,
			value: "$1",
			filing,
			url: edgarFilingIndexUrl(snowflake.company.cik, filing),
		})),
		parts: [
			{
				name: "Revenue",
				operator: "+",
				value: "$1",
				origin: {
					rules: [],
					steps: [
						{
							period: PERIOD,
							operator: "+",
							value: "$1",
							facts: counted.map(([name]) => ({
								name,
								operator: "+",
								value: "$1",
							})),
						},
					],
					leftOut: [],
				},
			},
		],
	};
}

/** A chart of one value, in the period that ends on 31 January 2026. */
const latestValue: ChartSeriesProps = {
	...chartOf(1),
	periods: [{ label: "FY2026", end: "2026-01-31" }],
};

/** A file whose growth in FY2026 has a known filing, but no revenue of FY2025. */
function growthWithoutYearBefore() {
	const raw = provenanceCompanyFile();
	const annual = {
		period_ends: ["2026-01-31"],
		lines: { Revenue: [125] },
		derived: {},
		metrics: { ...minimalMetrics(1), revenue_growth: [0.25] },
	};
	const { values } = parseCompanyOrigins(provenance);
	return {
		file: parseCompanyFile({
			...raw,
			financials: { ...raw.financials, annual },
		}),
		known: values.map((origin) =>
			origin.concept === "OperatingCashFlow"
				? { ...origin, concept: "Revenue" as const }
				: origin,
		),
	};
}

const oneFact = factsOf([["Sales", TEN_K]]);
const [line] = oneFact.parts;

describe("chartSources", () => {
	it.each<[string, ValueFacts, readonly string[], boolean]>([
		["is one filed amount", oneFact, [TEN_K], false],
		[
			"adds two filed amounts",
			factsOf([
				["Sales", TEN_K],
				["Services", TEN_Q],
			]),
			[TEN_K, TEN_Q],
			true,
		],
		[
			"leaves out a fact of another filing",
			factsOf([["Sales", TEN_K]], [["Services", TEN_Q]]),
			[TEN_K],
			false,
		],
		["has two lines", { ...oneFact, parts: [line, line] }, [TEN_K], true],
		["multiplies by a split", { ...oneFact, lines: [line] }, [TEN_K], true],
	])(
		"should name the filings that count when a value %s",
		(_, facts, filings, isCalculated) => {
			const expectedResult = [{ filings, isCalculated }];

			const result = chartSources(snowflake, chartOf(1), () => facts);

			expect(result).toEqual(expectedResult);
		},
	);

	it.each<[string, ValueFacts | null]>([
		["the value has no facts", null],
		[
			"one line has no known fact",
			{ ...oneFact, parts: [line, { ...line, origin: null }] },
		],
		["no fact counts", factsOf([], [["Sales", TEN_K]])],
		[
			"the file does not list one of the filings",
			factsOf([
				["Sales", TEN_K],
				["Services", "0001640147-20-000001"],
			]),
		],
	])("should know no filings when %s", (_, facts) => {
		const expectedResult = null;

		const [result] = chartSources(snowflake, chartOf(1), () => facts);

		expect(result.filings).toBe(expectedResult);
	});

	it.each<[string, ValueFacts | null]>([
		["has no facts", null],
		[
			"has a line without a known fact",
			{ ...oneFact, parts: [{ ...line, origin: null }] },
		],
	])(
		"should say that a value is calculated when its quarter is derived and it %s",
		(_, facts) => {
			const [series] = latestValue.series;
			const chart = {
				...latestValue,
				series: [{ ...series, points: [{ value: 1, derived: true }] }],
			};

			const expectedResult = [{ filings: null, isCalculated: true }];

			const result = chartSources(snowflake, chart, () => facts);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should give one source per drawn value when a period has no value", () => {
		const expectedResult = 2;

		const result = chartSources(
			snowflake,
			chartOf(1, null, 0),
			() => oneFact,
		).length;

		expect(result).toBe(expectedResult);
	});

	it("should name both filings when a fourth quarter is the year minus nine months", () => {
		const [figure] = factsFigures([{ key: "freeCashFlow" }]);
		const { values } = parseCompanyOrigins(provenance);

		const expectedResult = { filings: [TEN_K, TEN_Q], isCalculated: true };

		const [{ filings, isCalculated }] = chartSources(
			snowflake,
			latestValue,
			(_, end) => valueFacts(snowflake, values, "quarterly", figure, end),
		);
		const result = { filings: [...new Set(filings)], isCalculated };

		expect(result).toEqual(expectedResult);
	});

	it("should know no filings when our data lacks the revenue that a growth divides by", () => {
		const { file, known } = growthWithoutYearBefore();
		const [figure] = factsFigures([{ key: "revenueGrowth" }]);

		const expectedResult = [{ filings: null, isCalculated: true }];

		const result = chartSources(file, latestValue, (_, end) =>
			valueFacts(file, known, "annual", figure, end),
		);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["no split follows its filing", "2026-09-26", LATEST_10_K, false],
		["a split follows its filing", "2020-06-27", BEFORE_THE_SPLIT_10_Q, true],
	])(
		"should name the filing of a share count when %s",
		(_, end, filing, isCalculated) => {
			const expectedResult = [{ filings: [filing], isCalculated }];

			const result = chartSources(
				{ ...apple, filings: SHARE_REPORTS },
				{ ...latestValue, periods: [{ end }] },
				(__, endsOn) => shareFacts(apple, appleShareOrigins(), endsOn),
			);

			expect(result).toEqual(expectedResult);
		},
	);
});
