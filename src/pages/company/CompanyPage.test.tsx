import userEvent from "@testing-library/user-event";
import { useLocation, useNavigationType } from "react-router";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";

import App from "../../App";
import { appleWithProducts } from "../../test/fixtures/company/apple-with-products";
import { type PageOnDemand, pageOnDemand } from "../../lib/pages/pageOnDemand";
import { annualOnlyCompanyFile } from "../../test/fixtures/company/annual-only-company-file";
import {
	alwaysFailingCompanySource,
	alwaysFailingStatementLayoutSource,
} from "../../test/fixtures/company/always-failing";
import { alwaysLoadedCompanySource } from "../../test/fixtures/company/always-loaded";
import { alwaysMissingCompanySource } from "../../test/fixtures/company/always-missing";
import { goldCompanyFiles } from "../../test/fixtures/company/gold-company-files";
import { render, screen, within } from "../../test/render";
import { TAB_PANELS, type TabPanelProps } from "./tabs";

const MISSING_TITLE = "We found no company at this address.";
const MISSING_TAB_TITLE = "The company page has no such tab.";

/** Shows how the router reached its current entry, for the redirect and switch tests. */
function LocationProbe() {
	const { pathname, search } = useLocation();
	const navigationType = useNavigationType();
	return (
		<output aria-label="Location">{`${navigationType} ${pathname}${search}`}</output>
	);
}

/** Renders the app with the location probe at `path`, on the gold fixtures. */
function renderAt(path: string) {
	render(
		<>
			<App />
			<LocationProbe />
		</>,
		{ initialEntries: [path] },
	);
}

/** The text of the location probe once the page shows its heading. */
async function locationOnceLoaded(): Promise<string | null> {
	await screen.findByRole("heading", { level: 1 });
	return screen.getByRole("status", { name: "Location" }).textContent;
}

/** The label of the tab that the strip marks as the current page. */
async function currentTab(): Promise<string | null | undefined> {
	const tabs = await screen.findByRole("navigation", {
		name: "Company sections",
	});
	return within(tabs)
		.getAllByRole("link")
		.find((link) => link.getAttribute("aria-current") === "page")?.textContent;
}

/** Renders the app at `path` for a company in EUR without quarters. */
function renderAnnualOnlyAt(path: string) {
	render(<App />, {
		initialEntries: [path],
		companySource: alwaysLoadedCompanySource([annualOnlyCompanyFile("EUR")]),
	});
}

/** Lets the code of the Filings tab never arrive, until the test ends. */
function holdFilingsCode() {
	const panel = TAB_PANELS.filings;
	onTestFinished(() => {
		TAB_PANELS.filings = panel;
	});
	TAB_PANELS.filings = pageOnDemand(() => new Promise<never>(() => {}));
}

describe("CompanyPage", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should load the code of the tab when the company file still loads", () => {
		const segments = TAB_PANELS.segments as PageOnDemand<TabPanelProps>;
		const load = vi.spyOn(segments, "load");

		const expectedResult = 1;

		render(<App />, {
			initialEntries: ["/companies/AAPL/segments"],
			companySource: { load: () => new Promise<never>(() => {}) },
		});
		const result = load.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should say why the page has no quarters when the company files annual reports only", async () => {
		renderAnnualOnlyAt("/companies/EXEUR");

		const expectedResult =
			"Annual figures only. This company files no quarterly reports in a form that we can read.";

		const result = (await screen.findByText(/^Annual figures only/))
			.textContent;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["", true],
		["/financials", true],
		["/segments", true],
		["/returns", true],
		["/capital", true],
		["/filings", false],
	])(
		"should tell whether the figures are old when the address ends in '%s'",
		async (tab, expectedResult) => {
			const file = { ...annualOnlyCompanyFile("JPY"), as_of: "2032-12-28" };
			render(<App />, {
				initialEntries: [`/companies/EXJPY${tab}`],
				companySource: alwaysLoadedCompanySource([file]),
			});
			await screen.findByRole("heading", { level: 1 });

			const result = screen.queryByText(/^Old figures\./) !== null;

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		["", false],
		["?period=quarterly", true],
	])(
		"should judge the age by the view when only the quarters are old and the query is '%s'",
		async (query, expectedResult) => {
			const file = {
				...(goldCompanyFiles.AAPL as object),
				as_of: "2027-07-15",
			};
			render(<App />, {
				initialEntries: [`/companies/AAPL${query}`],
				companySource: alwaysLoadedCompanySource([file]),
			});
			await screen.findByRole("group", { name: "Period" });

			const result = screen.queryByText(/^Old figures\./) !== null;

			expect(result).toBe(expectedResult);
		},
	);

	it("should show no notice when the figures are current", async () => {
		renderAnnualOnlyAt("/companies/EXEUR");
		await screen.findByRole("heading", { level: 1 });

		const expectedResult = null;

		const result = screen.queryByText(/^Old figures\./);

		expect(result).toBe(expectedResult);
	});

	it("should show no period switch when the company files annual reports only", async () => {
		renderAnnualOnlyAt("/companies/EXEUR");
		await screen.findByRole("heading", { level: 1 });

		const expectedResult = null;

		const result = screen.queryByRole("group", { name: "Period" });

		expect(result).toBe(expectedResult);
	});

	it("should link the tabs in the annual view when the URL asks for quarters that the company does not have", async () => {
		renderAnnualOnlyAt("/companies/EXEUR?period=quarterly");

		const expectedResult = "/companies/EXEUR/financials";

		const result = (
			await screen.findByRole("link", { name: "Financials" })
		).getAttribute("href");

		expect(result).toBe(expectedResult);
	});

	it("should show the loading state when the company file has not loaded yet", async () => {
		render(<App />, { initialEntries: ["/companies/AAPL"] });

		const expectedResult = "Loading company";

		const result = screen.getByRole("status").getAttribute("aria-label");
		await screen.findByRole("heading", { level: 1 });

		expect(result).toBe(expectedResult);
	});

	it("should show the company name as the page heading when the company file loads", async () => {
		render(<App />, { initialEntries: ["/companies/NVDA"] });

		const expectedResult = "NVIDIA CORP";

		const result = (await screen.findByRole("heading", { level: 1 }))
			.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should show the company name when the code of the tab has not loaded yet", async () => {
		holdFilingsCode();
		render(<App />, { initialEntries: ["/companies/NVDA/filings"] });

		const expectedResult = "NVIDIA CORP";

		const result = (await screen.findByRole("heading", { level: 1 }))
			.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should say which tab loads when the code of the tab has not loaded yet", async () => {
		holdFilingsCode();
		render(<App />, { initialEntries: ["/companies/NVDA/filings"] });

		const expectedResult = "Loading Filings";

		await screen.findByRole("heading", { level: 1 });
		const result = screen.getByRole("status").getAttribute("aria-label");

		expect(result).toBe(expectedResult);
	});

	it("should link the six tabs to their URLs when the company file loads", async () => {
		render(<App />, { initialEntries: ["/companies/AAPL"] });

		const expectedResult = [
			"/companies/AAPL",
			"/companies/AAPL/financials",
			"/companies/AAPL/segments",
			"/companies/AAPL/returns",
			"/companies/AAPL/capital",
			"/companies/AAPL/filings",
		];

		const tabs = await screen.findByRole("navigation", {
			name: "Company sections",
		});
		const result = within(tabs)
			.getAllByRole("link")
			.map((link) => link.getAttribute("href"));

		expect(result).toEqual(expectedResult);
	});

	it("should open the Segments tab when the tab segment is segments", async () => {
		render(<App />, { initialEntries: ["/companies/AAPL/segments"] });

		const expectedResult = "Segments";

		const result = await currentTab();

		expect(result).toBe(expectedResult);
	});

	it("should replace the URL with the lower-case tab route when the tab segment has capitals", async () => {
		renderAt("/companies/AAPL/Financials?period=quarterly");

		const expectedResult =
			"REPLACE /companies/AAPL/financials?period=quarterly";

		const result = await locationOnceLoaded();

		expect(result).toBe(expectedResult);
	});

	it("should add the quarterly view to the URL when the reader presses Quarterly", async () => {
		renderAt("/companies/AAPL");
		const user = userEvent.setup();

		const expectedResult = "PUSH /companies/AAPL?period=quarterly";

		await user.click(await screen.findByRole("button", { name: "Quarterly" }));
		const result = screen.getByRole("status", { name: "Location" }).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should keep the address of the statement when the reader presses Quarterly on it", async () => {
		renderAt("/companies/AAPL/balance-sheet");
		const user = userEvent.setup();

		const expectedResult =
			"PUSH /companies/AAPL/balance-sheet?period=quarterly";

		await user.click(await screen.findByRole("button", { name: "Quarterly" }));
		const result = screen.getByRole("status", { name: "Location" }).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should drop the quarterly view from the URL when the reader presses Annual", async () => {
		renderAt("/companies/AAPL/financials?period=quarterly");
		const user = userEvent.setup();

		const expectedResult = "PUSH /companies/AAPL/financials";

		await user.click(await screen.findByRole("button", { name: "Annual" }));
		const result = screen.getByRole("status", { name: "Location" }).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should keep the quarterly view when the reader moves from Overview to Financials", async () => {
		renderAt("/companies/AAPL?period=quarterly");
		const user = userEvent.setup();

		const expectedResult = "PUSH /companies/AAPL/financials?period=quarterly";

		await user.click(await screen.findByRole("link", { name: "Financials" }));
		const result = screen.getByRole("status", { name: "Location" }).textContent;

		expect(result).toBe(expectedResult);
	});

	it.each([
		[
			"financials?period=quarterly",
			"Balance sheet",
			"balance-sheet?period=quarterly",
		],
		["balance-sheet", "Cash flow", "cash-flow"],
		["cash-flow", "Income statement", "financials"],
	])(
		"should open the address of the statement when the reader is at %s and presses %s",
		async (from, statement, to) => {
			renderAt(`/companies/AAPL/${from}`);
			const user = userEvent.setup();

			const expectedResult = `PUSH /companies/AAPL/${to}`;

			await user.click(await screen.findByRole("button", { name: statement }));
			const result = screen.getByRole("status", {
				name: "Location",
			}).textContent;

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		["balance-sheet", "2.1 Balance Sheet"],
		["cash-flow", "2.1 Cash Flow"],
		["income-statement", "2.1 Income Statement"],
	])(
		"should open the statement when the address names %s",
		async (segment, name) => {
			renderAt(`/companies/AAPL/${segment}`);

			const expectedResult = name;

			const result = (
				await screen.findByRole("region", { name })
			).querySelector("h2")?.textContent;

			expect(result).toBe(expectedResult);
		},
	);

	it("should keep the chosen years when the reader opens another statement", async () => {
		renderAt("/companies/AAPL/financials");
		const user = userEvent.setup();

		const expectedResult = "true";

		await user.click(
			await screen.findByRole("button", { name: "10Y, 10 years" }),
		);
		await user.click(screen.getByRole("button", { name: "Balance sheet" }));
		await screen.findByRole("region", { name: "2.1 Balance Sheet" });
		const result = screen
			.getByRole("button", { name: "10Y, 10 years" })
			.getAttribute("aria-pressed");

		expect(result).toBe(expectedResult);
	});

	it("should mark Financials in the tab strip when the address names a statement", async () => {
		renderAt("/companies/AAPL/balance-sheet");

		const expectedResult = "Financials";

		const result = await currentTab();

		expect(result).toBe(expectedResult);
	});

	it.each([
		["segments", "Product", "segments/products"],
		["segments/products", "Business", "segments"],
	])(
		"should open the address of the breakdown when the reader is at %s and presses %s",
		async (from, breakdown, to) => {
			render(
				<>
					<App />
					<LocationProbe />
				</>,
				{
					companySource: { load: async () => appleWithProducts() },
					initialEntries: [`/companies/AAPL/${from}`],
				},
			);
			const user = userEvent.setup();

			const expectedResult = `PUSH /companies/AAPL/${to}`;

			await user.click(await screen.findByRole("button", { name: breakdown }));
			const result = screen.getByRole("status", {
				name: "Location",
			}).textContent;

			expect(result).toBe(expectedResult);
		},
	);

	it("should show the period switch when the tab is Overview", async () => {
		render(<App />, { initialEntries: ["/companies/AAPL"] });

		const expectedResult = "Period";

		const result = (
			await screen.findByRole("group", { name: "Period" })
		).getAttribute("aria-label");

		expect(result).toBe(expectedResult);
	});

	it("should show one period switch when the tab is Financials", async () => {
		render(<App />, { initialEntries: ["/companies/AAPL/financials"] });

		const expectedResult = 1;

		await screen.findByRole("region", { name: "2.1 Income Statement" });
		const result = screen.getAllByRole("group", { name: "Period" }).length;

		expect(result).toBe(expectedResult);
	});

	it("should show the quarterly statement table when the tab is Financials with the quarterly view", async () => {
		render(<App />, {
			initialEntries: ["/companies/AAPL/financials?period=quarterly"],
		});

		const expectedResult = "Q1 FY2025 to Q4 FY2026 · USD billions";

		const result = (
			await screen.findByRole("region", { name: "2.1 Income Statement" })
		).querySelector('[data-slot="card-description"]')?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should show that the statements did not load when the layouts do not load", async () => {
		render(<App />, {
			statementLayoutSource: alwaysFailingStatementLayoutSource(),
			initialEntries: ["/companies/AAPL/financials"],
		});

		const expectedResult = /^The statements did not load/;

		const result = await screen.findByRole("alert");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should show no period switch when the tab is Segments", async () => {
		render(<App />, { initialEntries: ["/companies/AAPL/segments"] });

		const expectedResult = null;

		await screen.findByRole("heading", { level: 1 });
		const result = screen.queryByRole("group", { name: "Period" });

		expect(result).toBe(expectedResult);
	});

	it("should show the missing state when companies.json does not list the ticker", async () => {
		render(<App />, {
			companySource: alwaysMissingCompanySource(),
			initialEntries: ["/companies/AAPL"],
		});

		const expectedResult = MISSING_TITLE;

		const result = await screen.findByRole("heading", { level: 1 });

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should show the missing state when the symbol is not a valid ticker", () => {
		render(<App />, { initialEntries: ["/companies/AA..PL"] });

		const expectedResult = MISSING_TITLE;

		const result = screen.getByRole("heading", { level: 1 });

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should show the no-such-tab state when the tab is not one of the six tabs", () => {
		render(<App />, { initialEntries: ["/companies/AAPL/news"] });

		const expectedResult = MISSING_TAB_TITLE;

		const result = screen.getByRole("heading", { level: 1 });

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should link to the company's Overview when the tab is not one of the six tabs", () => {
		render(<App />, { initialEntries: ["/companies/AAPL/news"] });

		const expectedResult = "/companies/AAPL";

		const result = screen
			.getByRole("link", { name: "Open the overview" })
			.getAttribute("href");

		expect(result).toBe(expectedResult);
	});

	it("should show the failed state when the company file does not load", async () => {
		render(<App />, {
			companySource: alwaysFailingCompanySource(),
			initialEntries: ["/companies/AAPL"],
		});

		const expectedResult = "The company data did not load.";

		const result = await screen.findByRole("heading", { level: 1 });

		expect(result).toHaveTextContent(expectedResult);
	});
});
