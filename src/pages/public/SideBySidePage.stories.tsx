import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { CompanySourceProvider } from "../../contexts/CompanySourceContext";
import { FailedCompanyRequest } from "../../lib/company/errors";
import { parseCompanyFile } from "../../lib/company/parseCompanyFile";
import type {
	CompanyListSource,
	CompanySource,
} from "../../lib/company/source";
import { alwaysFailingCompanyListSource } from "../../test/fixtures/company/always-failing";
import {
	alwaysLoadedCompanyListSource,
	alwaysLoadedCompanySource,
} from "../../test/fixtures/company/always-loaded";
import { annualOnlyCompanyFile } from "../../test/fixtures/company/annual-only-company-file";
import { goldCompanyFiles } from "../../test/fixtures/company/gold-company-files";
import { jpmorganCompanyFile } from "../../test/fixtures/company/template-company-files";
import { clickOnLine, waitForLines } from "../../test/lineTargets";
import { savedImage } from "../../test/savedImage";
import { VIEWPORTS } from "../../test/viewports";
import SideBySidePage from "./SideBySidePage";

const loadedSource = alwaysLoadedCompanySource();
const listSource = alwaysLoadedCompanyListSource();

/** A source that never answers, so every chip reads "Loading". */
const pendingSource: CompanySource = { load: () => new Promise(() => {}) };

/** A source where the file of Meta fails, and the others load. */
const failingMetaSource: CompanySource = {
	load: (ticker) =>
		ticker.value === "META"
			? Promise.reject(new FailedCompanyRequest())
			: loadedSource.load(ticker),
};

/** A source with JPMorgan Chase, a bank, which files no operating income. */
const bankSource: CompanySource = {
	load: (ticker) =>
		ticker.value === "JPM"
			? Promise.resolve(parseCompanyFile(jpmorganCompanyFile))
			: loadedSource.load(ticker),
};

/** The list of {@link listSource} with JPMorgan Chase. */
const bankListSource: CompanyListSource = {
	list: async () => {
		const listings = await listSource.list();
		return [
			...listings,
			{ ...listings[0], name: "JPMORGAN CHASE & CO", tickers: ["JPM"] },
		];
	},
};

/** A source with a company in US dollars that has fiscal years and no quarters. */
const annualOnlySource = alwaysLoadedCompanySource([
	...Object.values(goldCompanyFiles),
	annualOnlyCompanyFile("USD"),
]);

/** The list of {@link listSource} with the company of {@link annualOnlySource}. */
const annualOnlyListSource: CompanyListSource = {
	list: async () => {
		const listings = await listSource.list();
		return [
			...listings,
			{ ...listings[0], name: "EXAMPLE USD HOLDING", tickers: ["EXUSD"] },
		];
	},
};

const desktop = { viewport: { value: "desktop", isRotated: false } };

/** Prints the query string of the URL under the page, so a play test reads what the page wrote. */
function QueryProbe() {
	return (
		<output aria-label="Query" className="sr-only">
			{useLocation().search}
		</output>
	);
}

/**
 * The Side by Side page on the gold fixtures. Each story sets the URL and the
 * sources in its `parameters`. The decorator mounts the page on its route,
 * like `App`, under a probe of the URL.
 */
const meta: Meta<typeof SideBySidePage> = {
	title: "Pages/SideBySidePage",
	component: SideBySidePage,
	tags: ["autodocs"],
	parameters: {
		layout: "fullscreen",
		companySource: loadedSource,
		companyListSource: listSource,
		path: "/side-by-side?companies=AAPL,MSFT,NVDA,AMZN,GOOGL",
	},
	globals: { ...desktop, theme: "light" },
	decorators: [
		(Story, { parameters }) => (
			<CompanySourceProvider
				source={parameters.companySource}
				list={parameters.companyListSource}
			>
				<MemoryRouter initialEntries={[parameters.path]}>
					<div className="flex min-h-screen flex-col">
						<Routes>
							<Route path="/side-by-side" element={<Story />} />
						</Routes>
						<QueryProbe />
					</div>
				</MemoryRouter>
			</CompanySourceProvider>
		),
	],
};

export default meta;
type Story = StoryObj<typeof SideBySidePage>;

/** Five companies on revenue, at 1280 px, in the light theme. */
export const FiveCompanies: Story = {};

/** Five companies on revenue, at 1280 px, in the dark theme. */
export const FiveCompaniesDark: Story = {
	globals: { ...desktop, theme: "dark" },
};

/** Five companies on a phone: the metric strip scrolls, and the small charts stack. */
export const FiveCompaniesPhone: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** Five companies on a phone, in the dark theme. */
export const FiveCompaniesPhoneDark: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false }, theme: "dark" },
};

/** No company in the URL: the empty state with the example link. */
export const Empty: Story = {
	parameters: { path: "/side-by-side" },
};

/** The empty state in the dark theme. */
export const EmptyDark: Story = {
	...Empty,
	globals: { ...desktop, theme: "dark" },
};

/**
 * Play test: on a screen of 360 px, the whole placeholder of the search fits.
 * The play function writes the text as the value, because the browser measures
 * only a value.
 */
export const ShowsTheWholePlaceholderOnAPhone: Story = {
	parameters: {
		...Empty.parameters,
		viewport: { options: VIEWPORTS },
	},
	globals: { viewport: { value: "narrowPhone", isRotated: false } },
	play: async ({ canvasElement }) => {
		const field =
			await within(canvasElement).findByRole<HTMLInputElement>("combobox");

		const expectedResult = 0;

		await document.fonts.ready;
		field.value = field.placeholder;
		const result = field.scrollWidth - field.clientWidth;
		field.value = "";

		await expect(result).toBe(expectedResult);
	},
};

/** The company files have not arrived: the chips read "Loading" and the chart shows its grid lines. */
export const Loading: Story = {
	parameters: {
		companySource: pendingSource,
		path: "/side-by-side?companies=AAPL,MSFT,NVDA",
	},
};

/** One company: one line, with the readout strip above it. */
export const OneCompany: Story = {
	parameters: {
		path: "/side-by-side?companies=NVDA&metric=operating-margin",
	},
};

/** The file of Meta fails: its chip keeps its slot and offers "Retry", and the others draw. */
export const FailedFile: Story = {
	parameters: {
		companySource: failingMetaSource,
		path: "/side-by-side?companies=AAPL,META,NVDA",
	},
};

/** ZZZZ matches no company: a dashed chip holds its slot and draws no line. */
export const UnknownTicker: Story = {
	parameters: { path: "/side-by-side?companies=AAPL,ZZZZ,NVDA" },
};

/** A company without quarters in the quarterly view: a line under the chart names it, and Apple draws. */
export const CompanyWithoutQuarters: Story = {
	parameters: {
		companySource: annualOnlySource,
		companyListSource: annualOnlyListSource,
		path: "/side-by-side?companies=AAPL,EXUSD&period=quarterly",
	},
};

/** `companies.json` fails: one line and "Retry", and no chips. */
export const ListFailed: Story = {
	parameters: { companyListSource: alwaysFailingCompanyListSource() },
};

/**
 * Play test: removing Microsoft frees slot 2. NVIDIA keeps the color of
 * slot 3, and the URL keeps the free slot.
 */
export const RemoveCompany: Story = {
	parameters: { path: "/side-by-side?companies=AAPL,MSFT,NVDA" },
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "Remove MICROSOFT CORP" }),
		);

		await step("the URL keeps the free slot", async () => {
			const expectedResult = "?companies=AAPL,,NVDA";

			const probe = canvas.getByRole("status", { name: "Query" });
			await waitFor(() => {
				if (probe.textContent !== expectedResult) throw new Error("waiting");
			});
			const result = probe.textContent;

			await expect(result).toBe(expectedResult);
		});

		await step("NVIDIA keeps the color of slot 3", async () => {
			const expectedResult = "var(--chart-3)";

			const chip = canvas
				.getByRole("button", { name: "Remove NVIDIA CORP" })
				.closest('[data-slot="company-chip"]');
			const result = chip?.querySelector<HTMLElement>('[aria-hidden="true"]')
				?.style.backgroundColor;

			await expect(result).toBe(expectedResult);
		});
	},
};

/** A shared link with `focus=NVDA`: NVIDIA's chip is pressed, and the other companies fade. */
export const SharedFocus: Story = {
	parameters: { path: "/side-by-side?companies=AAPL,MSFT,NVDA&focus=NVDA" },
	play: async ({ canvasElement }) => {
		const expectedResult = "true";

		const chip = await within(canvasElement).findByRole("button", {
			name: "NVIDIA CORP",
		});
		const result = chip.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a click on the chip of Microsoft focuses it, and the URL holds the focus. */
export const ChipClick: Story = {
	parameters: { path: "/side-by-side?companies=AAPL,MSFT,NVDA" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const expectedResult = "?companies=AAPL,MSFT,NVDA&focus=MSFT";

		await userEvent.click(
			await canvas.findByRole("button", { name: "MICROSOFT CORP" }),
		);
		const probe = canvas.getByRole("status", { name: "Query" });
		await waitFor(() => {
			if (probe.textContent !== expectedResult) throw new Error("waiting");
		});
		const result = probe.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a click on NVIDIA in the readout strip presses its chip too. */
export const LegendClick: Story = {
	parameters: { path: "/side-by-side?companies=AAPL,MSFT,NVDA" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const expectedResult = "true";

		await userEvent.click(
			await canvas.findByRole("button", { name: /^NVIDIA CORP .*ended/ }),
		);
		const result = canvas
			.getByRole("button", { name: "NVIDIA CORP" })
			.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a click on the line of Apple in the main chart presses its chip. */
export const LineClick: Story = {
	parameters: { path: "/side-by-side?companies=AAPL,MSFT,NVDA" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const expectedResult = "true";

		await waitForLines(canvasElement);
		await clickOnLine(canvasElement, 0);
		const result = canvas
			.getByRole("button", { name: "APPLE INC." })
			.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
};

/** Opens the search of "+ Add a company" and types `text` into it. */
async function openSearch(canvasElement: HTMLElement, text: string) {
	const canvas = within(canvasElement);
	await userEvent.click(
		await canvas.findByRole("button", { name: /Add a company/ }),
	);
	await userEvent.type(
		canvas.getByRole("combobox", { name: "Add a company by name or ticker" }),
		text,
	);
}

/** The open search of "+ Add a company" with three companies, at 1280 px, in the light theme. */
export const SearchOpen: Story = {
	parameters: { path: "/side-by-side?companies=AAPL,MSFT,NVDA" },
	play: async ({ canvasElement }) => {
		const expectedResult = 2;

		await openSearch(canvasElement, "m");
		const result = within(canvasElement).getAllByRole("option").length;

		await expect(result).toBe(expectedResult);
	},
};

/** The open search in the dark theme. */
export const SearchOpenDark: Story = {
	...SearchOpen,
	globals: { ...desktop, theme: "dark" },
};

/** The open search on a phone. */
export const SearchOpenPhone: Story = {
	...SearchOpen,
	globals: { viewport: { value: "mobile1", isRotated: false }, theme: "light" },
};

/** The open search on a phone in the dark theme. */
export const SearchOpenPhoneDark: Story = {
	...SearchOpen,
	globals: { viewport: { value: "mobile1", isRotated: false }, theme: "dark" },
};

/** Play test: on a desktop, the title starts 36 px from the edge, as on the screener. */
export const KeepsTheWidePageMargin: Story = {
	parameters: { path: "/side-by-side" },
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
 * Play test: the open search sits in the flow of the page, so its panel ends
 * above the metric strip and covers none of it.
 */
export const SearchCoversNothing: Story = {
	parameters: { path: "/side-by-side?companies=AAPL,MSFT,NVDA" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const expectedResult = true;

		await openSearch(canvasElement, "m");
		const panelBottom =
			canvas
				.getByRole("listbox", { name: "Companies to add" })
				.parentElement?.getBoundingClientRect().bottom ??
			Number.POSITIVE_INFINITY;
		const tabsTop = canvas
			.getByRole("tablist", { name: "Metric" })
			.getBoundingClientRect().top;
		const result = panelBottom <= tabsTop;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: the open search of the empty state sits in the flow of the page,
 * so its panel ends above the link to the example companies.
 */
export const EmptySearchCoversNothing: Story = {
	parameters: { path: "/side-by-side" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const expectedResult = true;

		await userEvent.type(
			await canvas.findByRole("combobox", {
				name: "Add a company by name or ticker",
			}),
			"m",
		);
		const panelBottom =
			canvas
				.getByRole("listbox", { name: "Companies to add" })
				.parentElement?.getBoundingClientRect().bottom ??
			Number.POSITIVE_INFINITY;
		const linkTop = canvas
			.getByRole("link", { name: "Apple, Microsoft, and Alphabet" })
			.getBoundingClientRect().top;
		const result = panelBottom <= linkTop;

		await expect(result).toBe(expectedResult);
	},
};

/** The same check on a phone. */
export const SearchCoversNothingPhone: Story = {
	...SearchCoversNothing,
	globals: { viewport: { value: "mobile1", isRotated: false }, theme: "light" },
};

/** Play test: a query that matches no company shows the no-match line. */
export const SearchNoMatch: Story = {
	parameters: { path: "/side-by-side?companies=AAPL,MSFT,NVDA" },
	play: async ({ canvasElement }) => {
		const expectedResult = "No company to add matches “zzzz”.";

		await openSearch(canvasElement, "zzzz");
		const result = within(canvasElement).getByText(
			/^No company to add matches/,
		).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** No match in the dark theme. */
export const SearchNoMatchDark: Story = {
	...SearchNoMatch,
	globals: { ...desktop, theme: "dark" },
};

/** No match on a phone. */
export const SearchNoMatchPhone: Story = {
	...SearchNoMatch,
	globals: { viewport: { value: "mobile1", isRotated: false }, theme: "light" },
};

/** No match on a phone in the dark theme. */
export const SearchNoMatchPhoneDark: Story = {
	...SearchNoMatch,
	globals: { viewport: { value: "mobile1", isRotated: false }, theme: "dark" },
};

/**
 * Play test: removing Microsoft frees slot 2. Meta then takes slot 2, draws in
 * `chart-2`, and the URL lists it second.
 */
export const AddToFreeSlot: Story = {
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "Remove MICROSOFT CORP" }),
		);
		await openSearch(canvasElement, "meta{Enter}");

		await step("the URL lists Meta in slot 2", async () => {
			const expectedResult = "?companies=AAPL,META,NVDA,AMZN,GOOGL";

			const probe = canvas.getByRole("status", { name: "Query" });
			await waitFor(() => {
				if (probe.textContent !== expectedResult) throw new Error("waiting");
			});
			const result = probe.textContent;

			await expect(result).toBe(expectedResult);
		});

		await step("Meta takes the color of slot 2", async () => {
			const expectedResult = "var(--chart-2)";

			const chip = canvas
				.getByRole("button", { name: "Remove META PLATFORMS, INC." })
				.closest('[data-slot="company-chip"]');
			const result = chip?.querySelector<HTMLElement>('[aria-hidden="true"]')
				?.style.backgroundColor;

			await expect(result).toBe(expectedResult);
		});
	},
};

/**
 * Play test: at five companies "+ Add a company" reads "5 of 5" and is off.
 * With four, a chosen company is not offered again.
 */
export const AddLimits: Story = {
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);

		await step("the button is off at five companies", async () => {
			const expectedResult = true;

			const button = await canvas.findByRole("button", {
				name: /Add a company 5 of 5/,
			});
			const result = button.hasAttribute("disabled");

			await expect(result).toBe(expectedResult);
		});

		await step("a chosen company is not offered again", async () => {
			const expectedResult = "No company to add matches “AAPL”.";

			await userEvent.click(
				canvas.getByRole("button", { name: "Remove MICROSOFT CORP" }),
			);
			await openSearch(canvasElement, "AAPL");
			const result = canvas.getByText(/^No company to add/).textContent;

			await expect(result).toBe(expectedResult);
		});
	},
};

/** Play test: the image of a small chart names the companies, its foot says that we calculated the margins, and its address opens that chart as the main chart. */
export const SavedImageOfASmallChart: Story = {
	parameters: {
		path: "/side-by-side?companies=AAPL,MSFT&period=quarterly&focus=AAPL",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = {
			name: "AAPL-MSFT-operating-margin-quarterly.png",
			legend: "APPLE INC.MICROSOFT CORP",
			hasAddress: true,
			hasHint: false,
			isCalculated: true,
		};

		await within(canvasElement).findAllByRole("button", {
			name: "Save as image",
		});
		const { name, legend, text } = await savedImage(
			canvasElement,
			/^Operating margin/,
		);
		const result = {
			name,
			legend,
			hasAddress: text?.endsWith(
				"arkadic.com/side-by-side?companies=AAPL,MSFT&metric=operating-margin&period=quarterly",
			),
			hasHint: text?.includes("to read a quarter"),
			isCalculated: text?.includes(
				"Arkadic calculated the values from the filings.",
			),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: on a phone in the dark theme, the title of the image says that the main chart uses the log scale. */
export const SavedImageOnLogOnPhoneDark: Story = {
	parameters: {
		path: "/side-by-side?companies=AAPL,MSFT&scale=log",
		viewport: { options: VIEWPORTS },
	},
	globals: { viewport: { value: "phone", isRotated: false }, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			title:
				"Revenue · fiscal years that end in 2016 to 2026 · USD · log scale",
			hasAddress: true,
		};

		await within(canvasElement).findAllByRole("button", {
			name: "Save as image",
		});
		const { title, text } = await savedImage(canvasElement, /^Revenue/);
		const result = {
			title,
			hasAddress: text?.endsWith(
				"arkadic.com/side-by-side?companies=AAPL,MSFT&scale=log",
			),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the image of a quarterly amount says that we calculated some of the quarters. */
export const SavedImageOfDerivedQuarters: Story = {
	parameters: {
		path: "/side-by-side?companies=AAPL,MSFT&metric=capital-expenditures&period=quarterly",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = true;

		await within(canvasElement).findAllByRole("button", {
			name: "Save as image",
		});
		const { text } = await savedImage(canvasElement, /^Capital expenditures/);
		const result = text?.includes(
			"Arkadic calculated some of the values from the filings.",
		);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a bank files no operating income, so the image of the margins says that the bank has no value. */
export const SavedImageWithAnEmptyLine: Story = {
	parameters: {
		companySource: bankSource,
		companyListSource: bankListSource,
		path: "/side-by-side?companies=AAPL,JPM",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = true;

		await within(canvasElement).findAllByRole("button", {
			name: "Save as image",
		});
		const { text } = await savedImage(canvasElement, /^Operating margin/);
		const result = text?.includes(
			"The company files hold no value for JPMORGAN CHASE & CO in these periods.",
		);

		await expect(result).toBe(expectedResult);
	},
};
