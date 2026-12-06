import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import type { PeriodView } from "@/lib/company/tabs";
import type { TabKey } from "@/lib/company/types";
import { CompanyTabs } from "./CompanyTabs";

function renderTabs(activeTab: TabKey, period: PeriodView = "annual") {
	render(
		<MemoryRouter>
			<CompanyTabs symbol="AAPL" activeTab={activeTab} period={period} />
		</MemoryRouter>,
	);
}

describe("CompanyTabs", () => {
	it("should link the six tabs to their URLs in the order of the URL table when rendered for a symbol", () => {
		renderTabs("overview");

		const expectedResult = [
			["Overview", "/companies/AAPL"],
			["Financials", "/companies/AAPL/financials"],
			["Segments", "/companies/AAPL/segments"],
			["Shareholder returns", "/companies/AAPL/returns"],
			["Capital structure", "/companies/AAPL/capital"],
			["Filings", "/companies/AAPL/filings"],
		];

		const result = screen
			.getAllByRole("link")
			.map((link) => [link.textContent, link.getAttribute("href")]);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the quarterly view in the links to Overview and Financials when the period is quarterly", () => {
		renderTabs("segments", "quarterly");

		const expectedResult = [
			"/companies/AAPL?period=quarterly",
			"/companies/AAPL/financials?period=quarterly",
			"/companies/AAPL/segments",
			"/companies/AAPL/returns",
			"/companies/AAPL/capital",
			"/companies/AAPL/filings",
		];

		const result = screen
			.getAllByRole("link")
			.map((link) => link.getAttribute("href"));

		expect(result).toEqual(expectedResult);
	});

	it("should mark only the active tab as the current page when the active tab is segments", () => {
		renderTabs("segments");

		const expectedResult = ["Segments"];

		const result = screen
			.getAllByRole("link")
			.filter((link) => link.getAttribute("aria-current") === "page")
			.map((link) => link.textContent);

		expect(result).toEqual(expectedResult);
	});

	it("should name its navigation landmark when rendered", () => {
		renderTabs("overview");

		const expectedResult = "Company sections";

		const result = screen.getByRole("navigation");

		expect(result).toHaveAccessibleName(expectedResult);
	});
});
