import { describe, expect, it } from "vitest";

import type { ScreenerRow } from "../../lib/screener/source";
import { makeScreenerRow } from "../../test/fixtures/screener/screener-rows";
import { render, screen } from "../../test/render";
import { SavedCompaniesTable } from "./SavedCompaniesTable";

/** Renders the table with one company. */
function renderCompany(overrides: Partial<ScreenerRow>) {
	const row = makeScreenerRow({ name: "ACME CORP", ...overrides });
	const company = { cik: row.cik, savedAt: new Date("2026-12-01") };
	render(
		<SavedCompaniesTable
			entries={[{ company, row }]}
			removing={new Set()}
			onRemove={() => {}}
		/>,
	);
}

describe("SavedCompaniesTable", () => {
	it.each([
		[
			"a loss in another currency",
			{
				currency: "EUR",
				revenueTtm: 750_000_000,
				revenueGrowthTtm: -0.032,
				netMarginTtm: -0.015,
				latestFiled: "2026-10-30",
			},
			["€750.0M", "−3.2%", "−1.5%", "30 Oct 2026"],
		],
		[
			"a gain",
			{
				revenueTtm: 478_800_000_000,
				revenueGrowthTtm: 0.151,
				netMarginTtm: 0.276,
				latestFiled: "2026-10-30",
			},
			["$478.8B", "+15.1%", "27.6%", "30 Oct 2026"],
		],
		["no figures", { latestFiled: null }, ["—", "—", "—", "—"]],
	])("should write the figures when the company has %s", (_, row, figures) => {
		const expectedResult = figures;

		renderCompany(row);
		const result = screen
			.getAllByRole("cell")
			.slice(0, figures.length)
			.map((cell) => cell.textContent);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["the ticker", {}, "ACMERevenue $1.3B · Growth —"],
		[
			"the ticker and the year of the last filing",
			{ active: false, latestFiled: "2024-02-02" },
			"ACME · stopped 2024Revenue $1.3B · Growth —",
		],
		["no ticker", { ticker: null }, "Revenue $1.3B · Growth —"],
	])(
		"should write the phone lines when the company has %s",
		(_, row, lines) => {
			const expectedResult = lines;

			renderCompany({ revenueTtm: 1_250_000_000, ...row });
			const result = screen.getByRole("link").nextElementSibling?.textContent;

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		["ACME", "/companies/ACME"],
		[null, "/companies/0000000001"],
	])(
		"should lead to the company page when the ticker is %j",
		(ticker, path) => {
			const expectedResult = path;

			renderCompany({ ticker });
			const result = screen.getByRole("link", { name: /ACME CORP/ });

			expect(result).toHaveAttribute("href", expectedResult);
		},
	);
});
