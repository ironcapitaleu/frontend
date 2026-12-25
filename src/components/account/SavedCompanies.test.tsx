import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import type { SavedItemsGateway } from "../../lib/savedItems/gateway";
import type { ScreenerRow, ScreenerSource } from "../../lib/screener/source";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { makeScreenerRow } from "../../test/fixtures/screener/screener-rows";
import { render, screen, waitFor } from "../../test/render";
import { SavedCompanies } from "./SavedCompanies";

const acme = makeScreenerRow({ cik: "0000000001", name: "ACME CORP" });
const zeta = makeScreenerRow({ cik: "0000000002", name: "ZETA CORP" });

const holding = (...rows: ScreenerRow[]) =>
	inMemorySavedItems(
		rows.map(({ cik }) => ({ cik, savedAt: new Date("2026-12-01") })),
	);

const withRows = (...rows: ScreenerRow[]): ScreenerSource => ({
	load: async () => ({ asOf: "2026-10-30", rows }),
});

/** Counts the runs of `call`. The first `failures` runs fail. */
function counted<T>(call: () => Promise<T>, failures: number) {
	const counter = {
		runs: 0,
		call: async () => {
			counter.runs += 1;
			if (counter.runs <= failures) throw new Error("offline");
			return call();
		},
	};
	return counter;
}

/** The texts of the cells in the row of the company `name`. */
const figuresOf = async (name: string) => {
	const row = (
		await screen.findByRole("link", { name: new RegExp(name) })
	).closest("tr");
	return [...(row?.querySelectorAll("td") ?? [])]
		.slice(0, 4)
		.map((cell) => cell.textContent);
};

describe("SavedCompanies", () => {
	it.each([
		[
			"figures in another currency and a loss",
			{
				currency: "EUR",
				revenueTtm: 750_000_000,
				revenueGrowthTtm: -0.032,
				netMarginTtm: -0.015,
				latestFiled: "2026-10-30",
			},
			["€750.0M", "−3.2%", "−1.5%", "30 Oct 2026"],
		],
		["no figures", { latestFiled: null }, ["—", "—", "—", "—"]],
	])("should write %s when the row has them", async (_, figures, expected) => {
		const row = { ...acme, ...figures };

		const expectedResult = expected;

		render(<SavedCompanies gateway={holding(row)} />, {
			screenerSource: withRows(row),
		});
		const result = await figuresOf("ACME CORP");

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["ticker", "ACME", "/companies/ACME"],
		["CIK", null, "/companies/0000000001"],
	])(
		"should lead to the page of the %s when the ticker is %j",
		async (_, ticker, path) => {
			const row = { ...acme, ticker };

			const expectedResult = path;

			render(<SavedCompanies gateway={holding(row)} />, {
				screenerSource: withRows(row),
			});
			const result = await screen.findByRole("link", { name: /ACME CORP/ });

			expect(result).toHaveAttribute("href", expectedResult);
		},
	);

	it.each([
		["companies", { companies: 1, figures: 0 }],
		["figures", { companies: 0, figures: 1 }],
	])(
		"should load only the %s again when only they failed",
		async (_, failures) => {
			const saved = holding(acme);
			const companies = counted(saved.listCompanies, failures.companies);
			const figures = counted(withRows(acme).load, failures.figures);
			const gateway = { ...saved, listCompanies: companies.call };
			render(<SavedCompanies gateway={gateway} />, {
				screenerSource: { load: figures.call },
			});

			const expectedResult = {
				companies: 1 + failures.companies,
				figures: 1 + failures.figures,
			};

			await userEvent.click(
				await screen.findByRole("button", { name: "Try again" }),
			);
			await screen.findByRole("link", { name: /ACME CORP/ });
			const result = { companies: companies.runs, figures: figures.runs };

			expect(result).toEqual(expectedResult);
		},
	);

	it("should leave the focus where it is when the user moved on during the removal", async () => {
		let answer = () => {};
		const gateway: SavedItemsGateway = {
			...holding(acme, zeta),
			removeCompany: () =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		};
		render(<SavedCompanies gateway={gateway} />, {
			screenerSource: withRows(acme, zeta),
		});
		await userEvent.click(
			await screen.findByRole("button", { name: "Remove ACME CORP" }),
		);
		const next = screen.getByRole("button", { name: "Remove ZETA CORP" });
		next.focus();

		const expectedResult = next;

		answer();
		await waitFor(() => {
			if (screen.queryByRole("button", { name: "Remove ACME CORP" })) {
				throw new Error("still in the list");
			}
		});
		const result = document.activeElement;

		expect(result).toBe(expectedResult);
	});
});
