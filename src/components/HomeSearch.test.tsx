import userEvent from "@testing-library/user-event";
import { Route, Routes, useParams } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { FailedCompanyRequest } from "../lib/company/errors";
import type { FiledListing, CompanyListSource } from "../lib/company/source";
import { alwaysLoadedCompanyListSource } from "../test/fixtures/company/always-loaded";
import { failingOnceCompanyListSource } from "../test/fixtures/company/failing-once";
import { render, screen } from "../test/render";
import HomeSearch from "./HomeSearch";

/** Shows the `:symbol` of the company route, so a test reads where the search went. */
function OpenedCompany() {
	const { symbol } = useParams();
	return <p>Opened {symbol}</p>;
}

/** Renders the search on `/`, with a company route that names the opened symbol. */
function renderSearch(
	companyListSource?: CompanyListSource,
	onLimitTable?: (text: string) => void,
) {
	render(
		<Routes>
			<Route path="/" element={<HomeSearch onLimitTable={onLimitTable} />} />
			<Route path="/companies/:symbol" element={<OpenedCompany />} />
		</Routes>,
		{ companyListSource },
	);
	return userEvent.setup();
}

/** A list source that holds Apple and one company without a ticker. */
const withTickerlessCompany: CompanyListSource = {
	list: async () => [
		{
			cik: "0000320193",
			name: "APPLE INC.",
			filedName: "Apple Inc.",
			tickers: ["AAPL"],
		},
		{
			cik: "0000000002",
			name: "APPLE HOSPITALITY TRUST",
			filedName: "APPLE HOSPITALITY TRUST",
			tickers: [],
		},
	],
};

/** A list source whose list waits until the test calls `answer` or `fail`. */
function answeredByTest(): {
	source: CompanyListSource;
	answer: () => void;
	fail: () => void;
} {
	const loaded = alwaysLoadedCompanyListSource();
	let answer = () => {};
	let fail = () => {};
	const listings = new Promise<readonly FiledListing[]>((resolve, reject) => {
		answer = () => {
			loaded.list().then(resolve);
		};
		fail = () => reject(new FailedCompanyRequest());
	});
	return {
		source: { list: () => listings },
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
		await screen.findByText(/Opened|APPLE INC\./);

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
		await screen.findByText(/Opened|APPLE INC\./);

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
		const user = renderSearch(failingOnceCompanyListSource());
		await user.type(screen.getByRole("combobox"), "aapl");

		const expectedResult = "APPLE INC.";

		const result = await screen.findByRole("option", { name: /APPLE INC/ });

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should show the matches again when the field gets focus after a blur", async () => {
		const user = renderSearch();
		const field = screen.getByRole("combobox");
		await user.type(field, "aapl");
		await screen.findByRole("option", { name: /APPLE INC/ });
		await user.tab();
		await user.click(field);

		const expectedResult = "true";

		const result = field.getAttribute("aria-expanded");

		expect(result).toBe(expectedResult);
	});

	it("should open the first match when Enter is pressed without an active match", async () => {
		const user = renderSearch();
		await user.type(screen.getByRole("combobox"), "goog");
		await screen.findByRole("option", { name: /ALPHABET/ });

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
		await screen.findByRole("option", { name: /APPLE INC/ });

		const expectedResult = screen.getByRole("option", { name: /APPLE INC/ }).id;

		await user.keyboard("{ArrowDown}");
		const result = field.getAttribute("aria-activedescendant");

		expect(result).toBe(expectedResult);
	});

	it("should close the list and keep the query when Escape is pressed", async () => {
		const user = renderSearch();
		const field = screen.getByRole("combobox");
		await user.type(field, "aapl");
		await screen.findByRole("option", { name: /APPLE INC/ });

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
			await screen.findByRole("option", { name: /APPLE HOSPITALITY/ }),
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

	it("should offer no entry for a table when the page has no table", async () => {
		const user = renderSearch();
		await user.type(screen.getByRole("combobox"), "micro");
		await screen.findByRole("option", { name: /MICROSOFT/ });

		const expectedResult = 1;

		const result = screen.getAllByRole("option").length;

		expect(result).toBe(expectedResult);
	});

	it("should open the first match when the page has a table and Enter is pressed", async () => {
		const user = renderSearch(undefined, vi.fn());
		await user.type(screen.getByRole("combobox"), "micro");
		await screen.findByRole("option", { name: /MICROSOFT/ });

		const expectedResult = "Opened MSFT";

		await user.keyboard("{Enter}");
		const result = screen.getByText(/Opened/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it.each([
		["the last entry is picked", "micro{ArrowUp}{Enter}", "micro"],
		["no company matches", "zzz{Enter}", "zzz"],
	])("should limit the table when %s", async (_case, keys, text) => {
		const onLimitTable = vi.fn();
		const user = renderSearch(undefined, onLimitTable);
		const field = screen.getByRole("combobox");
		// The list is there before the first key.
		await user.type(field, "a");
		await screen.findAllByRole("group");
		await user.clear(field);

		const expectedResult = { calls: [[text]], field: "" };

		await user.type(field, keys);
		const result = {
			calls: onLimitTable.mock.calls,
			field: (field as HTMLInputElement).value,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should limit the table once the list arrives when Enter waited and no company matches", async () => {
		const { source, answer } = answeredByTest();
		const onLimitTable = vi.fn();
		const user = renderSearch(source, onLimitTable);
		await user.type(screen.getByRole("combobox"), "zzz{Enter}");
		answer();

		const expectedResult = "zzz";

		await vi.waitUntil(() => onLimitTable.mock.calls.length > 0);
		const result = onLimitTable.mock.lastCall?.[0];

		expect(result).toBe(expectedResult);
	});

	it.each(["ticker:ms", "cik:320193", "name:micro"])(
		"should offer no entry for the table when the query is %s",
		async (query) => {
			const user = renderSearch(undefined, vi.fn());
			await user.type(screen.getByRole("combobox"), query);
			await screen.findByRole("button", { name: "All" });

			const expectedResult = null;

			const result = screen.queryByRole("option", { name: /^Show every/ });

			expect(result).toBe(expectedResult);
		},
	);

	it("should offer no entry for the table when the list still loads", async () => {
		const user = renderSearch(answeredByTest().source, vi.fn());
		await user.type(screen.getByRole("combobox"), "micro");

		const expectedResult = null;

		const result = screen.queryByRole("option", { name: /^Show every/ });

		expect(result).toBe(expectedResult);
	});

	it("should offer the entry for the table when the list did not load", async () => {
		const { source, fail } = answeredByTest();
		const user = renderSearch(source, vi.fn());
		await user.type(screen.getByRole("combobox"), "micro");
		fail();

		const expectedResult = "Show every name with “micro”";

		const result = await screen.findByRole("option");

		expect(result).toHaveTextContent(expectedResult);
	});
});
