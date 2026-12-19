import userEvent from "@testing-library/user-event";
import { Route, Routes, useLocation } from "react-router";
import { describe, expect, it } from "vitest";

import { FADED_CLASS } from "../../components/ui/chart";
import { FailedCompanyRequest, MissingCompany } from "../../lib/company/errors";
import type {
	CompanyListSource,
	CompanySource,
} from "../../lib/company/source";
import { alwaysFailingCompanyListSource } from "../../test/fixtures/company/always-failing";
import {
	alwaysLoadedCompanyListSource,
	alwaysLoadedCompanySource,
} from "../../test/fixtures/company/always-loaded";
import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "../../test/render";
import SideBySidePage from "./SideBySidePage";

/** Prints the query string of the URL, so a test reads what the page wrote. */
function QueryProbe() {
	return <output aria-label="Query">{useLocation().search}</output>;
}

function renderPage(
	query: string,
	options: {
		companySource?: CompanySource;
		companyListSource?: CompanyListSource;
	} = {},
) {
	return render(
		<Routes>
			<Route
				path="/side-by-side"
				element={
					<>
						<SideBySidePage />
						<QueryProbe />
					</>
				}
			/>
		</Routes>,
		{ initialEntries: [`/side-by-side${query}`], ...options },
	);
}

/**
 * Waits until the page shows the chips and the query string of the URL reads
 * `expected`, and returns the query string. The page cleans the URL in an
 * effect, so the URL can take more than one render to settle. If the URL never
 * reads `expected`, the wait ends at the `waitFor` timeout, and the test
 * compares the last value it read.
 */
async function queryOnceItReads(expected: string): Promise<string> {
	await screen.findByRole("list", { name: "Companies" });
	const probe = screen.getByRole("status", { name: "Query" });
	await waitFor(() => {
		if (probe.textContent !== expected) throw new Error();
	}).catch(() => {});
	// Flush once more, so the result shows any effect that changes the URL after the match.
	await act(async () => {});
	return probe.textContent ?? "";
}

/** A source that fails for Meta and serves the other fixtures. */
function failingForMetaSource(): CompanySource {
	const loaded = alwaysLoadedCompanySource();
	let metaLoads = 0;
	return {
		load: (ticker) => {
			if (ticker.value !== "META") return loaded.load(ticker);
			metaLoads += 1;
			return metaLoads === 1
				? Promise.reject(new FailedCompanyRequest())
				: loaded.load(ticker);
		},
	};
}

/** A source where the file of Meta is missing, and the others load. */
function noMetaFileSource(): CompanySource {
	const loaded = alwaysLoadedCompanySource();
	return {
		load: (ticker) =>
			ticker.value === "META"
				? Promise.reject(new MissingCompany(ticker))
				: loaded.load(ticker),
	};
}

describe("SideBySidePage", () => {
	it("should write the main tickers and empty a second entry of a company when the URL names them in lower case", async () => {
		renderPage("?companies=goog,aapl,AAPL,msft");

		const expectedResult = "?companies=GOOGL,AAPL,,MSFT";

		const result = await queryOnceItReads(expectedResult);

		expect(result).toBe(expectedResult);
	});

	it("should keep the free slot in the URL when a company is removed", async () => {
		renderPage("?companies=AAPL,MSFT,NVDA");
		await userEvent.click(
			await screen.findByRole("button", { name: "Remove MICROSOFT CORP" }),
		);

		const expectedResult = "?companies=AAPL,,NVDA";

		const result = await queryOnceItReads(expectedResult);

		expect(result).toBe(expectedResult);
	});

	it("should write the metric to the URL when a metric tab is picked", async () => {
		renderPage("?companies=AAPL");
		await userEvent.click(
			await screen.findByRole("tab", { name: "Net income" }),
		);

		const expectedResult = "?companies=AAPL&metric=net-income";

		const result = await queryOnceItReads(expectedResult);

		expect(result).toBe(expectedResult);
	});

	it("should hide the scale switch when the metric is operating margin", async () => {
		renderPage("?companies=AAPL&metric=operating-margin");
		await screen.findByText(/^Source:/);

		const expectedResult = null;

		const result = screen.queryByRole("group", { name: "Scale" });

		expect(result).toBe(expectedResult);
	});

	it("should show the scale switch when the metric is revenue", async () => {
		renderPage("?companies=AAPL");

		const expectedResult = "Scale";

		const result = (
			await screen.findByRole("group", { name: "Scale" })
		).getAttribute("aria-label");

		expect(result).toBe(expectedResult);
	});

	it("should turn the log button off when the chart holds a loss", async () => {
		renderPage("?companies=AMZN&metric=net-income");
		// The source line shows once the company files have loaded.
		await screen.findByText(/^Source:/);

		const expectedResult = true;

		const result = screen
			.getByRole("button", { name: "Log" })
			.matches(":disabled, [data-disabled]");

		expect(result).toBe(expectedResult);
	});

	it("should turn the log button off when a loaded file holds a loss and another file still loads", async () => {
		const loaded = alwaysLoadedCompanySource();
		const amazonLoaded: CompanySource = {
			load: (ticker) =>
				ticker.value === "AMZN" ? loaded.load(ticker) : new Promise(() => {}),
		};
		renderPage("?companies=AMZN,AAPL&metric=net-income", {
			companySource: amazonLoaded,
		});
		await screen.findByText("Loading 1 of 2 companies");

		const expectedResult = true;

		const result = screen
			.getByRole("button", { name: "Log" })
			.matches(":disabled, [data-disabled]");

		expect(result).toBe(expectedResult);
	});

	it("should say why the log button is off when the chart holds a loss", async () => {
		renderPage("?companies=AMZN&metric=net-income");

		const expectedResult =
			"The log scale is off, because the chart holds a value of 0 or less.";

		const result = (await screen.findByText(/^The log scale is off/))
			.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should press the linear button when the URL asks for log and the chart holds a loss", async () => {
		renderPage("?companies=AMZN&metric=net-income&scale=log");
		await screen.findByText(/^Source:/);

		const expectedResult = "true";

		const result = screen
			.getByRole("button", { name: "Linear" })
			.getAttribute("aria-pressed");

		expect(result).toBe(expectedResult);
	});

	it("should describe the log button with the reason when the chart holds a loss", async () => {
		renderPage("?companies=AMZN&metric=net-income");
		await screen.findByText(/^Source:/);

		const expectedResult =
			"The log scale is off, because the chart holds a value of 0 or less.";

		const result = document.getElementById(
			screen
				.getByRole("button", { name: "Log" })
				.getAttribute("aria-describedby") ?? "",
		)?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should press the log button when the URL asks for log and every value lies above 0", async () => {
		renderPage("?companies=AAPL&scale=log");
		await screen.findByText(/^Source:/);

		const expectedResult = "true";

		const result = screen
			.getByRole("button", { name: "Log" })
			.getAttribute("aria-pressed");

		expect(result).toBe(expectedResult);
	});

	it("should count only the pending files in the caption when one file has loaded", async () => {
		const loaded = alwaysLoadedCompanySource();
		const oneLoaded: CompanySource = {
			load: (ticker) =>
				ticker.value === "AAPL" ? loaded.load(ticker) : new Promise(() => {}),
		};
		renderPage("?companies=AAPL,MSFT,NVDA", { companySource: oneLoaded });

		const expectedResult = "Loading 2 of 3 companies";

		const result = (await screen.findByText(expectedResult)).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should read Could not load with no Retry when a company of the list has no file", async () => {
		renderPage("?companies=AAPL,META", { companySource: noMetaFileSource() });

		const expectedResult = "Could not load";

		await screen.findByText(/^Source:/);
		const metaChip = screen
			.getAllByText("META")
			.map((ticker) => ticker.closest('[data-slot="company-chip"]'))
			.find(Boolean);
		const result = metaChip?.textContent?.slice(-expectedResult.length);

		expect(result).toBe(expectedResult);
	});

	it("should write the focus to the URL when a chip is clicked", async () => {
		renderPage("?companies=AAPL,MSFT,NVDA");
		await userEvent.click(
			await screen.findByRole("button", { name: "MICROSOFT CORP" }),
		);

		const expectedResult = "?companies=AAPL,MSFT,NVDA&focus=MSFT";

		const result = await queryOnceItReads(expectedResult);

		expect(result).toBe(expectedResult);
	});

	it("should take a removed company out of the focus when a focused company is removed", async () => {
		renderPage("?companies=AAPL,MSFT,NVDA&focus=MSFT,NVDA");
		await userEvent.click(
			await screen.findByRole("button", { name: "Remove MICROSOFT CORP" }),
		);

		const expectedResult = "?companies=AAPL,,NVDA&focus=NVDA";

		const result = await queryOnceItReads(expectedResult);

		expect(result).toBe(expectedResult);
	});

	it("should keep a failed company in the focus when another chip is clicked", async () => {
		renderPage("?companies=AAPL,META,NVDA&focus=META", {
			companySource: failingForMetaSource(),
		});
		await userEvent.click(
			await screen.findByRole("button", { name: "APPLE INC." }),
		);

		const expectedResult = "?companies=AAPL,META,NVDA&focus=AAPL,META";

		const result = await queryOnceItReads(expectedResult);

		expect(result).toBe(expectedResult);
	});

	it("should keep a company in another currency in the focus when another chip is clicked", async () => {
		const loaded = alwaysLoadedCompanySource();
		const microsoftInEuro: CompanySource = {
			load: async (ticker) => {
				const file = await loaded.load(ticker);
				return ticker.value === "MSFT"
					? { ...file, company: { ...file.company, currency: "EUR" } }
					: file;
			},
		};
		renderPage("?companies=AAPL,MSFT,NVDA&focus=MSFT", {
			companySource: microsoftInEuro,
		});
		await userEvent.click(
			await screen.findByRole("button", { name: "APPLE INC." }),
		);

		const expectedResult = "?companies=AAPL,MSFT,NVDA&focus=AAPL,MSFT";

		const result = await queryOnceItReads(expectedResult);

		expect(result).toBe(expectedResult);
	});

	it("should clear a failed company from the focus when Show all is pressed", async () => {
		renderPage("?companies=AAPL,META,NVDA&focus=AAPL,META", {
			companySource: failingForMetaSource(),
		});
		await userEvent.click(
			await screen.findByRole("button", { name: "Show all" }),
		);

		const expectedResult = "?companies=AAPL,META,NVDA";

		const result = await queryOnceItReads(expectedResult);

		expect(result).toBe(expectedResult);
	});

	it("should clear a failed company from the focus when the last focused chip is toggled off", async () => {
		renderPage("?companies=AAPL,META,NVDA&focus=AAPL,META", {
			companySource: failingForMetaSource(),
		});
		await userEvent.click(
			await screen.findByRole("button", { name: "APPLE INC." }),
		);

		const expectedResult = "?companies=AAPL,META,NVDA";

		const result = await queryOnceItReads(expectedResult);

		expect(result).toBe(expectedResult);
	});

	it("should add a picked company to the lowest free slot when a slot in the middle is free", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL,,NVDA");
		await user.click(
			await screen.findByRole("button", { name: /Add a company/ }),
		);
		await user.type(
			screen.getByRole("combobox", { name: "Add a company by name or ticker" }),
			"meta{Enter}",
		);

		const expectedResult = "?companies=AAPL,META,NVDA";

		const result = await queryOnceItReads(expectedResult);

		expect(result).toBe(expectedResult);
	});

	it("should add a picked company after the last one when no slot in the middle is free", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL");
		await user.click(
			await screen.findByRole("button", { name: /Add a company/ }),
		);
		await user.type(
			screen.getByRole("combobox", { name: "Add a company by name or ticker" }),
			"msft{Enter}",
		);

		const expectedResult = "?companies=AAPL,MSFT";

		const result = await queryOnceItReads(expectedResult);

		expect(result).toBe(expectedResult);
	});

	it("should add a company from the search of the empty state when the URL holds no company", async () => {
		const user = userEvent.setup();
		renderPage("");
		await user.type(
			await screen.findByRole("combobox", {
				name: "Add a company by name or ticker",
			}),
			"nvda{Enter}",
		);

		const expectedResult = "?companies=NVDA";

		const result = await queryOnceItReads(expectedResult);

		expect(result).toBe(expectedResult);
	});

	it("should turn the add button off when every slot is held", async () => {
		renderPage("?companies=AAPL,MSFT,NVDA,AMZN,GOOGL");

		const expectedResult = true;

		const result = (
			await screen.findByRole("button", { name: /Add a company/ })
		).hasAttribute("disabled");

		expect(result).toBe(expectedResult);
	});

	it("should give the focus back to the add button when Escape closes the search", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL");
		const button = await screen.findByRole("button", { name: /Add a company/ });
		await user.click(button);
		await user.keyboard("{Escape}");

		const expectedResult = button;

		const result = document.activeElement;

		expect(result).toBe(expectedResult);
	});

	it("should keep the search open when a pointer press moves the focus and its click has not landed", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL");
		await user.click(
			await screen.findByRole("button", { name: /Add a company/ }),
		);
		const target = screen.getByRole("tab", { name: "Net income" });
		fireEvent.pointerDown(target);
		act(() => target.focus());

		const expectedResult = 1;

		const result = screen.queryAllByRole("combobox").length;

		expect(result).toBe(expectedResult);
	});

	it("should close the search when the keyboard moves the focus after a right-click", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL");
		await user.click(
			await screen.findByRole("button", { name: /Add a company/ }),
		);
		fireEvent.pointerDown(screen.getByRole("combobox"), { button: 2 });
		await user.tab();

		const expectedResult = 0;

		const result = screen.queryAllByRole("combobox").length;

		expect(result).toBe(expectedResult);
	});

	it("should close the search when the keyboard moves the focus after a press opens the context menu", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL");
		await user.click(
			await screen.findByRole("button", { name: /Add a company/ }),
		);
		const field = screen.getByRole("combobox");
		fireEvent.pointerDown(field, { button: 0 });
		fireEvent.contextMenu(field);
		await user.tab();

		const expectedResult = 0;

		const result = screen.queryAllByRole("combobox").length;

		expect(result).toBe(expectedResult);
	});

	it("should close the search when a press outside it opens the context menu", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL");
		await user.click(
			await screen.findByRole("button", { name: /Add a company/ }),
		);
		const target = screen.getByRole("tab", { name: "Net income" });
		fireEvent.pointerDown(target, { button: 0 });
		act(() => target.focus());
		fireEvent.contextMenu(target);

		const expectedResult = 0;

		const result = screen.queryAllByRole("combobox").length;

		expect(result).toBe(expectedResult);
	});

	it("should close the search when a press outside it is released with no click", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL");
		await user.click(
			await screen.findByRole("button", { name: /Add a company/ }),
		);
		const target = screen.getByRole("tab", { name: "Net income" });
		fireEvent.pointerDown(target, { button: 0, pointerType: "mouse" });
		act(() => target.focus());
		fireEvent.pointerUp(target, { pointerType: "mouse" });
		await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

		const expectedResult = 0;

		const result = screen.queryAllByRole("combobox").length;

		expect(result).toBe(expectedResult);
	});

	it("should close the search when the keyboard moves the focus after a press on it is released with no click", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL");
		await user.click(
			await screen.findByRole("button", { name: /Add a company/ }),
		);
		const field = screen.getByRole("combobox");
		fireEvent.pointerDown(field, { button: 0, pointerType: "mouse" });
		fireEvent.pointerUp(field, { pointerType: "mouse" });
		await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
		await user.tab();

		const expectedResult = 0;

		const result = screen.queryAllByRole("combobox").length;

		expect(result).toBe(expectedResult);
	});

	it("should keep a reopened search open when the focus left it twice during one press released with no click", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL");
		await user.click(
			await screen.findByRole("button", { name: /Add a company/ }),
		);
		const field = screen.getByRole("combobox");
		const target = screen.getByRole("tab", { name: "Net income" });
		fireEvent.pointerDown(target, { button: 0, pointerType: "mouse" });
		act(() => target.focus());
		act(() => field.focus());
		act(() => target.focus());
		fireEvent.pointerUp(target, { pointerType: "mouse" });
		await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
		await user.click(
			await screen.findByRole("button", { name: /Add a company/ }),
		);

		const expectedResult = 1;

		const result = screen.queryAllByRole("combobox").length;

		expect(result).toBe(expectedResult);
	});

	it("should keep the search open when a tap moves the focus after its pointer is up", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL");
		await user.click(
			await screen.findByRole("button", { name: /Add a company/ }),
		);
		const target = screen.getByRole("tab", { name: "Net income" });
		fireEvent.pointerDown(target, { pointerType: "touch" });
		fireEvent.pointerUp(target, { pointerType: "touch" });
		act(() => target.focus());
		await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

		const expectedResult = 1;

		const result = screen.queryAllByRole("combobox").length;

		expect(result).toBe(expectedResult);
	});

	it("should close the search when the click of a pointer press lands", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL");
		await user.click(
			await screen.findByRole("button", { name: /Add a company/ }),
		);
		const target = screen.getByRole("tab", { name: "Net income" });
		fireEvent.pointerDown(target);
		act(() => target.focus());
		fireEvent.pointerUp(target);
		fireEvent.click(target);

		const expectedResult = 0;

		const result = screen.queryAllByRole("combobox").length;

		expect(result).toBe(expectedResult);
	});

	it("should close the search when the field loses the focus", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL");
		await user.click(
			await screen.findByRole("button", { name: /Add a company/ }),
		);
		await user.tab();

		const expectedResult = 0;

		const result = screen.queryAllByRole("combobox").length;

		expect(result).toBe(expectedResult);
	});

	it("should focus the remove button of the new chip when the pick holds the last free slot", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL,MSFT,NVDA,AMZN");
		await user.click(
			await screen.findByRole("button", { name: /Add a company/ }),
		);
		await user.keyboard("meta{Enter}");

		const expectedResult = "Remove META PLATFORMS, INC.";

		const result = document.activeElement?.getAttribute("aria-label");

		expect(result).toBe(expectedResult);
	});

	it("should focus the add button when the empty state search adds the first company", async () => {
		const user = userEvent.setup();
		renderPage("");
		await user.type(
			await screen.findByRole("combobox", {
				name: "Add a company by name or ticker",
			}),
			"nvda{Enter}",
		);

		const expectedResult = screen.getByRole("button", {
			name: /Add a company/,
		});

		const result = document.activeElement;

		expect(result).toBe(expectedResult);
	});

	it("should ask for a removal when five unknown tickers hold every slot", async () => {
		renderPage("?companies=ZZZ1,ZZZ2,ZZZ3,ZZZ4,ZZZ5");

		const expectedResult = "Remove a company to add another.";

		const result = (await screen.findByText(/^Remove a company/)).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should offer no search when five unknown tickers hold every slot", async () => {
		renderPage("?companies=ZZZ1,ZZZ2,ZZZ3,ZZZ4,ZZZ5");
		await screen.findByRole("list", { name: "Companies" });

		const expectedResult = 0;

		const result = screen.queryAllByRole("combobox").length;

		expect(result).toBe(expectedResult);
	});

	it("should leave the focus off the add button when the field loses the focus", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL");
		const button = await screen.findByRole("button", { name: /Add a company/ });
		await user.click(button);
		act(() => screen.getByRole("combobox").blur());

		const expectedResult = false;

		const result = document.activeElement === button;

		expect(result).toBe(expectedResult);
	});

	it("should add a company when its match is clicked", async () => {
		const user = userEvent.setup();
		renderPage("?companies=AAPL");
		await user.click(
			await screen.findByRole("button", { name: /Add a company/ }),
		);
		await user.type(screen.getByRole("combobox"), "meta");
		await user.click(screen.getByRole("option"));

		const expectedResult = "?companies=AAPL,META";

		const result = await queryOnceItReads(expectedResult);

		expect(result).toBe(expectedResult);
	});

	it("should keep the focus in the URL when the company files have not arrived", async () => {
		const pending: CompanySource = { load: () => new Promise(() => {}) };
		renderPage("?companies=AAPL,MSFT&focus=msft", { companySource: pending });

		const expectedResult = "?companies=AAPL,MSFT&focus=MSFT";

		const result = await queryOnceItReads(expectedResult);

		expect(result).toBe(expectedResult);
	});

	it("should give a failed chip no focus toggle when its file fails", async () => {
		renderPage("?companies=AAPL,META", {
			companySource: failingForMetaSource(),
		});
		await screen.findByRole("button", { name: "Retry" });

		const expectedResult = ["APPLE INC."];

		const result = screen
			.getAllByRole("button", { pressed: false })
			.filter((button) => button.closest('[data-slot="company-chip"]'))
			.map((button) => button.getAttribute("aria-label"));

		expect(result).toEqual(expectedResult);
	});

	it("should press the chips of the focus when the focus names every company that draws", async () => {
		renderPage("?companies=AAPL,META,NVDA&focus=AAPL,NVDA", {
			companySource: failingForMetaSource(),
		});
		await screen.findByRole("button", { name: "Retry" });

		const expectedResult = ["APPLE INC.", "NVIDIA CORP"];

		const result = screen
			.getAllByRole("button", { pressed: true })
			.filter((button) => button.closest('[data-slot="company-chip"]'))
			.map((button) => button.getAttribute("aria-label"));

		expect(result).toEqual(expectedResult);
	});

	it("should show the empty state when the URL names no company", async () => {
		renderPage("");

		const expectedResult = "Choose the companies to compare";

		const result = (await screen.findByRole("heading", { level: 2 }))
			.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should show a dashed chip when the URL names an unknown ticker", async () => {
		renderPage("?companies=ZZZZ");

		const expectedResult = "ZZZZUnknown ticker";

		const result = (
			await screen.findByRole("list", { name: "Companies" })
		).querySelector('[data-slot="company-chip"]')?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should show the brand loader in a busy box when the list of companies has not arrived", () => {
		const pendingList: CompanyListSource = {
			list: () => new Promise(() => {}),
		};
		renderPage("?companies=AAPL", { companyListSource: pendingList });

		const expectedResult = true;

		const result =
			screen
				.getByRole("status", { name: "Loading the list of companies" })
				.closest('[aria-busy="true"]') !== null;

		expect(result).toBe(expectedResult);
	});

	it("should name the companies still loading in the caption when a file has not arrived", async () => {
		const pending: CompanySource = { load: () => new Promise(() => {}) };
		renderPage("?companies=AAPL,MSFT", { companySource: pending });

		const expectedResult = "Loading 2 of 2 companies";

		const result = await screen.findByText(expectedResult);

		expect(result.textContent).toBe(expectedResult);
	});

	it("should hold the grid lines of the main and the small charts when a file has not arrived", async () => {
		const pending: CompanySource = { load: () => new Promise(() => {}) };
		renderPage("?companies=AAPL", { companySource: pending });
		await screen.findByText("Loading 1 of 1 companies");

		const expectedResult = 4;

		const result = document.querySelectorAll('[aria-busy="true"]').length;

		expect(result).toBe(expectedResult);
	});

	it("should draw the company again when Retry is pressed on a failed file", async () => {
		renderPage("?companies=AAPL,META", {
			companySource: failingForMetaSource(),
		});
		await userEvent.click(await screen.findByRole("button", { name: "Retry" }));

		const expectedResult = null;

		await screen.findByText(/^Source:/);
		const result = screen.queryByText("Could not load");

		expect(result).toBe(expectedResult);
	});

	it("should name the 10-K and 10-Q filings and the day of the gold files in the source line when the files have loaded", async () => {
		renderPage("?companies=AAPL&period=quarterly");

		const expectedResult =
			"Source: the 10-K and 10-Q filings of each company, through the gold files of 2026-12-04.";

		const result = (await screen.findByText(/^Source:/)).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should title the small charts with the three metrics that are not the main one when the metric is net income", async () => {
		renderPage("?companies=AAPL&metric=net-income");
		await screen.findByText(/^Source:/);

		const expectedResult = [
			"Net income",
			"Operating margin",
			"Free cash flow",
			"Revenue",
			"Latest Fiscal Year",
		];

		const result = screen
			.getAllByRole("heading", { level: 2 })
			.map((heading) => heading.textContent);

		expect(result).toEqual(expectedResult);
	});

	it("should give a company in another currency no row in the table when its file loads", async () => {
		const loaded = alwaysLoadedCompanySource();
		const microsoftInEuro: CompanySource = {
			load: async (ticker) => {
				const file = await loaded.load(ticker);
				return ticker.value === "MSFT"
					? { ...file, company: { ...file.company, currency: "EUR" } }
					: file;
			},
		};
		renderPage("?companies=AAPL,MSFT", { companySource: microsoftInEuro });
		await screen.findByText(/^Source:/);

		const expectedResult = ["APPLE INC."];

		const result = within(
			screen.getByRole("region", { name: "Latest Fiscal Year" }),
		)
			.getAllByRole("link")
			.map((link) => link.textContent);

		expect(result).toEqual(expectedResult);
	});

	it("should fade the rows of the other companies when the URL focuses one", async () => {
		renderPage("?companies=AAPL,NVDA&focus=NVDA");
		await screen.findByText(/^Source:/);

		const expectedResult = true;

		const result = within(
			screen.getByRole("region", { name: "Latest Fiscal Year" }),
		)
			.getByRole("link", { name: "APPLE INC." })
			.closest("tr")
			?.classList.contains(FADED_CLASS);

		expect(result).toBe(expectedResult);
	});

	it("should load the list again when Retry is pressed after the list failed", async () => {
		const failing = alwaysFailingCompanyListSource();
		const loaded = alwaysLoadedCompanyListSource();
		let calls = 0;
		const list: CompanyListSource = {
			list: () => {
				calls += 1;
				return calls === 1 ? failing.list() : loaded.list();
			},
		};
		renderPage("?companies=AAPL", { companyListSource: list });
		await userEvent.click(await screen.findByRole("button", { name: "Retry" }));

		const expectedResult = "?companies=AAPL";

		// The helper waits for the chips, which show only after the list loads.
		const result = await queryOnceItReads(expectedResult);

		expect(result).toBe(expectedResult);
	});
});
