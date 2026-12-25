import { describe, expect, it } from "vitest";

import { makeScreenerRow } from "../../test/fixtures/screener/screener-rows";
import { savedCompanyEntries } from "./companyEntries";

const saved = (cik: string, day: string) => ({ cik, savedAt: new Date(day) });

/** The CIKs of the entries, in their order. */
const order = (...input: Parameters<typeof savedCompanyEntries>) =>
	savedCompanyEntries(...input).map(({ company }) => company.cik);

describe("savedCompanyEntries", () => {
	it("should pair a company with its row when the file holds it", () => {
		const company = saved("1", "2026-12-01");
		const row = makeScreenerRow({ cik: "1" });

		const expectedResult = [{ company, row }];

		const result = savedCompanyEntries(
			[company],
			[makeScreenerRow({ cik: "2" }), row],
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep a company without a row when the file does not hold it", () => {
		const company = saved("1", "2026-12-01");

		const expectedResult = [{ company, row: null }];

		const result = savedCompanyEntries([company], []);

		expect(result).toEqual(expectedResult);
	});

	it("should put the newest filing first when the filing dates differ", () => {
		const companies = [saved("1", "2026-12-03"), saved("2", "2026-12-01")];
		const rows = [
			makeScreenerRow({ cik: "1", latestFiled: "2026-08-01" }),
			makeScreenerRow({ cik: "2", latestFiled: "2026-10-30" }),
		];

		const expectedResult = ["2", "1"];

		const result = order(companies, rows);

		expect(result).toEqual(expectedResult);
	});

	it("should put the newest save first when the filing dates are equal", () => {
		const companies = [saved("1", "2026-12-01"), saved("2", "2026-12-03")];
		const rows = companies.map(({ cik }) => makeScreenerRow({ cik }));

		const expectedResult = ["2", "1"];

		const result = order(companies, rows);

		expect(result).toEqual(expectedResult);
	});

	it("should put a company last when it has no filing date", () => {
		const companies = [
			saved("no row", "2026-12-04"),
			saved("no date", "2026-12-03"),
			saved("dated", "2026-12-01"),
		];
		const rows = [
			makeScreenerRow({ cik: "no date", latestFiled: null }),
			makeScreenerRow({ cik: "dated", latestFiled: "2020-01-31" }),
		];

		const expectedResult = ["dated", "no row", "no date"];

		const result = order(companies, rows);

		expect(result).toEqual(expectedResult);
	});
});
