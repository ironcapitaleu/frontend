import userEvent from "@testing-library/user-event";
import { Link, Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";

import { SavedScreensList } from "../../components/account/SavedScreensList";
import type { CompanySource } from "../../lib/company/source";
import { fileScreenerSource } from "../../lib/screener/fileScreenerSource";
import type { ScreenerSource } from "../../lib/screener/source";
import { alwaysLoadedCompanySource } from "../../test/fixtures/company/always-loaded";
import { alwaysMissingCompanySource } from "../../test/fixtures/company/always-missing";
import { fakeSavedScreen } from "../../test/fixtures/savedItems/screens";
import { fakeScreenSettings } from "../../test/fixtures/savedItems/settings";
import { alwaysEmptyScreenerSource } from "../../test/fixtures/screener/always-empty";
import { alwaysFailingScreenerSource } from "../../test/fixtures/screener/always-failing";
import { alwaysLoadedScreenerSource } from "../../test/fixtures/screener/always-loaded";
import {
	GOLD_SCREENER_ROWS,
	makeScreenerRow,
	OTHER_CURRENCY_SCREENER_ROWS,
	SPARSE_SCREENER_ROW,
} from "../../test/fixtures/screener/screener-rows";
import screenerFile from "../../test/fixtures/screener/screener.json";
import { startOnAScreen } from "../../test/phoneScreen";
import { render, screen, within } from "../../test/render";
import StockScreener from "./StockScreener";

/** A screener source that never answers, so the page stays in its loading state. */
const neverAnsweringSource: ScreenerSource = {
	load: () => new Promise<never>(() => {}),
};

/** A screener source that fails on its first load and serves the fixtures after it. */
function failingOnceSource(): ScreenerSource {
	const failing = alwaysFailingScreenerSource();
	const loaded = alwaysLoadedScreenerSource();
	let loads = 0;
	return {
		load: () => {
			loads += 1;
			return loads === 1 ? failing.load() : loaded.load();
		},
	};
}

/**
 * The page size the tests pass to the screener. A small page keeps each test
 * at a few rendered rows.
 */
const PAGE = 10;

/** A screener source that serves `count` made-up companies. */
function madeUpCompaniesSource(count: number): ScreenerSource {
	return {
		load: async () => ({
			asOf: "2026-12-04",
			rows: Array.from({ length: count }, (_, index) =>
				makeScreenerRow({
					cik: String(index + 1).padStart(10, "0"),
					ticker: `C${index + 1}`,
					name: `Company ${index + 1}`,
				}),
			),
		}),
	};
}

/** A source that serves the six gold companies, two companies in EUR, and one in CNY. */
const mixedCurrencySource: ScreenerSource = {
	load: async () => ({
		asOf: "2026-12-04",
		rows: [...GOLD_SCREENER_ROWS, ...OTHER_CURRENCY_SCREENER_ROWS],
	}),
};

/** A source with one company in US dollars and one in EUR with a larger revenue. */
const oneRowPerCurrencySource: ScreenerSource = {
	load: async () => ({
		asOf: "2026-12-04",
		rows: [
			makeScreenerRow({ cik: "0000000001", revenueTtm: 1e9 }),
			makeScreenerRow({
				cik: "0000000002",
				currency: "EUR",
				revenueTtm: 9e9,
			}),
		],
	}),
};

/** 15 made-up companies: one page of 10 and 5 more. */
const manyCompaniesSource = madeUpCompaniesSource(15);

/** The 15 made-up companies and one that stopped filing, so the page offers the switch. */
const manyCompaniesAndStoppedFilerSource: ScreenerSource = {
	load: async () => {
		const snapshot = await manyCompaniesSource.load();
		return {
			...snapshot,
			rows: [
				...snapshot.rows,
				makeScreenerRow({
					cik: "0000009999",
					name: "GONE CORP",
					active: false,
				}),
			],
		};
	},
};

/**
 * A screener source with two active companies and one that stopped filing,
 * "GONE CORP", which last filed on 2024-02-02.
 */
const stoppedFilerSource: ScreenerSource = {
	load: async () => ({
		asOf: "2026-12-04",
		rows: [
			makeScreenerRow({ cik: "0000000001", ticker: "AAA", name: "AAA CORP" }),
			makeScreenerRow({
				cik: "0000000002",
				ticker: "GONE",
				name: "GONE CORP",
				active: false,
				latestFiled: "2024-02-02",
			}),
			makeScreenerRow({ cik: "0000000003", ticker: "CCC", name: "CCC CORP" }),
		],
	}),
};

/** A screener source whose only company stopped filing. */
const noActiveCompanySource: ScreenerSource = {
	load: async () => ({
		asOf: "2026-12-04",
		rows: [
			makeScreenerRow({
				ticker: "GONE",
				name: "GONE CORP",
				active: false,
				latestFiled: "2024-02-02",
			}),
		],
	}),
};

/** The button of the menu "More", which holds the switch for the companies that stopped filing. */
function moreButton(): HTMLElement {
	return screen.getByRole("button", { name: /^More/ });
}

/** Opens the menu "More" and returns its switch. */
async function openStoppedFilerSwitch(
	user: ReturnType<typeof userEvent.setup>,
): Promise<HTMLElement> {
	await user.click(moreButton());
	return screen.findByRole("switch", {
		name: "Include companies that stopped filing",
	});
}

/** The number of company rows in the table body. */
function tableRowCount(): number {
	return tableNames().length;
}

/** The number of entries in the list. */
async function entryCount(): Promise<number> {
	const list = await screen.findByRole("list", { name: "Companies" });
	return within(list).getAllByRole("listitem").length;
}

/** The result count the reader sees, for example "6 of 6 companies". */
async function resultCount(): Promise<string> {
	return (
		(await screen.findByText(/of \d+ companies/)).parentElement?.textContent ??
		""
	);
}

/** The company names of the table rows, top to bottom. */
function tableNames(): string[] {
	return within(screen.getByRole("table"))
		.queryAllByRole("button")
		.filter(
			(button) =>
				button.getAttribute("aria-haspopup") === "dialog" &&
				button.closest("tbody") !== null,
		)
		.map((button) => button.firstElementChild?.textContent ?? "");
}

/** Types `text` into the search and picks its last entry, which limits the table. */
async function limitTable(
	user: ReturnType<typeof userEvent.setup>,
	text: string,
) {
	await user.type(screen.getByRole("combobox", { name: /^Search/ }), text);
	await user.click(
		await screen.findByRole("option", { name: /^Show every name with/ }),
	);
}

/** Waits for the rows, then selects the row whose company name matches `name`. */
async function selectRow(
	user: ReturnType<typeof userEvent.setup>,
	name: RegExp,
) {
	await screen.findByText(/of \d+ companies/);
	await user.click(
		within(screen.getByRole("table")).getByRole("button", { name }),
	);
}

/** The screener beside links to itself, as the header holds one. */
function ScreenerWithLinks() {
	const second = {
		...fakeScreenSettings,
		filters: { search: "alphabet", ranges: {} },
	};
	return (
		<>
			<StockScreener />
			<Link to="/screener" state={{ screen: second }}>
				Second
			</Link>
			<Link to="/screener">Plain</Link>
		</>
	);
}

describe("StockScreener", () => {
	it("should count every company of the file when no filter is applied", async () => {
		render(<StockScreener />);

		const expectedResult = "6 of 6 companies";

		const result = await resultCount();

		expect(result).toBe(expectedResult);
	});

	it("should offer no More menu when every company of the file files now", async () => {
		render(<StockScreener pageSize={PAGE} />, {
			screenerSource: manyCompaniesSource,
		});
		await screen.findByText(/of \d+ companies/);

		const expectedResult = null;

		const result = screen.queryByRole("button", { name: /^More/ });

		expect(result).toBe(expectedResult);
	});

	it("should count only the active companies when the switch is off", async () => {
		render(<StockScreener />, { screenerSource: stoppedFilerSource });

		const expectedResult = "2 of 2 companies";

		const result = await resultCount();

		expect(result).toBe(expectedResult);
	});

	it("should leave the company that stopped filing out of the table when the switch is off", async () => {
		render(<StockScreener />, { screenerSource: stoppedFilerSource });

		const expectedResult = ["AAA CORP", "CCC CORP"];

		await resultCount();
		const result = tableNames();

		expect(result).toEqual(expectedResult);
	});

	it("should count every company when the reader turns the switch on", async () => {
		const user = userEvent.setup();
		render(<StockScreener />, { screenerSource: stoppedFilerSource });

		const expectedResult = "3 of 3 companies";

		await resultCount();
		await user.click(await openStoppedFilerSwitch(user));
		const result = await resultCount();

		expect(result).toBe(expectedResult);
	});

	it("should name the year of the latest filing of a company that stopped filing when the switch is on", async () => {
		const user = userEvent.setup();
		render(<StockScreener />, { screenerSource: stoppedFilerSource });

		const expectedResult = "stopped 2024";

		await resultCount();
		await user.click(await openStoppedFilerSwitch(user));
		const row = within(screen.getByRole("table")).getByRole("button", {
			name: /GONE CORP/,
		});
		const result = within(row).getByText(/^stopped/).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should say that no company files now when no company is active", async () => {
		render(<StockScreener />, { screenerSource: noActiveCompanySource });

		const expectedResult = "None of these companies still files with the SEC.";

		const result = (await screen.findByText(/still files with the SEC/))
			.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should show the company that stopped filing when no company is active and the reader turns the switch on", async () => {
		const user = userEvent.setup();
		render(<StockScreener />, { screenerSource: noActiveCompanySource });

		const expectedResult = "1 of 1 companies";

		await screen.findByText(/still files with the SEC/);
		await user.click(await openStoppedFilerSwitch(user));
		const result = await resultCount();

		expect(result).toBe(expectedResult);
	});

	it("should keep the focus on the switch when the reader turns it on and no company is active", async () => {
		const user = userEvent.setup();
		render(<StockScreener />, { screenerSource: noActiveCompanySource });

		const expectedResult = true;

		await screen.findByText(/None of these companies/);
		const stoppedFilers = await openStoppedFilerSwitch(user);
		stoppedFilers.focus();
		await user.keyboard(" ");
		await screen.findByText(/of \d+ companies/);
		const result = document.activeElement === stoppedFilers;

		expect(result).toBe(expectedResult);
	});

	it("should keep the sort when the results pass through the line that no company files now", async () => {
		const user = userEvent.setup();
		render(<StockScreener />, { screenerSource: noActiveCompanySource });

		const expectedResult = "descending";

		await screen.findByText(/still files with the SEC/);
		await user.click(await openStoppedFilerSwitch(user));
		const revenueHeader = () =>
			within(screen.getByRole("table")).getByRole("button", {
				name: "Revenue",
			});
		await user.click(revenueHeader());
		const stoppedFilers = await openStoppedFilerSwitch(user);
		await user.click(stoppedFilers);
		await user.click(stoppedFilers);
		const result = revenueHeader().closest("th")?.getAttribute("aria-sort");

		expect(result).toBe(expectedResult);
	});

	it("should show one page of rows again when the switch changes after Show more", async () => {
		const user = userEvent.setup();
		render(<StockScreener pageSize={PAGE} />, {
			screenerSource: manyCompaniesAndStoppedFilerSource,
		});

		const expectedResult = PAGE;

		await user.click(
			await screen.findByRole("button", { name: "Show 5 more" }),
		);
		await user.click(await openStoppedFilerSwitch(user));
		const result = tableRowCount();

		expect(result).toBe(expectedResult);
	});

	it("should move the focus to More when the reader clears all filters and no company is active", async () => {
		const user = userEvent.setup();
		render(<StockScreener />, { screenerSource: noActiveCompanySource });

		const expectedResult = "More";

		await screen.findByText(/still files with the SEC/);
		await user.click(await openStoppedFilerSwitch(user));
		await user.keyboard("{Escape}");
		await user.click(screen.getByRole("button", { name: "Clear all filters" }));
		const result = document.activeElement?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should move the focus to More when the reader turns the phone and clears all in the sheet and no company is active", async () => {
		const user = userEvent.setup();
		const { turnNarrow } = startOnAScreen("wide");
		render(<StockScreener />, { screenerSource: noActiveCompanySource });

		const expectedResult = "More";

		await screen.findByText(/still files with the SEC/);
		await user.click(await openStoppedFilerSwitch(user));
		await user.keyboard("{Escape}");
		turnNarrow();
		await user.click(screen.getByRole("button", { name: /^Filters/ }));
		await user.click(await screen.findByRole("button", { name: "Clear all" }));
		await screen.findByText(/still files with the SEC/);
		const result = document.activeElement?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should keep the focus on Clear all when the reader clears all in the sheet and a company is active", async () => {
		const user = userEvent.setup();
		startOnAScreen("narrow");
		render(<StockScreener />, { screenerSource: stoppedFilerSource });

		const expectedResult = "Clear all";

		await resultCount();
		await user.click(screen.getByRole("button", { name: /^Filters/ }));
		await user.click(await screen.findByRole("button", { name: "Clear all" }));
		const result = document.activeElement?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should leave the companies that stopped filing out again when the reader clears all filters", async () => {
		const user = userEvent.setup();
		render(<StockScreener />, { screenerSource: stoppedFilerSource });

		const expectedResult = "2 of 2 companies";

		await resultCount();
		await user.click(await openStoppedFilerSwitch(user));
		await user.keyboard("{Escape}");
		await user.click(screen.getByRole("button", { name: "Clear all filters" }));
		const result = await resultCount();

		expect(result).toBe(expectedResult);
	});

	it("should name the date of the data below the results when the file loads", async () => {
		render(<StockScreener />);

		const expectedResult =
			"Amounts are in the currency that each company reports in. Filters, distributions, and medians of amounts cover companies in US dollars only. Flows cover the trailing twelve months. Data as of 2026-12-04.";

		const result = (await screen.findByText("2026-12-04")).parentElement
			?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should show a busy table and no count when the file has not loaded yet", () => {
		render(<StockScreener />, { screenerSource: neverAnsweringSource });

		const expectedResult = { busy: "true", count: null };

		const result = {
			busy: screen.getByRole("table").getAttribute("aria-busy"),
			count: screen.queryByText(/of \d+ companies/),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should show the error line and no table when the file fails to load", async () => {
		render(<StockScreener />, {
			screenerSource: alwaysFailingScreenerSource(),
		});

		const expectedResult = { muted: true, table: null };

		const line = await screen.findByText("The screener data did not load.");
		const result = {
			muted: line.classList.contains("text-muted-foreground"),
			table: screen.queryByRole("table"),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should show the error line and no table when the file holds an unknown schema version", async () => {
		const { columns } = screenerFile;
		const file = {
			...screenerFile,
			schema_version: 5,
			columns: {
				...columns,
				active: columns.cik.map(() => true),
				latest_filed: columns.cik.map(() => "2026-10-31"),
			},
		};
		const screenerSource = fileScreenerSource({
			fetchFile: async () => ({
				ok: true,
				status: 200,
				json: async () => file,
			}),
		});
		render(<StockScreener />, { screenerSource });

		const expectedResult = null;

		await screen.findByText("The screener data did not load.");
		const result = screen.queryByRole("table");

		expect(result).toBe(expectedResult);
	});

	it("should load the file again and show the rows when the reader presses Try again", async () => {
		const user = userEvent.setup();
		render(<StockScreener />, { screenerSource: failingOnceSource() });

		const expectedResult = "6 of 6 companies";

		await user.click(await screen.findByRole("button", { name: "Try again" }));
		const result = await resultCount();

		expect(result).toBe(expectedResult);
	});

	it("should say that the data holds no companies and show no table when the file lists none", async () => {
		render(<StockScreener />, { screenerSource: alwaysEmptyScreenerSource() });

		const expectedResult = null;

		await screen.findByText("The data holds no companies yet.");
		const result = screen.queryByRole("table");

		expect(result).toBe(expectedResult);
	});

	it("should show only the rows matching the search term when the reader limits the table", async () => {
		const user = userEvent.setup();
		render(<StockScreener />);

		const expectedResult = ["MICROSOFT CORP"];

		await screen.findByText(/of \d+ companies/);
		await limitTable(user, "msft");
		const result = tableNames();

		expect(result).toEqual(expectedResult);
	});

	it("should show the empty-state message in the table and the list when no row matches the search", async () => {
		const user = userEvent.setup();
		render(<StockScreener />);

		// Both layouts render in jsdom, so each one carries the message.
		const expectedResult = 2;

		await screen.findByText(/of \d+ companies/);
		await limitTable(user, "ZZZZ");
		const result = screen.queryAllByText(
			"No company meets every filter.",
		).length;

		expect(result).toBe(expectedResult);
	});

	it("should say how many companies a filter leaves out when some report no value", async () => {
		const user = userEvent.setup();
		const rows = [...GOLD_SCREENER_ROWS, SPARSE_SCREENER_ROW];
		render(<StockScreener />, {
			screenerSource: { load: async () => ({ asOf: "2026-12-04", rows }) },
		});

		const expectedResult = "1 more matches otherwise, but lacks a value.";

		await screen.findByText(/of \d+ companies/);
		await user.click(screen.getByRole("button", { name: "Operating margin" }));
		await user.click(
			await screen.findByRole("button", { name: /^At least 0%/ }),
		);
		const result = screen.getByText(/matches otherwise/).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should say that companies in another currency do not compare when a filter is on an amount", async () => {
		const user = userEvent.setup();
		render(<StockScreener />, { screenerSource: mixedCurrencySource });

		const expectedResult =
			"3 report in another currency, so their amounts do not compare.";

		await screen.findByText(/of \d+ companies/);
		await user.click(screen.getAllByRole("button", { name: "Revenue" })[0]);
		await user.click(
			await screen.findByRole("button", { name: /^At least 100B/ }),
		);
		const result = screen.getByText(/in another currency/).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should not say that companies are grouped by currency when every result has the same other currency", async () => {
		const user = userEvent.setup();
		render(<StockScreener />, { screenerSource: mixedCurrencySource });

		const expectedResult = null;

		await screen.findByText(/of \d+ companies/);
		await limitTable(user, "EURO");
		await user.click(
			within(screen.getByRole("table")).getByRole("button", {
				name: /^Revenue$/,
			}),
		);
		const result = screen.queryByText(/grouped by currency/);

		expect(result).toBe(expectedResult);
	});

	it.each([
		[
			"table",
			"Median of these companies1.0B",
			() => screen.getByRole("row", { name: /^Median/ }).textContent,
		],
		[
			"list",
			"Median of these companiesRevenue 1.0B",
			() =>
				screen
					.getAllByText("Median of these companies")
					.find(({ tagName }) => tagName === "P")?.parentElement?.textContent,
		],
	])(
		"should leave other currencies out of the median revenue when the %s shows them",
		async (_, expectedResult, medians) => {
			render(<StockScreener />, {
				screenerSource: oneRowPerCurrencySource,
			});

			await screen.findByText(/of \d+ companies/);
			const result = medians()?.slice(0, expectedResult.length);

			expect(result).toBe(expectedResult);
		},
	);

	it("should count only companies in US dollars in the bars when the figure is money", async () => {
		render(<StockScreener />, { screenerSource: oneRowPerCurrencySource });

		const expectedResult =
			"Distribution of Revenue: 1 companies report it in US dollars, and 1 of them match";

		await screen.findByText(/of \d+ companies/);
		const result = screen
			.getAllByRole("img", { name: /^Distribution of Revenue:/ })[0]
			.getAttribute("aria-label");

		expect(result).toBe(expectedResult);
	});

	it("should say why companies are grouped by currency when the table sorts by an amount", async () => {
		const user = userEvent.setup();
		render(<StockScreener />, { screenerSource: mixedCurrencySource });

		const expectedResult =
			"Companies are grouped by currency, US dollars first, because amounts in two currencies do not compare.";

		await screen.findByText(/of \d+ companies/);
		await user.click(
			within(screen.getByRole("table")).getByRole("button", {
				name: /^Revenue$/,
			}),
		);
		const result = screen.getByText(/grouped by currency/).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should keep focus on the page when the reader takes a filter away after no company matches", async () => {
		const user = userEvent.setup();
		render(<StockScreener />);

		const expectedResult = false;

		await screen.findByText(/of \d+ companies/);
		await limitTable(user, "ZZZZ");
		await user.click(
			screen.getAllByRole("button", { name: /^Without Search/ })[0],
		);
		const result = document.activeElement === document.body;

		expect(result).toBe(expectedResult);
	});

	it("should move focus to the first filter button when the search chip goes and a range stays", async () => {
		const user = userEvent.setup();
		render(<StockScreener />);

		const expectedResult = "Revenue";

		await screen.findByText(/of \d+ companies/);
		await user.click(screen.getByRole("button", { name: "Operating margin" }));
		await user.click(
			await screen.findByRole("button", { name: /^At least 0%/ }),
		);
		await user.keyboard("{Escape}");
		await limitTable(user, "msft");
		screen.getByRole("button", { name: "Remove Search filter" }).focus();
		await user.keyboard("{Enter}");
		const result = document.activeElement?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should move focus to the first filter button when the reader takes a range away and a search stays", async () => {
		const user = userEvent.setup();
		render(<StockScreener />);

		const expectedResult = "Revenue";

		await screen.findByText(/of \d+ companies/);
		await user.click(screen.getByRole("button", { name: "Operating margin" }));
		await user.type(await screen.findByLabelText("From"), "90%{Enter}");
		await limitTable(user, "msft");
		screen
			.getAllByRole("button", { name: /^Without Operating margin/ })[0]
			.focus();
		await user.keyboard("{Enter}");
		const result = document.activeElement?.textContent;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["the screener file still loads", neverAnsweringSource],
		["the screener file did not load", alwaysFailingScreenerSource()],
	])(
		"should offer no entry for the table when %s",
		async (_case, screenerSource) => {
			const user = userEvent.setup();
			render(<StockScreener />, { screenerSource });

			const expectedResult = null;

			await user.type(
				screen.getByRole("combobox", { name: /^Search/ }),
				"msft",
			);
			await screen.findByRole("option", { name: /MICROSOFT/ });
			const result = screen.queryByRole("option", { name: /^Show every/ });

			expect(result).toBe(expectedResult);
		},
	);

	it("should offer no entry for the table when no company is active", async () => {
		const user = userEvent.setup();
		render(<StockScreener />, { screenerSource: noActiveCompanySource });
		await screen.findByText(/still files with the SEC/);

		const expectedResult = null;

		await user.type(screen.getByRole("combobox", { name: /^Search/ }), "msft");
		await screen.findByRole("option", { name: /MICROSOFT/ });
		const result = screen.queryByRole("option", { name: /^Show every/ });

		expect(result).toBe(expectedResult);
	});

	it("should move focus to the first filter button when the reader clears all filters", async () => {
		const user = userEvent.setup();
		render(<StockScreener />);

		const expectedResult = "Revenue";

		await screen.findByText(/of \d+ companies/);
		await limitTable(user, "msft");
		await user.click(screen.getByRole("button", { name: "Clear all filters" }));
		const result = document.activeElement?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should drop the search when its filter chip is removed", async () => {
		const user = userEvent.setup();
		render(<StockScreener />);

		const expectedResult = "6 of 6 companies";

		await screen.findByText(/of \d+ companies/);
		await limitTable(user, "msft");
		await user.click(
			screen.getByRole("button", { name: "Remove Search filter" }),
		);
		const result = await resultCount();

		expect(result).toBe(expectedResult);
	});

	it("should keep focus on the page when the last filter chip is removed from the keyboard", async () => {
		const user = userEvent.setup();
		render(<StockScreener />);
		await screen.findByText(/of \d+ companies/);
		await limitTable(user, "msft");
		screen.getByRole("button", { name: "Remove Search filter" }).focus();

		const expectedResult = false;

		await user.keyboard("{Enter}");
		const result = document.activeElement === document.body;

		expect(result).toBe(expectedResult);
	});

	it("should show the first name of the alphabet first when the file loads", async () => {
		render(<StockScreener />);

		const expectedResult = "ALPHABET INC.";

		await screen.findByText(/of \d+ companies/);
		const [, body] = within(screen.getByRole("table")).getAllByRole("rowgroup");
		const result = within(body)
			.getAllByRole("button")[0]
			.querySelector("span")?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should sort the revenue column descending when its header is clicked once", async () => {
		const user = userEvent.setup();
		render(<StockScreener />);
		await screen.findByText(/of \d+ companies/);
		const header = within(screen.getByRole("table")).getByRole("button", {
			name: "Revenue",
		});

		const expectedResult = "descending";

		await user.click(header);
		const result = header.closest("th")?.getAttribute("aria-sort");

		expect(result).toBe(expectedResult);
	});

	it("should open the company preview on the selected row when a row is selected", async () => {
		const user = userEvent.setup();
		render(<StockScreener />);

		const expectedResult = "MICROSOFT CORP";

		await selectRow(user, /^MICROSOFT CORP/);
		const result = (await screen.findByRole("dialog")).querySelector(
			"h2",
		)?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should ask the company source by the ticker of the selected row when the row carries a CIK", async () => {
		const user = userEvent.setup();
		const asked: string[] = [];
		const files = alwaysLoadedCompanySource();
		const companySource: CompanySource = {
			load: (ticker) => {
				asked.push(ticker.value);
				return files.load(ticker);
			},
		};
		render(<StockScreener />, { companySource });

		const expectedResult = ["MSFT"];

		await selectRow(user, /^MICROSOFT CORP/);
		await screen.findByRole("link", { name: "Open company page" });
		const result = asked;

		expect(result).toEqual(expectedResult);
	});

	it("should show the company page as unavailable when the company has no page", async () => {
		const user = userEvent.setup();
		render(<StockScreener />, {
			companySource: alwaysMissingCompanySource(),
		});

		const expectedResult = "Company page coming soon";

		await selectRow(user, /^APPLE INC\./);
		const result = (await screen.findByText("Company page coming soon"))
			.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should navigate to the company page when the preview link is followed", async () => {
		const user = userEvent.setup();
		render(
			<Routes>
				<Route path="/" element={<StockScreener />} />
				<Route
					path="/companies/:symbol"
					element={<div>Company detail page</div>}
				/>
			</Routes>,
		);

		const expectedResult = true;

		await selectRow(user, /^APPLE INC\./);
		await user.click(
			await screen.findByRole("link", { name: "Open company page" }),
		);
		const result = screen.queryByText("Company detail page") !== null;

		expect(result).toBe(expectedResult);
	});

	it("should show the first page of rows when the file holds more", async () => {
		render(<StockScreener pageSize={PAGE} />, {
			screenerSource: manyCompaniesSource,
		});

		const expectedResult = PAGE;

		await screen.findByText(/of \d+ companies/);
		const result = tableRowCount();

		expect(result).toBe(expectedResult);
	});

	it("should show the remaining rows when the reader presses Show more", async () => {
		const user = userEvent.setup();
		render(<StockScreener pageSize={PAGE} />, {
			screenerSource: manyCompaniesSource,
		});

		const expectedResult = 15;

		await user.click(
			await screen.findByRole("button", { name: "Show 5 more" }),
		);
		const result = tableRowCount();

		expect(result).toBe(expectedResult);
	});

	it("should count the search and the switch on the Filters button when both are in force", async () => {
		const user = userEvent.setup();
		render(<StockScreener />, { screenerSource: stoppedFilerSource });

		const expectedResult = "Filters2";

		await resultCount();
		await user.click(await openStoppedFilerSwitch(user));
		await user.keyboard("{Escape}");
		await limitTable(user, "inc");
		const result = screen.getByRole("button", { name: /^Filters/ }).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should sort the table too when the reader presses a head of the list", async () => {
		const user = userEvent.setup();
		render(<StockScreener />);

		const expectedResult = "descending";

		await screen.findByText(/of \d+ companies/);
		await user.click(
			// Both layouts render in jsdom, and the list stands after the table.
			screen
				.getAllByRole("button", { name: "Op. margin, Operating margin" })
				.filter((button) => button.closest("table") === null)[0],
		);
		const result = within(screen.getByRole("table"))
			.getByRole("button", { name: /^Op\. margin/ })
			.closest("th")
			?.getAttribute("aria-sort");

		expect(result).toBe(expectedResult);
	});

	it("should open the company preview when the reader taps an entry of the list", async () => {
		const user = userEvent.setup();
		render(<StockScreener />);

		const expectedResult = "ALPHABET INC.";

		const list = await screen.findByRole("list", { name: "Companies" });
		await user.click(
			within(list).getByRole("button", { name: /^ALPHABET INC\./ }),
		);
		const result = (await screen.findByRole("dialog")).querySelector(
			"h2",
		)?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should open the preview with the CIK only when the reader clicks a figure in the row of a company without a ticker", async () => {
		const user = userEvent.setup();
		const screenerSource: ScreenerSource = {
			load: async () => ({
				asOf: "2026-12-04",
				rows: [
					makeScreenerRow({
						cik: "0000000007",
						ticker: null,
						name: "UNTRADED HOLDINGS",
						latestQuarterEnd: null,
						revenueTtm: 5_000_000,
					}),
				],
			}),
		};
		render(<StockScreener />, { screenerSource });

		const expectedResult = "CIK 0000000007";

		const table = await screen.findByRole("table");
		const company = await within(table).findByRole("button", {
			name: /^UNTRADED HOLDINGS/,
		});
		const row = company.closest("tr") ?? table;
		await user.click(within(row).getByText("5.0M"));
		const dialog = await screen.findByRole("dialog");
		const result = within(dialog).getByText(/CIK/).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should show the first page of entries when the file holds more", async () => {
		render(<StockScreener pageSize={PAGE} />, {
			screenerSource: manyCompaniesSource,
		});

		const expectedResult = PAGE;

		const result = await entryCount();

		expect(result).toBe(expectedResult);
	});

	it("should show a hidden column again when the reader sorts the list by it", async () => {
		const user = userEvent.setup();
		render(<StockScreener />);

		const expectedResult = "descending";

		await user.click(await screen.findByRole("button", { name: "Columns" }));
		await user.click(
			await screen.findByRole("menuitemcheckbox", { name: "Operating margin" }),
		);
		await user.keyboard("{Escape}");
		// The table has no such head now, so this button is the one of the list.
		await user.click(
			screen.getByRole("button", { name: "Op. margin, Operating margin" }),
		);
		const result = within(screen.getByRole("table"))
			.getByRole("button", { name: /^Op\. margin/ })
			.closest("th")
			?.getAttribute("aria-sort");

		expect(result).toBe(expectedResult);
	});

	it("should show one page of rows again when the sort returns to an earlier choice after Show more", async () => {
		const user = userEvent.setup();
		render(<StockScreener pageSize={PAGE} />, {
			screenerSource: manyCompaniesSource,
		});
		const sortBy = (name: string) =>
			user.click(
				within(screen.getByRole("table")).getByRole("button", { name }),
			);

		const expectedResult = PAGE;

		await screen.findByRole("button", { name: "Show 5 more" });
		await sortBy("Revenue");
		await user.click(screen.getByRole("button", { name: "Show 5 more" }));
		await sortBy("Net debt");
		await sortBy("Revenue");
		const result = tableRowCount();

		expect(result).toBe(expectedResult);
	});

	it("should move focus to the first new row when the reader presses Show more", async () => {
		const user = userEvent.setup();
		render(<StockScreener pageSize={PAGE} />, {
			screenerSource: manyCompaniesSource,
		});

		const expectedResult = "Company 11";

		await user.click(
			await screen.findByRole("button", { name: "Show 5 more" }),
		);
		const result = document.activeElement?.firstElementChild?.textContent;

		expect(result).toBe(expectedResult);
	});

	describe("with a saved screen in the router state", () => {
		/** Follows a link to the saved screen that `settings` describes. */
		const openScreen = async (
			settings: unknown,
			screenerSource?: ScreenerSource,
		) => {
			render(<StockScreener />, {
				screenerSource,
				initialEntries: [
					{ pathname: "/screener", state: { screen: settings } },
				],
			});
			return resultCount();
		};

		it("should count the companies of the screen when it holds filters", async () => {
			const expectedResult = "5 of 6 companies";

			const result = await openScreen(fakeScreenSettings);

			expect(result).toBe(expectedResult);
		});

		it("should sort by the figure of the screen when it holds a sort", async () => {
			await openScreen(fakeScreenSettings);

			const expectedResult = "descending";

			const result = screen
				.getByRole("columnheader", { name: /Net margin/ })
				.getAttribute("aria-sort");

			expect(result).toBe(expectedResult);
		});

		it.each([
			["the columns of the screen", ["revenueTtm", "netMarginTtm"]],
			["the figure that sorts too", ["revenueTtm"]],
		])("should show %s when it holds %j", async (_, columns) => {
			await openScreen({ ...fakeScreenSettings, columns });

			const expectedResult = 3;

			const result = screen.getAllByRole("columnheader").length;

			expect(result).toBe(expectedResult);
		});

		it("should count the companies that stopped filing when the screen includes them", async () => {
			const expectedResult = "3 of 3 companies";

			const result = await openScreen(
				{
					...fakeScreenSettings,
					filters: { search: "", ranges: {} },
					includeStoppedFilers: true,
				},
				stoppedFilerSource,
			);

			expect(result).toBe(expectedResult);
		});

		it("should count every company when the settings are unreadable", async () => {
			const expectedResult = "6 of 6 companies";

			const result = await openScreen({ filters: "unknown" });

			expect(result).toBe(expectedResult);
		});

		it.each([
			["the second screen", "Second", "1 of 6 companies"],
			["every company", "Plain", "6 of 6 companies"],
		])(
			"should show %s when the link %s follows the first screen",
			async (_, link, count) => {
				const user = userEvent.setup();
				render(<ScreenerWithLinks />, {
					initialEntries: [
						{ pathname: "/screener", state: { screen: fakeScreenSettings } },
					],
				});
				await resultCount();

				const expectedResult = count;

				await user.click(screen.getByRole("link", { name: link }));
				const result = await resultCount();

				expect(result).toBe(expectedResult);
			},
		);
	});

	it("should keep the filters when a plain link leads to the screener again", async () => {
		const user = userEvent.setup();
		render(<ScreenerWithLinks />);
		await resultCount();
		await limitTable(user, "alphabet");

		const expectedResult = "1 of 6 companies";

		await user.click(screen.getByRole("link", { name: "Plain" }));
		const result = await resultCount();

		expect(result).toBe(expectedResult);
	});

	it("should show the companies that the list counted when the reader opens a saved screen", async () => {
		const user = userEvent.setup();
		render(
			<Routes>
				<Route
					path="/"
					element={
						<SavedScreensList
							screens={[fakeSavedScreen]}
							rows={GOLD_SCREENER_ROWS}
							removing={new Set()}
							onRename={() => {}}
							onDelete={() => {}}
						/>
					}
				/>
				<Route path="/screener" element={<StockScreener />} />
			</Routes>,
		);

		const counted = screen.getByText("companies").parentElement?.textContent;
		const expectedResult = counted?.replace(" ", " of 6 ");

		await user.click(screen.getByRole("link", { name: fakeSavedScreen.name }));
		const result = await resultCount();

		expect(result).toBe(expectedResult);
	});
});
