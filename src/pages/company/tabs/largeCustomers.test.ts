import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import { withLargeCustomers } from "../../../test/fixtures/company/with-large-customers";
import { largeCustomersCard } from "./largeCustomers";

describe("largeCustomersCard", () => {
	it("should return null when the company file holds no large customer", () => {
		const file = parseCompanyFile(minimalCompanyFile());

		const expectedResult = null;

		const result = largeCustomersCard(file, null);

		expect(result).toBe(expectedResult);
	});

	it("should list the fiscal years newest first when the file holds two", () => {
		const expectedResult = ["FY2026", "FY2025"];

		const result = largeCustomersCard(withLargeCustomers(), null)?.years.map(
			({ label }) => label,
		);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["the newest year", "no year is chosen", null, "FY2026"],
		["the chosen year", "the file holds it", "2025-01-26", "FY2025"],
		[
			"the newest year",
			"the file lacks the chosen one",
			"1999-12-31",
			"FY2026",
		],
	])("should show %s when %s", (_shown, _condition, chosen, expectedResult) => {
		const result = largeCustomersCard(withLargeCustomers(), chosen)?.year.label;

		expect(result).toBe(expectedResult);
	});

	it("should put the largest share first when a year holds several customers", () => {
		const file = withLargeCustomers([
			["2026-01-25", "Customer A", 0.104],
			["2026-01-25", "Customer B", 0.29],
		]);

		const expectedResult = [
			["Customer B", "29.0%"],
			["Customer A", "10.4%"],
		];

		const result = largeCustomersCard(file, null)?.rows.map(
			({ name, share }) => [name, share],
		);

		expect(result).toEqual(expectedResult);
	});

	it("should hold the CIK of the listed company alone when the other customer has no name", () => {
		const expectedResult = ["0000000002", null];

		const result = largeCustomersCard(withLargeCustomers(), null)?.rows.map(
			({ cik }) => cik,
		);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["2026-01-25", "the last fiscal year has a customer", null],
		[
			"2026-01-24",
			"the last fiscal year ends a day later with the same label",
			null,
		],
		[
			"2025-01-26",
			"the last fiscal year has no customer",
			"none in our data after FY2025",
		],
	])(
		"should return the right end note for customers of %s when %s",
		(endsOn, _condition, expectedResult) => {
			const file = withLargeCustomers([[endsOn, "Customer A", 0.12]]);

			const result = largeCustomersCard(file, null)?.ended;

			expect(result).toBe(expectedResult);
		},
	);

	it("should say nothing about later years when an older year is chosen", () => {
		const file = withLargeCustomers([
			["2024-01-28", "Customer A", 0.12],
			["2025-01-26", "Customer A", 0.12],
		]);

		const expectedResult = null;

		const result = largeCustomersCard(file, "2024-01-28")?.ended;

		expect(result).toBe(expectedResult);
	});

	it("should keep the groups apart from the single customers when a year holds both", () => {
		const file = withLargeCustomers([
			["2026-01-25", "Ten Largest Customers", 0.73, null, true],
			["2026-01-25", "Largest Customer", 0.24],
		]);

		const expectedResult = {
			rows: ["Largest Customer"],
			groups: ["Ten Largest Customers"],
		};

		const card = largeCustomersCard(file, null);
		const result = {
			rows: card?.rows.map(({ name }) => name),
			groups: card?.groups.map(({ name }) => name),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should link to the annual report on EDGAR when the file names it", () => {
		const expectedResult =
			"https://www.sec.gov/Archives/edgar/data/1/000000000126000001/0000000001-26-000001-index.htm";

		const result = largeCustomersCard(withLargeCustomers(), null)?.rows[0]
			.edgarUrl;

		expect(result).toBe(expectedResult);
	});
});
