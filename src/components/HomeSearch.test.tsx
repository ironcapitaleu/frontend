import userEvent from "@testing-library/user-event";
import { Route, Routes, useParams } from "react-router";
import { describe, expect, it } from "vitest";

import { FailedCompanyRequest } from "../lib/company/errors";
import type { CompanyListing, CompanySource } from "../lib/company/source";
import { alwaysLoadedCompanySource } from "../test/fixtures/company/always-loaded";
import { failingOnceCompanySource } from "../test/fixtures/company/failing-once";
import { render, screen } from "../test/render";
import HomeSearch from "./HomeSearch";

/** Shows the `:symbol` of the company route, so a test reads where the search went. */
function OpenedCompany() {
	const { symbol } = useParams();
	return <p>Opened {symbol}</p>;
}

/** Renders the search on `/`, with a company route that names the opened symbol. */
function renderSearch(companySource?: CompanySource) {
	render(
		<Routes>
			<Route path="/" element={<HomeSearch />} />
			<Route path="/companies/:symbol" element={<OpenedCompany />} />
		</Routes>,
		{ companySource },
	);
	return userEvent.setup();
}

/** A source whose list holds Apple and one company without a ticker. */
const withTickerlessCompany: CompanySource = {
	...alwaysLoadedCompanySource(),
	listCompanies: async () => [
		{ cik: "0000320193", name: "Apple Inc.", tickers: ["AAPL"] },
		{ cik: "0000000002", name: "Apple Hospitality Trust", tickers: [] },
	],
};

/** A source whose list waits until the test calls `answer` or `fail`. */
function answeredByTest(): {
	source: CompanySource;
	answer: () => void;
	fail: () => void;
} {
	const loaded = alwaysLoadedCompanySource();
	let answer = () => {};
	let fail = () => {};
	const listings = new Promise<readonly CompanyListing[]>((resolve, reject) => {
		answer = () => {
			loaded.listCompanies().then(resolve);
		};
		fail = () => reject(new FailedCompanyRequest());
	});
	return {
		source: { ...loaded, listCompanies: () => listings },
		answer: () => answer(),
		fail: () => fail(),
	};
}

describe("HomeSearch", () => {
	it("should open the first match once the list arrives when Enter is pressed while it loads", async () => {
		const { source, answer } = answeredByTest();
		const user = renderSearch(source);
		await user.type(screen.getByRole("combobox"), "aapl{Enter}");
		answer();

		const expectedResult = "Opened AAPL";

		const result = await screen.findByText(/Opened/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should not open a company when Escape follows Enter while the list loads", async () => {
		const { source, answer } = answeredByTest();
		const user = renderSearch(source);
		await user.type(screen.getByRole("combobox"), "aapl{Enter}{Escape}");
		answer();
		await user.keyboard("{ArrowDown}");
		await screen.findByText(/Opened|Apple Inc\./);

		const expectedResult = null;

		const result = screen.queryByText(/Opened/);

		expect(result).toBe(expectedResult);
	});

	it("should not open a company when a blur follows Enter while the list loads", async () => {
		const { source, answer } = answeredByTest();
		const user = renderSearch(source);
		const field = screen.getByRole("combobox");
		await user.type(field, "aapl{Enter}");
		await user.tab();
		answer();
		await user.click(field);
		await screen.findByText(/Opened|Apple Inc\./);

		const expectedResult = null;

		const result = screen.queryByText(/Opened/);

		expect(result).toBe(expectedResult);
	});

	it("should show the error line when Enter waited for a list that failed", async () => {
		const { source, fail } = answeredByTest();
		const user = renderSearch(source);
		await user.type(screen.getByRole("combobox"), "aapl{Enter}");
		fail();

		const expectedResult = "The company list did not load. Type to try again.";

		const result = await screen.findByText(/did not load/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should show the no-match line when Enter waited for a list without a match", async () => {
		const { source, answer } = answeredByTest();
		const user = renderSearch(source);
		await user.type(screen.getByRole("combobox"), "zzz{Enter}");
		answer();

		const expectedResult = "No company matches “zzz”.";

		const result = await screen.findByText(/No company matches/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should load the list again when the visitor types after a failed load", async () => {
		const user = renderSearch(failingOnceCompanySource());
		const field = screen.getByRole("combobox");
		await user.type(field, "a");
		await screen.findByText(/did not load/);
		await user.type(field, "apl");

		const expectedResult = "Apple Inc.";

		const result = await screen.findByRole("option", { name: /Apple/ });

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should show the matches again when the field gets focus after a blur", async () => {
		const user = renderSearch();
		const field = screen.getByRole("combobox");
		await user.type(field, "aapl");
		await screen.findByRole("option", { name: /Apple/ });
		await user.tab();
		await user.click(field);

		const expectedResult = "true";

		const result = field.getAttribute("aria-expanded");

		expect(result).toBe(expectedResult);
	});

	it("should open the first match when Enter is pressed without an active match", async () => {
		const user = renderSearch();
		await user.type(screen.getByRole("combobox"), "goog");
		await screen.findByRole("option", { name: /Alphabet/ });

		const expectedResult = "Opened GOOGL";

		await user.keyboard("{Enter}");
		const result = screen.getByText(/Opened/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should open the second match when ArrowDown is pressed twice before Enter", async () => {
		const user = renderSearch();
		await user.type(screen.getByRole("combobox"), "m");
		await screen.findByRole("option", { name: /MICROSOFT/ });

		const expectedResult = "Opened META";

		await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
		const result = screen.getByText(/Opened/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should mark the last match active when ArrowUp is pressed first", async () => {
		const user = renderSearch();
		await user.type(screen.getByRole("combobox"), "m");
		await screen.findByRole("option", { name: /MICROSOFT/ });

		const expectedResult = "true";

		await user.keyboard("{ArrowUp}");
		const options = screen.getAllByRole("option");
		const result = options[options.length - 1].getAttribute("aria-selected");

		expect(result).toBe(expectedResult);
	});

	it("should point the field at the active match when ArrowDown is pressed", async () => {
		const user = renderSearch();
		const field = screen.getByRole("combobox");
		await user.type(field, "aapl");
		await screen.findByRole("option", { name: /Apple/ });

		const expectedResult = screen.getByRole("option", { name: /Apple/ }).id;

		await user.keyboard("{ArrowDown}");
		const result = field.getAttribute("aria-activedescendant");

		expect(result).toBe(expectedResult);
	});

	it("should close the list and keep the query when Escape is pressed", async () => {
		const user = renderSearch();
		const field = screen.getByRole("combobox");
		await user.type(field, "aapl");
		await screen.findByRole("option", { name: /Apple/ });

		const expectedResult = { expanded: "false", value: "aapl" };

		await user.keyboard("{Escape}");
		const result = {
			expanded: field.getAttribute("aria-expanded"),
			value: (field as HTMLInputElement).value,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should open the page of the company when its match is clicked", async () => {
		const user = renderSearch();
		await user.type(screen.getByRole("combobox"), "nvidia");

		const expectedResult = "Opened NVDA";

		await user.click(await screen.findByRole("option", { name: /NVIDIA/ }));
		const result = screen.getByText(/Opened/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should open the page by CIK when the company has no ticker", async () => {
		const user = renderSearch(withTickerlessCompany);
		await user.type(screen.getByRole("combobox"), "hospitality");

		const expectedResult = "Opened 0000000002";

		await user.click(
			await screen.findByRole("option", { name: /Apple Hospitality/ }),
		);
		const result = screen.getByText(/Opened/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should do nothing when Enter is pressed and nothing matches", async () => {
		const user = renderSearch();
		await user.type(screen.getByRole("combobox"), "zzz");
		await screen.findByText("No company matches “zzz”.");

		const expectedResult = null;

		await user.keyboard("{Enter}");
		const result = screen.queryByText(/Opened/);

		expect(result).toBe(expectedResult);
	});

	it("should show no panel when the field holds only spaces", async () => {
		const user = renderSearch();
		await user.type(screen.getByRole("combobox"), "   ");

		const expectedResult = null;

		const result = screen.queryByRole("status");

		expect(result).toBe(expectedResult);
	});
});
