import userEvent from "@testing-library/user-event";
import { useLocation } from "react-router";
import { describe, expect, it } from "vitest";

import type { CompanyListing } from "../../lib/company/source";
import { failingOnceCompanyListSource } from "../../test/fixtures/company/failing-once";
import { render, screen, waitFor } from "../../test/render";
import CompaniesPage from "./CompaniesPage";

const LISTINGS: readonly CompanyListing[] = [
	{ cik: "0000066740", name: "3M CO", tickers: ["MMM"] },
	{ cik: "0000320193", name: "APPLE INC.", tickers: ["AAPL"] },
];

/** The `href` of each link that `links` holds. */
function targets(links: HTMLElement[]) {
	return links.map((link) => link.getAttribute("href"));
}

/** Shows the `#` of the address. */
function AddressHash() {
	return <output>{useLocation().hash}</output>;
}

describe("CompaniesPage", () => {
	it("should link to the page of each company when the list loads", async () => {
		render(<CompaniesPage />);

		const expectedResult = "/companies/AAPL";

		const result = await screen.findByRole("link", { name: /^AAPL APPLE/ });

		expect(result).toHaveAttribute("href", expectedResult);
	});

	it("should show the companies at once when the build passes them", () => {
		render(<CompaniesPage listings={LISTINGS} />);

		const expectedResult = ["/companies/AAPL", "/companies/MMM"];

		const result = targets(screen.getAllByRole("link", { name: /AAPL|MMM/ }));

		expect(result).toEqual(expectedResult);
	});

	it("should lead each letter to its section when the companies show", () => {
		render(<CompaniesPage listings={LISTINGS} />);

		const expectedResult = ["A", "0–9"];

		const result = targets(screen.getAllByRole("link", { name: /^(A|0–9)$/ }))
			.map((href) => document.getElementById(href?.split("#")[1] ?? ""))
			.map((heading) => heading?.textContent);

		expect(result).toEqual(expectedResult);
	});

	it("should move the focus to the letter when the address names it and the list loads", async () => {
		render(<CompaniesPage />, { initialEntries: ["/companies#m"] });

		const expectedResult = "M";

		const result = await screen.findByRole("heading", { name: expectedResult });

		// React moves the focus in an effect, which can run after the heading shows.
		await waitFor(() => expect(result).toHaveFocus());
	});

	it("should leave the focus on the letter when the press opens a new tab", async () => {
		const user = userEvent.setup();
		render(<CompaniesPage listings={LISTINGS} />);

		const expectedResult = screen.getByRole("link", { name: "A" });

		await user.keyboard("{Control>}");
		await user.click(expectedResult);
		const result = document.activeElement;

		expect(result).toBe(expectedResult);
	});

	it("should keep the address when a letter is pressed", async () => {
		const user = userEvent.setup();
		render(
			<>
				<CompaniesPage listings={LISTINGS} />
				<AddressHash />
			</>,
		);

		const expectedResult = "";

		await user.click(screen.getByRole("link", { name: "A" }));
		const result = screen.getByRole("status").textContent;

		expect(result).toBe(expectedResult);
	});

	it("should show the companies when Retry is pressed after a failed load", async () => {
		const user = userEvent.setup();
		render(<CompaniesPage />, {
			companyListSource: failingOnceCompanyListSource(),
		});

		const expectedResult = "/companies/AAPL";

		await user.click(await screen.findByRole("button", { name: "Retry" }));
		const result = await screen.findByRole("link", { name: /^AAPL APPLE/ });

		expect(result).toHaveAttribute("href", expectedResult);
	});
});
