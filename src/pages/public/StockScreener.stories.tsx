import { useState } from "react";

import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes } from "react-router";
import {
	expect,
	fireEvent,
	screen,
	userEvent,
	waitFor,
	within,
} from "storybook/test";

import { CompanySourceProvider } from "@/contexts/CompanySourceContext";
import { ScreenerSourceProvider } from "@/contexts/ScreenerSourceContext";
import type { ScreenerSource } from "@/lib/screener/source";
import { commaToDigitWidth } from "@/test/commaWidth";
import {
	alwaysLoadedCompanyListSource,
	alwaysLoadedCompanySource,
} from "@/test/fixtures/company/always-loaded";
import { fakeScreenSettings } from "@/test/fixtures/savedItems/settings";
import { alwaysEmptyScreenerSource } from "@/test/fixtures/screener/always-empty";
import { alwaysFailingScreenerSource } from "@/test/fixtures/screener/always-failing";
import { alwaysLoadedScreenerSource } from "@/test/fixtures/screener/always-loaded";
import {
	GOLD_SCREENER_ROWS,
	OTHER_CURRENCY_SCREENER_ROWS,
	STOPPED_FILER_SCREENER_ROW,
	makeScreenerRow,
} from "@/test/fixtures/screener/screener-rows";

import StockScreener, { type StockScreenerProps } from "./StockScreener";

const companySource = alwaysLoadedCompanySource();
const companyListSource = alwaysLoadedCompanyListSource();

/** A source that never answers, so the page stays in its loading state. */
const neverAnsweringSource: ScreenerSource = {
	load: () => new Promise(() => {}),
};

/**
 * A source that serves 40 made-up companies, more than one step of the list.
 * The first company by name is about 10th by net debt.
 */
const manyCompaniesSource: ScreenerSource = {
	load: async () => ({
		asOf: "2026-12-04",
		rows: Array.from({ length: 40 }, (_, index) =>
			makeScreenerRow({
				cik: String(index + 1).padStart(10, "0"),
				ticker: `C${index + 1}`,
				name: `Company ${index + 1}`,
				revenueTtm: (index + 1) * 1_000_000,
				netDebt: ((40 - index + 30) % 40) * 1_000_000,
			}),
		),
	}),
};

/** A source with as many active companies as the live file. Each one has more cash than debt. */
const fullSizeSource: ScreenerSource = {
	load: async () => ({
		asOf: "2026-12-04",
		rows: Array.from({ length: 6140 }, (_, index) =>
			makeScreenerRow({
				cik: String(index + 1).padStart(10, "0"),
				name: `Company ${index + 1}`,
				netDebt: -1,
			}),
		),
	}),
};

/** A source that serves the six gold companies and one company that stopped filing. */
const stoppedFilerSource: ScreenerSource = {
	load: async () => ({
		asOf: "2026-12-04",
		rows: [...GOLD_SCREENER_ROWS, STOPPED_FILER_SCREENER_ROW],
	}),
};

/** A source that serves the six gold companies, two companies in EUR, and one in CNY. */
const mixedCurrencySource: ScreenerSource = {
	load: async () => ({
		asOf: "2026-12-04",
		rows: [...OTHER_CURRENCY_SCREENER_ROWS, ...GOLD_SCREENER_ROWS],
	}),
};

/** A source whose only company stopped filing. */
const noActiveCompanySource: ScreenerSource = {
	load: async () => ({
		asOf: "2026-12-04",
		rows: [STOPPED_FILER_SCREENER_ROW],
	}),
};

/** Types `text` into the search and picks its last entry, which limits the table. */
async function limitTable(canvas: ReturnType<typeof within>, text: string) {
	await userEvent.type(canvas.getByRole("combobox", { name: /^Search/ }), text);
	await userEvent.click(
		await canvas.findByRole("option", { name: /^Show every name with/ }),
	);
}

/** The name and the place of the company in the open preview, such as `NVIDIA CORP, 6 of 6`. */
function placeInPreview(page: ReturnType<typeof within>) {
	return page.getByRole("dialog").querySelector('[aria-live="polite"]')
		?.textContent;
}

/** The number of companies in `layout`: one button each opens the preview. */
function rowButtonCount(layout: HTMLElement): number {
	return layout.querySelectorAll(
		':is(tbody, ul) button[aria-haspopup="dialog"]',
	).length;
}

/**
 * The screener page on the six gold fixture companies. "The Screener" is the
 * page's one serif title, above the search bar. The line below the results
 * names the date of the data.
 * Below 768 px, the table becomes a list with four figures per company.
 *
 * Each story sets the screener source in its `parameters`, and `openedScreen`
 * opens a saved screen. The decorator
 * mirrors `Layout` (a full-height flex column), a router backs the company
 * links, and the six gold company files decide which preview links to a
 * company page.
 */
const meta: Meta<typeof StockScreener> = {
	title: "Pages/StockScreener",
	component: StockScreener,
	tags: ["autodocs"],
	parameters: {
		layout: "fullscreen",
		screenerSource: alwaysLoadedScreenerSource(),
	},
	decorators: [
		(Story, { parameters }) => (
			<ScreenerSourceProvider source={parameters.screenerSource}>
				<CompanySourceProvider source={companySource} list={companyListSource}>
					<MemoryRouter
						initialEntries={[
							{
								pathname: "/",
								state: { screen: parameters.openedScreen },
							},
						]}
					>
						<div className="min-h-screen flex flex-col">
							<Story />
						</div>
					</MemoryRouter>
				</CompanySourceProvider>
			</ScreenerSourceProvider>
		),
	],
};

export default meta;
type Story = StoryObj<typeof StockScreener>;

/**
 * The loaded file with no filter applied. The line below the table names the
 * date of the data. No company of the file stopped filing, so the row has no menu "More".
 */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "6 of 6 companies";

		const result = (await canvas.findByText(/of \d+ companies/)).parentElement
			?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * The reader turns on "Include companies that stopped filing" in the menu
 * "More". The count covers all seven companies, and the button says so.
 */
export const StoppedFilersIncluded: Story = {
	parameters: { screenerSource: stoppedFilerSource },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = "7 of 7 companies";

		await canvas.findByText(/of \d+ companies/);
		await userEvent.click(canvas.getByRole("button", { name: "More" }));
		await userEvent.click(
			await page.findByRole("switch", {
				name: "Include companies that stopped filing",
			}),
		);
		const result = (await canvas.findByText(/of 7 companies/)).parentElement
			?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * A sort by revenue with companies in EUR and CNY. They come after the companies
 * in US dollars, although their numbers are larger, and the line under the count
 * says why.
 */
export const SortsOtherCurrenciesLast: Story = {
	parameters: { screenerSource: mixedCurrencySource },
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const table = canvas.getByRole("table");

		const expectedResult = ["EXCNY", "EXEUB", "EXEUR"];

		await canvas.findByText(/of \d+ companies/);
		await userEvent.click(
			within(table).getByRole("button", { name: "Revenue" }),
		);
		const result = [...table.querySelectorAll("tbody tr")]
			.slice(-3)
			.map((row) => row.textContent?.match(/EX[A-Z]{3}/)?.[0]);

		await expect(result).toEqual(expectedResult);
	},
};

/** A filter on revenue leaves out the companies in EUR and CNY, and the line under the count says how many. */
export const FiltersAmountsInDollarsOnly: Story = {
	parameters: {
		screenerSource: mixedCurrencySource,
		openedScreen: {
			...fakeScreenSettings,
			filters: {
				search: "",
				ranges: { revenueTtm: { min: 1e9, max: null } },
			},
		},
	},
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** No company in the file is active. One line says so, and the menu "More" stays in reach. */
export const NoActiveCompany: Story = {
	parameters: { screenerSource: noActiveCompanySource },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "None of these companies still files with the SEC.";

		const result = (await canvas.findByText(/still files with the SEC/))
			.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** The file has not loaded yet. The table shows the brand loader under its headers. */
export const Loading: Story = {
	parameters: { screenerSource: neverAnsweringSource },
};

/** The file did not load. One line and a "Try again" button replace the results. */
export const Failed: Story = {
	parameters: { screenerSource: alwaysFailingScreenerSource() },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = {
			line: "The screener data did not load.",
			table: null,
		};

		const result = {
			line: (await canvas.findByText("The screener data did not load."))
				.textContent,
			table: canvas.queryByRole("table"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The file lists no company. One line says so, and no table shows. */
export const Empty: Story = {
	parameters: { screenerSource: alwaysEmptyScreenerSource() },
};

/** A search that matches no company. The results say so plainly. */
export const NoMatches: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "0 of 6 companies";

		await canvas.findByText(/of \d+ companies/);
		await limitTable(canvas, "ZZZZ");
		const result =
			canvas.getByText(/of \d+ companies/).parentElement?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * The reader sets a filter in its menu. The count follows, and "Clear all
 * filters" brings every company back.
 */
export const SetsAndClearsAFilter: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = {
			filtered: "2 of 6 companies",
			cleared: "6 of 6 companies",
		};

		await canvas.findByText(/of \d+ companies/);
		await userEvent.click(
			canvas.getByRole("button", { name: "Operating margin" }),
		);
		const menu = within(await page.findByRole("dialog"));
		await userEvent.type(menu.getByLabelText("From"), "40%{Enter}");
		const filtered =
			canvas.getByText(/of \d+ companies/).parentElement?.textContent;
		await userEvent.click(
			await canvas.findByRole("button", { name: "Clear all filters" }),
		);
		const cleared =
			canvas.getByText(/of \d+ companies/).parentElement?.textContent;
		const result = { filtered, cleared };

		await expect(result).toEqual(expectedResult);
	},
};

/** The companies of `manyCompaniesSource` and one that stopped filing, 400 ms after the request. */
function slowSource(): ScreenerSource {
	return {
		load: async () => {
			const snapshot = await manyCompaniesSource.load();
			await new Promise((resolve) => setTimeout(resolve, 400));
			return {
				...snapshot,
				rows: [...snapshot.rows, STOPPED_FILER_SCREENER_ROW],
			};
		},
	};
}

/** The page over `slowSource`, with one source for the life of the story. */
function SlowScreener(args: StockScreenerProps) {
	const [source] = useState(slowSource);
	return (
		<ScreenerSourceProvider source={source}>
			<StockScreener {...args} />
		</ScreenerSourceProvider>
	);
}

/**
 * The file arrives while the reader looks at the page. The table stays where
 * it is, because the line of the count keeps its height.
 */
export const HoldsStillWhenTheFileArrives: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	render: (args) => <SlowScreener {...args} />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const table = canvas.getByRole("table");
		const top = () => Math.round(table.getBoundingClientRect().top);
		const busy = table.getAttribute("aria-busy");
		const topBefore = top();

		const expectedResult = { busy: "true", moved: 0 };

		await canvas.findByRole("button", { name: "Show 15 more" });
		const result = { busy, moved: top() - topBefore };

		await expect(result).toEqual(expectedResult);
	},
};

/** Below 768 px, the heads of the list keep their place when the companies arrive. */
export const MobileHoldsStillWhenTheFileArrives: Story = {
	globals: { viewport: { value: "mobile2", isRotated: false } },
	render: (args) => <SlowScreener {...args} />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const top = () =>
			Math.round(
				canvas
					.getByRole("button", { name: "Company, A to Z" })
					.getBoundingClientRect().top,
			);
		const topBefore = top();

		const expectedResult = 0;

		await canvas.findByRole("list", { name: "Companies" });
		const result = top() - topBefore;

		await expect(result).toBe(expectedResult);
	},
};

/** At 640 px, the heads of the list keep their place when the companies arrive. */
export const WidePhoneHoldsStillWhenTheFileArrives: Story = {
	...MobileHoldsStillWhenTheFileArrives,
	globals: { viewport: { value: "widePhone", isRotated: false } },
	parameters: {
		viewport: {
			options: {
				widePhone: {
					name: "Wide phone",
					styles: { width: "640px", height: "900px" },
				},
			},
		},
	},
};

/** A phone width: the results are a list under heads that sort. */
export const Mobile: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		// The table hides below 768 px, so an accessible query finds only the
		// list. The `Tablet` story asserts the other half.
		const expectedResult = { table: null, first: "NVIDIA CORP" };

		const list = await canvas.findByRole("list", { name: "Companies" });
		await userEvent.click(
			// The filter row holds a button of the same name.
			canvas
				.getAllByRole("button", { name: "Revenue growth" })
				.filter((button) => button.textContent === "Growth")[0],
		);
		const result = {
			table: canvas.queryByRole("table"),
			first:
				within(list).getAllByRole("button")[0].firstElementChild?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The reader sets a filter in the sheet. The button counts it, and its figure leads the list. */
export const MobileFilterSheet: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = { button: "Filters1", first: "Net debt" };

		await canvas.findByRole("list", { name: "Companies" });
		const open = canvas.getByRole("button", { name: "Filters" });
		await userEvent.click(open);
		const sheet = await page.findByRole("dialog", { name: "Filters" });
		await userEvent.click(
			within(sheet).getByRole("button", { name: /^Net debt/ }),
		);
		const range = await page.findByRole("dialog", { name: "Net debt" });
		await userEvent.type(
			within(range).getByRole("textbox", { name: "To" }),
			"0{Enter}",
		);
		await userEvent.click(within(sheet).getByRole("button", { name: /^Show/ }));
		await waitFor(() => {
			if (sheet.isConnected) throw new Error("still open");
		});
		// The filter brings its figure to the front of the list.
		const heads = canvasElement.querySelectorAll(
			'[data-slot="screener-list"] button:not([aria-haspopup])',
		);
		const result = {
			button: open.textContent,
			first: heads[1].textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The comma of a long count is narrower than a digit, so it does not split the number. */
export const LongCountWithANarrowComma: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	parameters: { screenerSource: fullSizeSource },
	play: async ({ canvasElement }) => {
		const count = await within(canvasElement).findByText(/^\d,\d{3}$/);
		await document.fonts.ready;

		const expectedResult = 0.5;

		const result = commaToDigitWidth(count);

		await expect(result).toBeLessThan(expectedResult);
	},
};

/** The narrowest phone with a count as long as that of the live file. The page is no wider than the screen. */
export const NarrowPhoneWithALongCount: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	parameters: { screenerSource: fullSizeSource },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);
		const root = canvasElement.ownerDocument.documentElement;

		const expectedResult = { button: "Filters1", overflow: 0 };

		await canvas.findByRole("list", { name: "Companies" });
		await userEvent.click(canvas.getByRole("button", { name: "Net debt" }));
		const menu = await page.findByRole("dialog", { name: "Net debt" });
		await userEvent.type(
			within(menu).getByRole("textbox", { name: "To" }),
			"0{Enter}",
		);
		await waitFor(() => {
			if (menu.isConnected) throw new Error("still open");
		});
		const result = {
			button: canvas.getByRole("button", { name: /^Filters/ }).textContent,
			overflow: root.scrollWidth - root.clientWidth,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** No company is active. "Clear all" in the sheet closes it, and the focus moves to "More", the last button left. */
export const MobileClearAllWithoutAnActiveCompany: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	parameters: { screenerSource: noActiveCompanySource },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = "More";

		await userEvent.click(await canvas.findByRole("button", { name: "More" }));
		await userEvent.click(await page.findByRole("switch"));
		await userEvent.keyboard("{Escape}");
		await userEvent.click(
			await canvas.findByRole("button", { name: /^Filters/ }),
		);
		const sheet = await page.findByRole("dialog", { name: "Filters" });
		await userEvent.click(
			within(sheet).getByRole("button", { name: "Clear all" }),
		);
		const { ownerDocument } = canvasElement;
		// The sheet closes with a motion, which takes longer on a busy machine.
		await waitFor(
			() => {
				if (
					ownerDocument.activeElement === ownerDocument.body ||
					sheet.isConnected
				)
					throw new Error("the focus has not moved yet");
			},
			{ timeout: 5000 },
		);
		const result = ownerDocument.activeElement?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** A phone width while the file loads: the brand loader stands below the heads. */
export const MobileLoading: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	parameters: { screenerSource: neverAnsweringSource },
	play: async ({ canvasElement }) => {
		const expectedResult = 1;

		const result = canvasElement.querySelectorAll(
			'[data-slot="screener-list"][aria-busy="true"] [data-slot="brand-loader"]',
		).length;

		await expect(result).toBe(expectedResult);
	},
};

/** A tablet width: the table replaces the list. */
export const Tablet: Story = {
	globals: { viewport: { value: "tablet", isRotated: false } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		// From 768 px the table replaces the list. This is the positive
		// half of the guard in `Mobile`, so a page without a table fails here.
		const expectedResult = { table: true, list: null };

		await canvas.findByText(/of \d+ companies/);
		const result = {
			table: canvas.queryByRole("table") !== null,
			list: canvas.queryByRole("list", { name: "Companies" }),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The search opens the page of a company, as on the home page. */
export const SearchOpensACompany: Story = {
	render: (args) => (
		<Routes>
			<Route path="/" element={<StockScreener {...args} />} />
			<Route path="/companies/NVDA" element={<p>The page of NVIDIA</p>} />
		</Routes>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "The page of NVIDIA";

		await userEvent.type(
			canvas.getByRole("combobox", { name: /^Search/ }),
			"nvda",
		);
		await userEvent.click(
			await canvas.findByRole("option", { name: /NVIDIA/ }),
		);
		const result = (await canvas.findByText(/^The page of/)).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * The main flow: limit the table to a name, then select a company. The count
 * follows, and the preview opens on the selected company.
 */
export const SearchAndPreview: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = {
			afterSearch: "1 of 6 companies",
			preview: "NVIDIA CORP",
		};

		await canvas.findByText(/of \d+ companies/);
		await limitTable(canvas, "nvda");
		const afterSearch =
			canvas.getByText(/of \d+ companies/).parentElement?.textContent;
		await userEvent.click(canvas.getByRole("button", { name: /^NVIDIA CORP/ }));
		const dialog = await page.findByRole("dialog");
		const result = {
			afterSearch,
			preview: dialog.querySelector("h2")?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * The reader steps through the results in the preview. The focus starts on
 * "Next company", so Enter walks down the results. The steps follow the
 * order of the table, and the last company leads to the first one.
 */
export const StepsThroughTheResults: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);
		const title = () =>
			page.getByRole("dialog").querySelector("h2")?.textContent;

		const expectedResult = ["NVIDIA CORP", "ALPHABET INC.", "NVIDIA CORP"];

		await canvas.findByText(/of \d+ companies/);
		await userEvent.click(
			canvas.getByRole("button", { name: /^MICROSOFT CORP/ }),
		);
		const next = await page.findByRole("button", { name: "Next company" });
		await waitFor(() => {
			if (document.activeElement !== next) throw new Error("focus");
		});
		await userEvent.keyboard("{Enter}");
		const result = [title()];
		await userEvent.keyboard("{Enter}");
		result.push(title());
		await userEvent.click(
			page.getByRole("button", { name: "Previous company" }),
		);
		result.push(title());

		await expect(result).toEqual(expectedResult);
	},
};

/** The steps also reach the results below "Show more": the first company leads back to the 40th. */
export const StepsPastTheFirstPage: Story = {
	parameters: { screenerSource: manyCompaniesSource },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = "Company 40, 40 of 40";

		await canvas.findByText(/of \d+ companies/);
		const [first] = canvas.getAllByRole("button", { name: /^Company 1\b/ });
		await userEvent.click(first);
		await userEvent.click(
			await page.findByRole("button", { name: "Previous company" }),
		);
		const result = placeInPreview(page);

		await expect(result).toBe(expectedResult);
	},
};

/** The place counts only the companies that match the filters. */
export const StepsThroughTheMatchesOnly: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = "NVIDIA CORP, 1 of 1";

		await canvas.findByText(/of \d+ companies/);
		await limitTable(canvas, "nvda");
		await userEvent.click(canvas.getByRole("button", { name: /^NVIDIA CORP/ }));
		await page.findByRole("dialog");
		const result = placeInPreview(page);

		await expect(result).toBe(expectedResult);
	},
};

/**
 * A file with 40 companies. The list shows 25 of them and a "Show 15 more"
 * button. A press shows the other 15, the button leaves, and focus moves to
 * the first new row, the 26th name of the alphabet.
 */
export const ShowMore: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	parameters: { screenerSource: manyCompaniesSource },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = { rows: 40, button: null, focus: "Company 26" };

		await userEvent.click(
			await canvas.findByRole("button", { name: "Show 15 more" }),
		);
		const result = {
			rows: rowButtonCount(canvas.getByRole("table")),
			button: canvas.queryByRole("button", { name: /^Show \d+ more$/ }),
			focus:
				canvasElement.ownerDocument.activeElement?.firstElementChild
					?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: on a desktop, the title starts 36 px from the edge, as on the Side by Side page. */
export const KeepsTheWidePageMargin: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async ({ canvasElement }) => {
		const expectedResult = 36;

		const title = await within(canvasElement).findByRole("heading", {
			level: 1,
		});
		const result = Math.round(
			title.getBoundingClientRect().left -
				canvasElement.getBoundingClientRect().left,
		);

		await expect(result).toBe(expectedResult);
	},
};

/**
 * A long list on a desktop, scrolled down. The header with the medians stays
 * at the top of the window.
 */
export const HeaderStaysInView: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	parameters: { screenerSource: manyCompaniesSource },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const view = canvasElement.ownerDocument.defaultView as Window;

		const expectedResult = { scrolled: true, top: 0 };

		await canvas.findByRole("button", { name: "Show 15 more" });
		view.scrollTo({ top: 400, behavior: "instant" });
		const result = {
			scrolled: view.scrollY > 0,
			top: Math.round(
				canvas
					.getByRole("columnheader", { name: "Company" })
					.getBoundingClientRect().top,
			),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** On a phone, the heads of the figures stay in view while the page scrolls. */
export const MobileHeadsStayInView: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	parameters: { screenerSource: manyCompaniesSource },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const view = canvasElement.ownerDocument.defaultView as Window;

		const expectedResult = { scrolled: true, top: 0 };

		await canvas.findByRole("button", { name: "Show 15 more" });
		view.scrollTo({ top: 1200, behavior: "instant" });
		const result = {
			scrolled: view.scrollY > 0,
			top: Math.round(
				canvas
					.getByRole("button", { name: "Op. margin, Operating margin" })
					.getBoundingClientRect().top,
			),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * A company under the sticky header takes the focus. The page scrolls until
 * the header no longer covers it (WCAG 2.4.11, Focus Not Obscured).
 */
export const FocusClearsTheHeader: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	parameters: { screenerSource: manyCompaniesSource },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const view = canvasElement.ownerDocument.defaultView as Window;

		const expectedResult = true;

		await canvas.findByRole("button", { name: "Show 15 more" });
		const [header, body] = canvas.getAllByRole("rowgroup");
		view.scrollTo({ top: 400, behavior: "instant" });
		const covered = within(body)
			.getAllByRole("button")
			.find((button) => button.getBoundingClientRect().top > 0);
		covered?.focus();
		const result =
			(covered?.getBoundingClientRect().top ?? 0) >=
			header.getBoundingClientRect().bottom;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * A sort from far down the list goes back to the first row of the new order.
 * The companies that lead by name sit about 10 rows lower by net debt, and the
 * page does not follow them.
 */
export const SortGoesBackToTheTop: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	parameters: { screenerSource: manyCompaniesSource },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const view = canvasElement.ownerDocument.defaultView as Window;

		const expectedResult = 0;

		await canvas.findByRole("button", { name: "Show 15 more" });
		view.scrollTo({ top: 400, behavior: "instant" });
		await userEvent.click(
			within(canvas.getByRole("table")).getByRole("button", {
				name: "Net debt",
			}),
		);
		// Scroll anchoring can move the page in a later frame, so the check waits for it.
		await new Promise((resolve) => setTimeout(resolve, 200));
		// `abs`, because a fraction of a pixel above the edge rounds to -0.
		const result = Math.abs(
			Math.round(canvas.getByRole("table").getBoundingClientRect().top),
		);

		await expect(result).toBe(expectedResult);
	},
};

/**
 * A drag across the bars of a column, from far down the list. The filter row
 * shows the same range, and the page goes back to the first result.
 */
export const DragInAHeadFilters: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	parameters: { screenerSource: manyCompaniesSource },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const view = canvasElement.ownerDocument.defaultView as Window;

		const expectedResult = { filter: "Net debt≤ 30B", top: 0 };

		await canvas.findByRole("button", { name: "Show 15 more" });
		view.scrollTo({ top: 400, behavior: "instant" });
		const bars = canvas.getByRole("img", { name: /^Distribution of Net debt/ });
		const { right, top } = bars.getBoundingClientRect();
		const at = (fromEnd: number) => ({
			pointerId: 1,
			clientX: right - fromEnd,
			clientY: top + 10,
		});
		fireEvent.pointerDown(bars, at(0));
		fireEvent.pointerMove(bars, at(5));
		fireEvent.pointerUp(bars, at(5));
		// Scroll anchoring can move the page in a later frame, so the check waits for it.
		await new Promise((resolve) => setTimeout(resolve, 200));
		const result = {
			filter: within(canvas.getByRole("group", { name: "Filters" })).getByRole(
				"button",
				{ name: /^Net debt/ },
			).textContent,
			top: Math.abs(
				Math.round(canvas.getByRole("table").getBoundingClientRect().top),
			),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * `ShowMore` at a phone width. The table hides, so after the press focus moves
 * to the first new entry.
 */
export const MobileShowMore: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	parameters: { screenerSource: manyCompaniesSource },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = { entries: 40, button: null, focus: "Company 26" };

		await userEvent.click(
			await canvas.findByRole("button", { name: "Show 15 more" }),
		);
		const result = {
			entries: rowButtonCount(canvas.getByRole("list", { name: "Companies" })),
			button: canvas.queryByRole("button", { name: /^Show \d+ more$/ }),
			focus:
				canvasElement.ownerDocument.activeElement?.firstElementChild
					?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The heads of the number columns, in the order of the table. */
function numberHeads(canvasElement: HTMLElement): (string | null)[] {
	return within(canvasElement)
		.getAllByRole("columnheader")
		.slice(1)
		.map((head) => head.querySelector("button")?.textContent ?? null);
}

/** The reader opens a saved screen. Its two filters, its sort, and its three columns are in force. */
export const OpensASavedScreen: Story = {
	parameters: { openedScreen: fakeScreenSettings },
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			count: "5 of 6 companies",
			heads: ["Revenue", "Growth", "Net margin"],
			sort: "descending",
		};

		const canvas = within(canvasElement);
		const count = await canvas.findByText(/of \d+ companies/);
		const result = {
			count: count.parentElement?.textContent,
			heads: numberHeads(canvasElement),
			sort: canvas
				.getByRole("columnheader", { name: /^Net margin/ })
				.getAttribute("aria-sort"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** At 1280 px, the reader turns "Net income" on. The column joins the table and scrolls into view, and the menu stays open. */
export const TurnsAColumnOn: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async ({ canvasElement }) => {
		const expectedResult = { last: "Net income", inView: true, open: true };

		const canvas = within(canvasElement);
		await canvas.findByText(/of \d+ companies/);
		await userEvent.click(canvas.getByRole("button", { name: "Columns" }));
		await userEvent.click(
			await screen.findByRole("menuitemcheckbox", { name: "Net income" }),
		);
		const head = await canvas.findByRole("columnheader", {
			name: /^Net income/,
		});
		const frame = head.closest('[data-slot="table-container"]');
		const right = frame?.getBoundingClientRect().right ?? 0;
		const result = {
			last: numberHeads(canvasElement).at(-1),
			inView: head.getBoundingClientRect().right <= right + 1,
			open: screen.queryByRole("menu") !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The reader sorts by net margin and then hides that column. The names sort the table again. */
export const HidesTheSortedColumn: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = { sort: "ascending", hasNetMargin: false };

		const canvas = within(canvasElement);
		await canvas.findByText(/of \d+ companies/);
		await userEvent.click(canvas.getByRole("button", { name: "Net margin" }));
		await userEvent.click(canvas.getByRole("button", { name: "Columns" }));
		await userEvent.click(
			await screen.findByRole("menuitemcheckbox", { name: "Net margin" }),
		);
		const result = {
			sort: canvas.getAllByRole("columnheader")[0].ariaSort,
			hasNetMargin: numberHeads(canvasElement).includes("Net margin"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** On a screen of 1920 px, the reader turns every column on. The table scrolls in its frame, and the page does not. */
export const EveryColumnOnAWideScreen: Story = {
	globals: { viewport: { value: "wideDesktop", isRotated: false } },
	parameters: {
		viewport: {
			options: {
				wideDesktop: {
					name: "Wide desktop",
					styles: { width: "1920px", height: "900px" },
				},
			},
		},
	},
	play: async ({ canvasElement }) => {
		const expectedResult = { columns: 15, pageScrolls: false };

		const canvas = within(canvasElement);
		await canvas.findByText(/of \d+ companies/);
		await userEvent.click(canvas.getByRole("button", { name: "Columns" }));
		for (const item of await screen.findAllByRole("menuitemcheckbox")) {
			if (item.ariaChecked === "false") await userEvent.click(item);
		}
		const root = canvasElement.ownerDocument.documentElement;
		const result = {
			columns: numberHeads(canvasElement).length,
			pageScrolls: root.scrollWidth > root.clientWidth,
		};

		await expect(result).toEqual(expectedResult);
	},
};
