import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import { MISSING_INK } from "@/components/screener/format";
import type { IsoDate } from "@/lib/company/types";
import type {
	ComparisonCompany,
	ComparisonMetric,
	SeriesPoint,
} from "@/lib/sideBySide/series";
import { LatestYearTable } from "./LatestYearTable";

const METRICS: readonly ComparisonMetric[] = [
	"revenue",
	"revenue-growth",
	"operating-income",
	"operating-margin",
	"net-income",
	"free-cash-flow",
	"capital-expenditures",
];

/** A company with two fiscal years. Each metric takes `latest` in the later year. */
function companyOf(
	ticker: string,
	name: string,
	latest: Partial<Record<ComparisonMetric, number | null>>,
): ComparisonCompany {
	const series = (metric: ComparisonMetric): readonly SeriesPoint[] => [
		{ periodEnd: "2024-12-31" as IsoDate, value: 1 },
		{ periodEnd: "2025-12-31" as IsoDate, value: latest[metric] ?? null },
	];
	const annual = Object.fromEntries(
		METRICS.map((metric) => [metric, series(metric)]),
	) as Record<ComparisonMetric, readonly SeriesPoint[]>;
	return {
		ticker,
		name,
		currency: "USD",
		fiscalYearEndMonth: 12,
		asOf: "2026-12-04" as IsoDate,
		series: { annual, quarterly: annual },
	};
}

const APPLE = companyOf("AAPL", "Apple", {
	revenue: 400e9,
	"revenue-growth": 0.1,
	"operating-income": 120e9,
	"operating-margin": 0.3,
	"net-income": 100e9,
	"free-cash-flow": 90e9,
	"capital-expenditures": 10e9,
});

/** The Growth cell of the first row. */
function growthCell(): Element {
	const growth = screen
		.getAllByRole("columnheader")
		.findIndex((header) => header.textContent === "Growth");
	return screen.getAllByRole("row")[1].children[growth];
}

/** Renders the table of `companies`, each in the slot of its place. */
function renderTable(companies: readonly ComparisonCompany[]) {
	render(
		<MemoryRouter>
			<LatestYearTable
				companies={companies.map((company, index) => ({
					company,
					slot: index + 1,
				}))}
			/>
		</MemoryRouter>,
	);
}

describe("LatestYearTable", () => {
	it("should write the latest fiscal year of a company when every value is filed", () => {
		renderTable([APPLE]);

		const expectedResult = [
			"Apple",
			"2025-12-31",
			"$400.0B",
			"10.0%",
			"$120.0B",
			"30.0%",
			"$100.0B",
			"$90.0B",
			"$10.0B",
		];

		const result = Array.from(
			screen.getAllByRole("row")[1].querySelectorAll("th, td"),
			(cell) => cell.textContent,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should write a dash that reads no value when a value is missing", () => {
		renderTable([companyOf("NVDA", "NVIDIA", { revenue: 200e9 })]);

		const expectedResult = "—no value";

		const result = growthCell().textContent;

		expect(result).toBe(expectedResult);
	});

	it("should dim the dash when a value is missing", () => {
		renderTable([companyOf("NVDA", "NVIDIA", { revenue: 200e9 })]);

		const expectedResult = true;

		const result = growthCell()
			.querySelector("[aria-hidden]")
			?.classList.contains(MISSING_INK);

		expect(result).toBe(expectedResult);
	});

	it("should link the name to the company page when the table renders", () => {
		renderTable([APPLE]);

		const expectedResult = "/companies/AAPL";

		const result = screen
			.getByRole("link", { name: "Apple" })
			.getAttribute("href");

		expect(result).toBe(expectedResult);
	});

	it("should list the companies in the order given when there are two", () => {
		renderTable([APPLE, companyOf("NVDA", "NVIDIA", {})]);

		const expectedResult = ["Apple", "NVIDIA"];

		const result = screen.getAllByRole("link").map((link) => link.textContent);

		expect(result).toEqual(expectedResult);
	});
});
