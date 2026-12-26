import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import {
	dependentCompanies,
	manyDependentCompanies,
	withDependentCompanies,
} from "../../../test/fixtures/company/with-large-customers";
import { dependentCompaniesCard } from "./dependentCompanies";

describe("dependentCompaniesCard", () => {
	it("should return null when no company names this one", () => {
		const file = parseCompanyFile(minimalCompanyFile());

		const expectedResult = null;

		const result = dependentCompaniesCard(file);

		expect(result).toBe(expectedResult);
	});

	it.each([
		[
			"the count of all companies",
			"the file holds only a part of them",
			manyDependentCompanies(),
			"Share of their total revenue · the 10 largest of 21 shares",
		],
		[
			"no count",
			"the file holds every company",
			withDependentCompanies(),
			"Share of their total revenue",
		],
	])("should give %s when %s", (_shown, _condition, file, expectedResult) => {
		const result = dependentCompaniesCard(file)?.caption;

		expect(result).toBe(expectedResult);
	});

	it("should list the largest share first when the file has another order", () => {
		const file = parseCompanyFile({
			...minimalCompanyFile(),
			dependent_companies: dependentCompanies([
				["2025-12-31", "Example Foods Inc.", 0.12, "0000000004"],
				["2025-12-31", "Example Supplier Corp", 0.41, "0000000003"],
			]),
		});

		const expectedResult = ["41.0%", "12.0%"];

		const result = dependentCompaniesCard(file)?.rows.map(({ share }) => share);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the largest shares and give the count when the limit is below the number of companies", () => {
		const file = parseCompanyFile({
			...minimalCompanyFile(),
			dependent_companies: dependentCompanies([
				["2025-12-31", "Example Foods Inc.", 0.12, "0000000004"],
				["2025-12-31", "Example Tools Inc.", 0.25, "0000000005"],
				["2025-12-31", "Example Supplier Corp", 0.41, "0000000003"],
			]),
		});

		const expectedResult = {
			caption: "Share of their total revenue · the 2 largest of 3 shares",
			shares: ["41.0%", "25.0%"],
		};

		const card = dependentCompaniesCard(file, 2);
		const result = {
			caption: card?.caption,
			shares: card?.rows.map(({ share }) => share),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should link to the report of the dependent company when a row names one", () => {
		const expectedResult = {
			key: "0000000003",
			name: "EXAMPLE SUPPLIER CORP",
			filedName: "Example Supplier Corp",
			cik: "0000000003",
			share: "41.0%",
			report: "FY2025",
			accessionNumber: "0000000003-26-000001",
			edgarUrl:
				"https://www.sec.gov/Archives/edgar/data/3/000000000326000001/0000000003-26-000001-index.htm",
		};

		const result = dependentCompaniesCard(withDependentCompanies())?.rows[0];

		expect(result).toEqual(expectedResult);
	});
});
