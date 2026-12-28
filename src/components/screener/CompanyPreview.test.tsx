import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
	GOLD_SCREENER_ROWS,
	makeScreenerRow,
} from "@/test/fixtures/screener/screener-rows";
import { render, screen } from "@/test/render";

import { CompanyPreview, identityLine } from "./CompanyPreview";
import { EMPTY_FILTERS } from "./screener.logic";

const apple = GOLD_SCREENER_ROWS[0];

describe("identityLine", () => {
	it("should name the ticker, the CIK, and the end of the TTM period when the row has all three", () => {
		const row = apple;

		const expectedResult = "AAPL · CIK 0000320193 · TTM to 2026-09-26";

		const result = identityLine(row);

		expect(result).toBe(expectedResult);
	});

	it("should leave out the ticker and the period when the row has neither", () => {
		const row = makeScreenerRow({
			cik: "0000000007",
			ticker: null,
			latestQuarterEnd: null,
		});

		const expectedResult = "CIK 0000000007";

		const result = identityLine(row);

		expect(result).toBe(expectedResult);
	});
});

describe("CompanyPreview", () => {
	it("should ask to close when the reader presses the close button", async () => {
		const user = userEvent.setup();
		const onOpenChange = vi.fn();
		render(
			<CompanyPreview
				row={apple}
				companies={GOLD_SCREENER_ROWS}
				results={GOLD_SCREENER_ROWS}
				onStep={() => {}}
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

	it("should draw the bars of companies in the same currency only when the figure is money", () => {
		const row = makeScreenerRow({
			cik: "0000000001",
			currency: "EUR",
			revenueTtm: 5e10,
		});
		const dollars = makeScreenerRow({ cik: "0000000002", revenueTtm: 5e6 });
		render(
			<CompanyPreview
				row={row}
				companies={[row, dollars]}
				results={[row, dollars]}
				onStep={() => {}}
				filters={EMPTY_FILTERS}
				hasCompanyPage
				open
				onOpenChange={() => {}}
			/>,
		);

		const expectedResult = 1;

		// Each bar of the path starts with one "M".
		const result = document
			.querySelector('[data-slot="marked-distribution"] path')
			?.getAttribute("d")
			?.match(/M/g)?.length;

		expect(result).toBe(expectedResult);
	});

	it("should render no dialog when no row is given", () => {
		render(
			<CompanyPreview
				row={null}
				companies={GOLD_SCREENER_ROWS}
				results={GOLD_SCREENER_ROWS}
				onStep={() => {}}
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

	it("should link to the company page when the company has one", () => {
		render(
			<CompanyPreview
				row={apple}
				companies={GOLD_SCREENER_ROWS}
				results={GOLD_SCREENER_ROWS}
				onStep={() => {}}
				filters={EMPTY_FILTERS}
				hasCompanyPage
				open
				onOpenChange={() => {}}
			/>,
		);

		const expectedResult = "/companies/AAPL";

		const result = screen
			.getByRole("link", { name: "Open company page" })
			.getAttribute("href");

		expect(result).toBe(expectedResult);
	});

	it("should show the company page as unavailable, not as a link, when the company has no page", () => {
		render(
			<CompanyPreview
				row={apple}
				companies={GOLD_SCREENER_ROWS}
				results={GOLD_SCREENER_ROWS}
				onStep={() => {}}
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

	it("should show a disabled button with no caption when it is not known yet whether the company has a page", () => {
		render(
			<CompanyPreview
				row={apple}
				companies={GOLD_SCREENER_ROWS}
				results={GOLD_SCREENER_ROWS}
				onStep={() => {}}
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

	it("should compare with the active companies only when some company stopped filing", () => {
		const row = makeScreenerRow({ cik: "1", revenueTtm: 5e9 });
		const stopped = makeScreenerRow({
			cik: "2",
			revenueTtm: 1e9,
			active: false,
		});
		render(
			<CompanyPreview
				row={row}
				companies={[row, stopped]}
				results={GOLD_SCREENER_ROWS}
				onStep={() => {}}
				filters={EMPTY_FILTERS}
				hasCompanyPage
				open
				onOpenChange={() => {}}
			/>,
		);

		const expectedResult = "Revenue0% sit lower$5.0B";

		const result = screen.getAllByRole("listitem")[0].textContent;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["USD", false],
		["JPY", true],
	])(
		"should say that amounts are not converted only when needed for %s",
		(currency, expectedResult) => {
			const row = makeScreenerRow({ currency });
			render(
				<CompanyPreview
					row={row}
					companies={[row]}
					results={GOLD_SCREENER_ROWS}
					onStep={() => {}}
					filters={EMPTY_FILTERS}
					hasCompanyPage
					open
					onOpenChange={() => {}}
				/>,
			);

			const result = screen.queryByText(/not converted/) !== null;

			expect(result).toBe(expectedResult);
		},
	);
});
