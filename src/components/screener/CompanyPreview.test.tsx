import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { EMPTY_FILTERS, describeActiveFilters } from "./screener.logic";
import { fakeStockScreenerResults } from "@/test/fixtures/stocks/fake-stock-screener-results";
import { render, screen } from "@/test/render";

import {
	CompanyPreview,
	describeRangePosition,
	matchValue,
} from "./CompanyPreview";

const [alfa, , gamma] = fakeStockScreenerResults;

describe("matchValue", () => {
	it("should pair each active filter with the stock's own value when several are set", () => {
		const reasons = describeActiveFilters({
			...EMPTY_FILTERS,
			country: "US",
			peMax: "25",
			dividendYieldMin: "0.5",
			downLastMonth: "2",
			nearFiftyTwoWeekLow: true,
		});

		const expectedResult = ["US", "20.0", "1.0%", "−5.0%", "Yes"];

		const result = reasons.map((reason) => matchValue(alfa, reason));

		expect(result).toEqual(expectedResult);
	});

	it("should pair every other filter with the stock's own value when those are set", () => {
		const reasons = describeActiveFilters({
			...EMPTY_FILTERS,
			search: "alf",
			sector: "Technology",
			peMin: "10",
			priceToFcfMax: "20",
			priceToCashMax: "12",
			quickRatioMin: "1",
			currentRatioMin: "1",
			buybackYieldMin: "1",
		});

		const expectedResult = [
			"ALFA",
			"Technology",
			"20.0",
			"15.0",
			"10.0",
			"1.20",
			"1.50",
			"2.0%",
		];

		const result = reasons.map((reason) => matchValue(alfa, reason));

		expect(result).toEqual(expectedResult);
	});

	it("should show the name when the search matched the name and not the symbol", () => {
		const [reason] = describeActiveFilters({
			...EMPTY_FILTERS,
			search: "holdings",
		});

		const expectedResult = "Gamma Holdings";

		const result = matchValue(gamma, reason);

		expect(result).toBe(expectedResult);
	});
});

describe("describeRangePosition", () => {
	it("should state the distance above the low when the price is above it", () => {
		const expectedResult = "Trading 11% above its 52-week low.";

		const result = describeRangePosition(alfa);

		expect(result).toBe(expectedResult);
	});

	it("should say the price is at the low when it is not above it", () => {
		const expectedResult = "Trading at its 52-week low.";

		const result = describeRangePosition({ ...alfa, price: 90 });

		expect(result).toBe(expectedResult);
	});

	it("should say the low is not available when the low is zero", () => {
		const expectedResult = "The 52-week low is not available.";

		const result = describeRangePosition({ ...alfa, weekLow52: 0 });

		expect(result).toBe(expectedResult);
	});
});

describe("CompanyPreview", () => {
	it("should list the stock's value for each active filter when it opens", () => {
		render(
			<CompanyPreview
				stock={alfa}
				filters={{ ...EMPTY_FILTERS, peMax: "25" }}
				hasCompanyPage
				open
				onOpenChange={() => {}}
			/>,
		);

		const expectedResult = "P/E20.0≤ 25";

		const result = screen.getByRole("listitem").textContent;

		expect(result).toBe(expectedResult);
	});

	it("should ask to close when the reader presses the close button", async () => {
		const user = userEvent.setup();
		const onOpenChange = vi.fn();
		render(
			<CompanyPreview
				stock={alfa}
				filters={EMPTY_FILTERS}
				hasCompanyPage
				open
				onOpenChange={onOpenChange}
			/>,
		);

		const expectedResult = false;

		await user.click(screen.getByRole("button", { name: "Close" }));
		const result = onOpenChange.mock.lastCall?.[0];

		expect(result).toBe(expectedResult);
	});

	it("should render no dialog when no stock is given", () => {
		render(
			<CompanyPreview
				stock={null}
				filters={EMPTY_FILTERS}
				hasCompanyPage={false}
				open
				onOpenChange={() => {}}
			/>,
		);

		const expectedResult = null;

		// The sheet portals into document.body, so the query looks there.
		const result = screen.queryByRole("dialog");

		expect(result).toBe(expectedResult);
	});

	it("should link to the company page when the stock has one", () => {
		render(
			<CompanyPreview
				stock={alfa}
				filters={EMPTY_FILTERS}
				hasCompanyPage
				open
				onOpenChange={() => {}}
			/>,
		);

		const expectedResult = "/companies/ALFA";

		const result = screen
			.getByRole("link", { name: "Open company page" })
			.getAttribute("href");

		expect(result).toBe(expectedResult);
	});

	it("should show the company page as unavailable, not as a link, when the stock has no page", () => {
		render(
			<CompanyPreview
				stock={alfa}
				filters={EMPTY_FILTERS}
				hasCompanyPage={false}
				open
				onOpenChange={() => {}}
			/>,
		);

		const expectedResult = {
			link: null,
			disabled: true,
			description: "Company page coming soon",
		};

		const button = screen.getByRole("button", { name: "Open company page" });
		const result = {
			link: screen.queryByRole("link", { name: "Open company page" }),
			disabled: button.hasAttribute("disabled"),
			description: document.getElementById(
				button.getAttribute("aria-describedby") ?? "",
			)?.textContent,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should show a disabled button with no caption when it is not known yet whether the stock has a page", () => {
		render(
			<CompanyPreview
				stock={alfa}
				filters={EMPTY_FILTERS}
				hasCompanyPage={null}
				open
				onOpenChange={() => {}}
			/>,
		);

		const expectedResult = { link: null, disabled: true, caption: null };

		const button = screen.getByRole("button", { name: "Open company page" });
		const result = {
			link: screen.queryByRole("link", { name: "Open company page" }),
			disabled: button.hasAttribute("disabled"),
			caption: screen.queryByText("Company page coming soon"),
		};

		expect(result).toEqual(expectedResult);
	});
});
