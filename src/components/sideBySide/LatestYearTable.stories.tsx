import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, within } from "storybook/test";

import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import { toComparisonCompany } from "@/lib/sideBySide/series";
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

/** On a phone, in the dark theme. */
export const PhoneDark: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false }, theme: "dark" },
};
