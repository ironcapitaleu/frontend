import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import {
	GOLD_SCREENER_ROWS,
	SPARSE_SCREENER_ROW,
} from "@/test/fixtures/screener/screener-rows";

import { CompanyPreview } from "./CompanyPreview";
import { EMPTY_FILTERS } from "./screener.logic";

const microsoft = GOLD_SCREENER_ROWS[1];

/**
 * The company preview opens as a right `Sheet` when the reader selects a
 * result. The company name is the sheet's serif title, above a mono line
 * with the ticker, the CIK, and the end of the TTM period. "Why it matched"
 * lists each active filter with the value of the company and the bound. The
 * key figures show the 15 gold columns in a three-column grid. The footer
 * links to the company page. A company without a page shows the button disabled, with
 * "Company page coming soon" below it.
 *
 * Each story renders the sheet open. A router backs the footer link.
 */
const meta: Meta<typeof CompanyPreview> = {
	title: "Screener/CompanyPreview",
	component: CompanyPreview,
	tags: ["autodocs"],
	parameters: {
		layout: "fullscreen",
		// Every story mounts the sheet open, so the docs page gives each one its
		// own frame. Inline, the panels stack and lock the page scroll.
		docs: { story: { inline: false, iframeHeight: 600 } },
	},
	decorators: [
		(Story) => (
			<MemoryRouter>
				<div className="min-h-screen">
					<Story />
				</div>
			</MemoryRouter>
		),
	],
	args: {
		row: microsoft,
		hasCompanyPage: true,
		filters: EMPTY_FILTERS,
		open: true,
		onOpenChange: fn(),
	},
	argTypes: {
		row: { control: { disable: true } },
		filters: { control: { disable: true } },
		onOpenChange: { control: { disable: true } },
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Microsoft, a gold fixture company, with no active filter. "Why it matched"
 * does not show, and the key figures follow the title.
 */
export const Open: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await page.findByRole("dialog", { name: microsoft.name });

		const expectedResult = { whyItMatched: null, figures: 15 };

		const result = {
			whyItMatched: page.queryByRole("region", { name: "Why it matched" }),
			figures: within(
				page.getByRole("region", { name: "Key figures" }),
			).getAllByRole("definition").length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Two active filters. "Why it matched" names the value of the company and the
 * bound of each, in the order of the filter chips.
 */
export const WithActiveFilters: Story = {
	args: {
		filters: {
			search: "msft",
			ranges: { operatingMarginTtm: { min: 0.3, max: null } },
		},
	},
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const region = await page.findByRole("region", { name: "Why it matched" });

		const expectedResult = [
			"Ticker MSFT, filter contains “msft”",
			"Operating margin 47.1%, filter ≥ 30%",
		];

		const result = within(region)
			.getAllByRole("listitem")
			.map((item) => item.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * A made-up company whose filings give the revenue and the gross margin only.
 * Every other key figure reads a dimmed dash.
 */
export const WithMissingValues: Story = {
	args: { row: SPARSE_SCREENER_ROW, hasCompanyPage: false },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const region = await page.findByRole("region", { name: "Key figures" });

		const expectedResult = 13;

		const result = within(region).getAllByText("—").length;

		await expect(result).toBe(expectedResult);
	},
};

/** A company with a page. The footer link opens `/companies/MSFT`. */
export const WithCompanyPage: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = "/companies/MSFT";

		const link = await page.findByRole("link", { name: "Open company page" });
		const result = link.getAttribute("href");

		await expect(result).toBe(expectedResult);
	},
};

/**
 * A company without a page. The button is disabled and the note says the page
 * is coming, so the preview never leads to the missing state.
 */
export const WithoutCompanyPage: Story = {
	args: { hasCompanyPage: false },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = { link: null, disabled: true };

		const button = await page.findByRole("button", {
			name: "Open company page",
		});
		const result = {
			link: page.queryByRole("link", { name: "Open company page" }),
			disabled: button.hasAttribute("disabled"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * It is not known yet whether the company has a page. The button is disabled
 * and has no caption, so the preview makes no claim about the page.
 */
export const CheckingCompanyPage: Story = {
	args: { hasCompanyPage: null },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = { disabled: true, caption: null };

		const button = await page.findByRole("button", {
			name: "Open company page",
		});
		const result = {
			disabled: button.hasAttribute("disabled"),
			caption: page.queryByText("Company page coming soon"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * A made-up company without a ticker or a quarter end. The mono line names the
 * CIK only, and the company has no page.
 */
export const WithoutTicker: Story = {
	args: {
		row: { ...SPARSE_SCREENER_ROW, ticker: null, latestQuarterEnd: null },
		hasCompanyPage: false,
	},
};

/** A long company name wraps before the close button instead of running beneath it. */
export const LongName: Story = {
	args: {
		row: {
			...microsoft,
			name: "MICROSOFT CORPoration Holdings and Cloud Services Group",
		},
	},
};

/** At a phone width the sheet fills the screen, and the wrapped identity line keeps even word gaps. */
export const Mobile: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await expect(await page.findByText(/CIK/)).toHaveStyle({
			textAlign: "left",
		});
	},
};

/**
 * A phone, and a made-up company that reports in Canadian dollars with large
 * losses. The longest amounts, such as `−CA$999.9B`, still fit in their
 * column of the grid.
 */
export const MobileInOtherCurrency: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	args: {
		row: {
			...microsoft,
			currency: "CAD",
			netIncomeTtm: -999.9e9,
			freeCashFlowTtm: -999.9e9,
			netDebt: -999.9e9,
		},
	},
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const region = await page.findByRole("region", { name: "Key figures" });

		const expectedResult: string[] = [];

		const result = within(region)
			.getAllByRole("definition")
			.filter((value) => value.scrollWidth > value.clientWidth)
			.map((value) => value.textContent ?? "");

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Focus moves into the open sheet, and Escape asks the page to close it by
 * calling `onOpenChange(false)`.
 */
export const ClosesWithEscape: Story = {
	play: async ({ args, canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const dialog = await page.findByRole("dialog", { name: microsoft.name });
		const onOpenChange = args.onOpenChange as ReturnType<typeof fn>;

		const expectedResult = { focusInside: true, closeRequest: false };

		await waitFor(() => {
			if (!dialog.contains(document.activeElement)) throw new Error("focus");
		});
		const focusInside = dialog.contains(document.activeElement);
		await userEvent.keyboard("{Escape}");
		const result = {
			focusInside,
			closeRequest: onOpenChange.mock.lastCall?.[0],
		};

		await expect(result).toEqual(expectedResult);
	},
};
