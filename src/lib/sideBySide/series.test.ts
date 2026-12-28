import { describe, expect, it } from "vitest";

import type { CompanyFile } from "../company/companyFile";
import { parseCompanyFile } from "../company/parseCompanyFile";
import type { IsoDate } from "../company/types";
import { goldCompanyFiles } from "../../test/fixtures/company/gold-company-files";
import {
	type ComparisonMetric,
	type MetricSeries,
	toComparisonCompany,
	windowStart,
} from "./series";

const apple: CompanyFile = parseCompanyFile(goldCompanyFiles.AAPL);
const nvidia: CompanyFile = parseCompanyFile(goldCompanyFiles.NVDA);

/** The value of each metric at the latest period of `series`. */
function latestValues(series: MetricSeries) {
	return Object.fromEntries(
		Object.entries(series).map(([metric, points]) => [
			metric,
			points.at(-1)?.value,
		]),
	) as Record<ComparisonMetric, number | null>;
}

describe("toComparisonCompany", () => {
	it("should map each metric to its gold field when given the annual block of Apple", () => {
		const expectedResult = {
			revenue: 478834000000,
			"operating-income": 158063000000,
			"net-income": 132175000000,
			"capital-expenditures": 9041000000,
			"free-cash-flow": 136056000000,
			"operating-margin": 0.3301,
			"revenue-growth": 0.150598,
		};

		const result = latestValues(
			toComparisonCompany(apple, "AAPL").series.annual,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should map each metric to its gold field when given the quarterly block of Apple", () => {
		const expectedResult = {
			revenue: 114477000000,
			"operating-income": 35631000000,
			"net-income": 30711000000,
			"capital-expenditures": 2242000000,
			"free-cash-flow": 25859000000,
			"operating-margin": 0.31125,
			"revenue-growth": 0.117219,
		};

		const result = latestValues(
			toComparisonCompany(apple, "AAPL").series.quarterly,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the annual periods from 1 January ten years before as_of when as_of is in 2026", () => {
		const expectedResult = { first: "2016-09-24", count: 11 };

		const revenue = toComparisonCompany(apple, "AAPL").series.annual.revenue;
		const result = { first: revenue[0].periodEnd, count: revenue.length };

		expect(result).toEqual(expectedResult);
	});

	it("should keep the quarters from 1 January five years before as_of when as_of is in 2026", () => {
		const expectedResult = { first: "2021-03-27", count: 23 };

		const revenue = toComparisonCompany(apple, "AAPL").series.quarterly.revenue;
		const result = { first: revenue[0].periodEnd, count: revenue.length };

		expect(result).toEqual(expectedResult);
	});

	it("should keep a missing value as null when the company files no capital expenditures for a year", () => {
		const expectedResult = {
			periodEnd: "2016-01-31",
			value: null,
			isCalculated: false,
		};

		const result = toComparisonCompany(nvidia, "NVDA").series.annual[
			"capital-expenditures"
		][0];

		expect(result).toEqual(expectedResult);
	});

	it.each<[string, ComparisonMetric, "annual" | "quarterly", boolean]>([
		["a year copies a filed line", "revenue", "annual", false],
		["a quarter is derived", "capital-expenditures", "quarterly", true],
		["a metric is a ratio", "operating-margin", "annual", true],
	])(
		"should say whether a value is calculated when %s",
		(_, metric, period, isCalculated) => {
			const expectedResult = isCalculated;

			const { series } = toComparisonCompany(apple, "AAPL");
			const result = series[period][metric].some((point) => point.isCalculated);

			expect(result).toBe(expectedResult);
		},
	);

	it("should copy the name, main ticker, currency, fiscal year end month, and as of day when given Apple", () => {
		const expectedResult = {
			ticker: "AAPL",
			name: "APPLE INC.",
			currency: "USD",
			fiscalYearEndMonth: 9,
			asOf: apple.company.asOf,
		};

		const { series: _series, ...result } = toComparisonCompany(apple, "AAPL");

		expect(result).toEqual(expectedResult);
	});

	it("should name the company by the main ticker when loaded with a second ticker", () => {
		const alphabet = parseCompanyFile(goldCompanyFiles.GOOGL);

		const expectedResult = "GOOGL";

		const result = toComparisonCompany(alphabet, "GOOG").ticker;

		expect(result).toBe(expectedResult);
	});

	it("should name the company by the requested ticker when the file lists no ticker", () => {
		const file: CompanyFile = {
			...apple,
			company: { ...apple.company, tickers: [] },
		};

		const expectedResult = "AAPL";

		const result = toComparisonCompany(file, "AAPL").ticker;

		expect(result).toBe(expectedResult);
	});
});

describe("windowStart", () => {
	it("should return 1 January ten years earlier when the period is annual", () => {
		const expectedResult = "2016-01-01";

		const result = windowStart("2026-12-04" as IsoDate, "annual");

		expect(result).toBe(expectedResult);
	});

	it("should return 1 January five years earlier when the period is quarterly", () => {
		const expectedResult = "2021-01-01";

		const result = windowStart("2026-01-01" as IsoDate, "quarterly");

		expect(result).toBe(expectedResult);
	});
});
