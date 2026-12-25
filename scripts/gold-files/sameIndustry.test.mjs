import { cp, mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { nearestOfIndustry, writeSameIndustry } from "./sameIndustry.mjs";

const FIXTURES = "scripts/gold-files/fixtures";

/** Returns a company whose CIK, ticker, and name are `key`. */
function company(key, revenue, { sic = "3571", currency = "USD" } = {}) {
	return { cik: key, symbol: key, name: key, sic, currency, revenue };
}

/** Returns the tickers that the page of `key` links to. */
function tickersOf(key, companies) {
	return nearestOfIndustry(companies)
		.get(key)
		?.map(({ ticker }) => ticker);
}

const NINE = [9, 8, 7, 6, 5, 4, 3, 2, 1].map((revenue) =>
	company(`C${revenue}`, revenue),
);

describe("nearestOfIndustry", () => {
	it.each([
		["in the middle", "C5", ["C8", "C7", "C6", "C4", "C3", "C2"]],
		["the largest", "C9", ["C8", "C7", "C6", "C5", "C4", "C3"]],
		["the smallest", "C1", ["C7", "C6", "C5", "C4", "C3", "C2"]],
	])(
		"should link to the six nearest by revenue when the company is %s",
		(_, key, expectedResult) => {
			const result = tickersOf(key, NINE);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should put a company without a revenue last when it ranks the industry", () => {
		const companies = [company("NONE", null), company("LOSS", -1), NINE[0]];

		const expectedResult = ["LOSS", "NONE"];

		const result = tickersOf("C9", companies);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["industry", { sic: "2834" }],
		["currency", { currency: "CAD" }],
	])(
		"should give no links when no other company has the same %s",
		(_, other) => {
			const expectedResult = undefined;

			const result = tickersOf("C9", [NINE[0], company("OTHER", 8, other)]);

			expect(result).toBe(expectedResult);
		},
	);
});

describe("writeSameIndustry", () => {
	it("should write the links of the two companies with one SIC code when it reads the fixtures", async () => {
		const dir = await mkdtemp(join(tmpdir(), "same-industry-test-"));
		await cp(FIXTURES, dir, { recursive: true });
		const readLinks = async (cik) =>
			JSON.parse(await readFile(join(dir, "companies", `${cik}.json`), "utf8"))
				.same_industry;

		const expectedResult = {
			companies: 2,
			alphabet: [{ ticker: "META", name: "META PLATFORMS, INC." }],
			apple: undefined,
		};

		const { companies } = await writeSameIndustry(dir);
		const result = {
			companies,
			alphabet: await readLinks("0001652044"),
			apple: await readLinks("0000320193"),
		};

		expect(result).toEqual(expectedResult);
	});
});
