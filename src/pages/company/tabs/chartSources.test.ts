import { describe, expect, it } from "vitest";

import type { ChartSeriesProps } from "../../../components/company/ChartCard";
import type { ValueFacts } from "../../../components/company/ValueFactsSheet";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { provenanceCompanyFile } from "../../../test/fixtures/company/provenance-company-file";
import { chartSources } from "./chartSources";
import { edgarFilingIndexUrl } from "./filingsTable";

const snowflake = parseCompanyFile(provenanceCompanyFile());
const [TEN_K, TEN_Q] = ["0001640147-26-000008", "0001640147-26-000051"];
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

	it("should ask only for the drawn values when a period has no value", () => {
		const asked: string[] = [];

		const expectedResult = ["revenue 2025-01-31", "revenue 2027-01-31"];

		chartSources(snowflake, chartOf(1, null, 0), (key, end) => {
			asked.push(`${key} ${end}`);
			return oneFact;
		});
		const result = asked;

		expect(result).toEqual(expectedResult);
	});
});
