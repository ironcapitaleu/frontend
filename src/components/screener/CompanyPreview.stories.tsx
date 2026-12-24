import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import {
	GOLD_SCREENER_ROWS,
	makeScreenerRow,
	SPARSE_SCREENER_ROW,
	STORY_SCREENER_ROWS,
} from "@/test/fixtures/screener/screener-rows";

import { CompanyPreview } from "./CompanyPreview";
import { EMPTY_FILTERS } from "./screener.logic";

const microsoft = GOLD_SCREENER_ROWS[1];

/** 600 made-up companies. Most sit near the middle of each figure, and a few sit far out. */
const MANY_COMPANIES = Array.from({ length: 600 }, (_, index) => {
	/** A spread around zero that differs from figure to figure. */
	const spread = (step: number) => {
		const rank = (((index * step) % 601) + 0.5) / 601;
		return Math.log(rank / (1 - rank));
	};
	return makeScreenerRow({
		cik: String(index + 1),
		revenueTtm: 4e8 * 10 ** (spread(7) * 0.45),
		revenueGrowthTtm: 0.06 + spread(11) * 0.09,
		grossMarginTtm: Math.min(0.95, Math.max(0.02, 0.45 + spread(13) * 0.12)),
		operatingMarginTtm: 0.08 + spread(17) * 0.09,
		netMarginTtm: 0.05 + spread(19) * 0.08,
		freeCashFlowTtm:
			Math.sign(spread(23)) * 1e8 * 10 ** (Math.abs(spread(23)) * 0.4),
		freeCashFlowMarginTtm: 0.06 + spread(29) * 0.08,
		netDebt: Math.sign(spread(31)) * 1e8 * 10 ** (Math.abs(spread(31)) * 0.5),
		sharesChange1y: 0.01 + spread(37) * 0.02,
	});
});

/**
 * The company preview opens as a right `Sheet` when the reader selects a
 * result. Its first line steps through the results. The company name is the
 * sheet's serif title, above a mono line with the ticker, the CIK, and the end
 * of the TTM period. "Against all active companies" holds one line per default
 * column: the distribution with a marker at the company, the share of
 * companies that sit lower, and the value.
 * The footer links to the company page. A company without a page shows the
 * button disabled, with "Company page coming soon" below it.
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
		companies: GOLD_SCREENER_ROWS,
		results: STORY_SCREENER_ROWS,
		onStep: fn(),
		filters: EMPTY_FILTERS,
		open: true,
		onOpenChange: fn(),
	},
	argTypes: {
		row: { control: { disable: true } },
		companies: { control: { disable: true } },
		results: { control: { disable: true } },
		onStep: { control: { disable: true } },
		filters: { control: { disable: true } },
		onOpenChange: { control: { disable: true } },
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/** Microsoft against the six gold companies, with no active filter. */
export const Open: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const region = await page.findByRole("region", {
			name: "Against all active companies",
		});

		const expectedResult = {
			lines: 9,
			markers: 9,
			first: "Revenue33% sit lower$346.4B",
		};

		const lines = within(region).getAllByRole("listitem");
		const result = {
			lines: lines.length,
			markers: region.querySelectorAll('[data-slot="distribution-mark"]')
				.length,
			first: lines[0].textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Microsoft among 600 made-up companies, so the bars have the shape of a full file. */
export const AmongManyCompanies: Story = {
	args: { companies: [microsoft, ...MANY_COMPANIES] },
};

/** The only result. The line names its place, and the preview has no step buttons. */
export const OnlyResult: Story = {
	args: { results: [microsoft] },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const dialog = await page.findByRole("dialog");

		const expectedResult = { place: "MICROSOFT CORP, 1 of 1", buttons: 0 };

		const result = {
			place: dialog.querySelector('[aria-live="polite"]')?.textContent,
			buttons: page.queryAllByRole("button", {
				name: /^(Previous|Next) company$/,
			}).length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Two active ranges. The line of each figure names its range under the value. */
export const WithActiveFilters: Story = {
	args: {
		filters: {
			search: "",
			ranges: {
				operatingMarginTtm: { min: 0.3, max: null },
				freeCashFlowTtm: { min: 1e8, max: 1e11 },
			},
		},
	},
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = ["filter ≥ 30%", "filter 100M to 100B"];

		const result = (await page.findAllByText(/^filter/)).map(
			(line) => line.textContent,
		);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * A made-up company whose filings give the revenue and the gross margin only.
 * Every other line reads a dimmed dash and has no marker.
 */
export const WithMissingValues: Story = {
	args: { row: SPARSE_SCREENER_ROW, hasCompanyPage: false },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const region = await page.findByRole("region", {
			name: "Against all active companies",
		});

		const expectedResult = { missing: 7, markers: 2 };

		const result = {
			missing: within(region).getAllByText("No value").length,
			markers: region.querySelectorAll('[data-slot="distribution-mark"]')
				.length,
		};

		await expect(result).toEqual(expectedResult);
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

/** A long company name wraps over the full width, below the line of the step buttons. */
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
 * losses and a long range. A note says that no amount is converted, and
 * every line fits its width.
 */
export const MobileInOtherCurrency: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	args: {
		row: {
			...microsoft,
			currency: "CAD",
			freeCashFlowTtm: -999.9e9,
			netDebt: -999.9e9,
		},
		filters: {
			search: "",
			ranges: { netDebt: { min: -1.25e9, max: 1.25e9 } },
		},
	},
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const region = await page.findByRole("region", {
			name: "Against all active companies",
		});

		const expectedResult = { wide: [], note: true };

		const result = {
			wide: within(region)
				.getAllByRole("listitem")
				.filter((line) => line.scrollWidth > line.clientWidth)
				.map((line) => line.textContent),
			note: region.textContent?.includes(
				"Amounts are in CAD and not converted.",
			),
		};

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
