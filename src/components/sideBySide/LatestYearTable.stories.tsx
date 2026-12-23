import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, userEvent, within } from "storybook/test";

import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import { toComparisonCompany } from "@/lib/sideBySide/series";
import { VIEWPORTS } from "@/test/financialsPanelStories";
import { goldCompanyFiles } from "@/test/fixtures/company/gold-company-files";
import { LatestYearTable } from "./LatestYearTable";

/** The companies of `tickers` on the gold files, in slots 1 and on. */
function companiesOf(tickers: readonly string[]) {
	return tickers.map((ticker, index) => ({
		company: toComparisonCompany(
			parseCompanyFile(goldCompanyFiles[ticker]),
			ticker,
		),
		slot: index + 1,
	}));
}

const meta: Meta<typeof LatestYearTable> = {
	title: "SideBySide/LatestYearTable",
	component: LatestYearTable,
	tags: ["autodocs"],
	args: { companies: companiesOf(["AAPL", "MSFT", "NVDA", "AMZN", "GOOGL"]) },
	decorators: [
		(Story) => (
			<MemoryRouter>
				<div className="p-4">
					<Story />
				</div>
			</MemoryRouter>
		),
	],
};

export default meta;

type Story = StoryObj<typeof LatestYearTable>;

/** Five companies, each at its own latest fiscal year end. */
export const FiveCompanies: Story = {};

/** Five companies in the light theme. */
export const FiveCompaniesLight: Story = { globals: { theme: "light" } };

/**
 * Play test: on a phone the table scrolls sideways, and the company column
 * stays in place.
 */
export const Phone: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const expectedResult = "sticky";

		const header = within(canvasElement).getByRole("columnheader", {
			name: "Company",
		});
		const result = getComputedStyle(header).position;

		await expect(result).toBe(expectedResult);
	},
};

/** A filed name of 54 characters, longer than a phone leaves room for on one line. */
const LONG_COMPANY_NAME =
	"FIRST REAL ESTATE INVESTMENT TRUST OF NEW JERSEY, INC.";

/** Play test: a long company name, at 390 px. The name wraps, so it leaves room for the figures. */
export const LeavesRoomForTheFigures: Story = {
	args: {
		companies: companiesOf(["AAPL", "MSFT"]).map((entry, index) =>
			index === 0
				? {
						...entry,
						company: { ...entry.company, name: LONG_COMPANY_NAME },
					}
				: entry,
		),
	},
	parameters: { viewport: { options: VIEWPORTS } },
	globals: { viewport: { value: "phone", isRotated: false } },
	play: async ({ canvasElement }) => {
		const expectedResult = true;

		const label = within(canvasElement).getByRole("rowheader", {
			name: LONG_COMPANY_NAME,
		});
		// The color key and the padding of the cell add 64 px to the 208 px of the name.
		const result =
			label.getBoundingClientRect().width < (window.innerWidth * 3) / 4;

		await expect(result).toBe(expectedResult);
	},
};

/** On a phone, in the dark theme. */
export const PhoneDark: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false }, theme: "dark" },
};

/** Play test: a press on "Revenue" sorts the rows by revenue, largest first. */
export const SortByRevenue: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"AMAZON COM INC",
			"APPLE INC.",
			"ALPHABET INC.",
			"MICROSOFT CORP",
			"NVIDIA CORP",
		];

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Revenue" }),
		);
		const result = within(canvasElement)
			.getAllByRole("link")
			.map((link) => link.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a second press on "Revenue" sorts it ascending, and the header reports it. */
export const SortByRevenueAscending: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "ascending";

		const button = within(canvasElement).getByRole("button", {
			name: "Revenue",
		});
		await userEvent.click(button);
		await userEvent.click(button);
		const result = button.closest("th")?.getAttribute("aria-sort");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a third press on "Revenue" brings back the order of the companies. */
export const SortOff: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"APPLE INC.",
			"MICROSOFT CORP",
			"NVIDIA CORP",
			"AMAZON COM INC",
			"ALPHABET INC.",
		];

		const button = within(canvasElement).getByRole("button", {
			name: "Revenue",
		});
		for (let press = 0; press < 3; press += 1) await userEvent.click(button);
		const result = within(canvasElement)
			.getAllByRole("link")
			.map((link) => link.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** The table sorted by revenue, in the dark theme. */
export const SortedDark: Story = {
	globals: { theme: "dark" },
	play: async ({ canvasElement }) => {
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Revenue" }),
		);
	},
};
