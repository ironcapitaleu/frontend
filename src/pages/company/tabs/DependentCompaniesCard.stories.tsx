import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, userEvent, within } from "storybook/test";

import { CompanySourceProvider } from "../../../contexts/CompanySourceContext";
import {
	customerListSource,
	manyDependentCompanies,
	withDependentCompanies,
	withLargeCustomers,
} from "../../../test/fixtures/company/with-large-customers";
import { DependentCompaniesCard } from "./DependentCompaniesCard";

const VIEWPORTS = {
	phone: {
		name: "Phone",
		styles: { width: "390px", height: "844px" },
		type: "mobile",
	},
	desktop: {
		name: "Desktop",
		styles: { width: "1280px", height: "1024px" },
		type: "desktop",
	},
} as const;

const desktop = { viewport: { value: "desktop", isRotated: false } };
const phone = { viewport: { value: "phone", isRotated: false } };

/** Card 3.7 on made-up companies: two companies, and the 10 largest of 21. */
const meta: Meta<typeof DependentCompaniesCard> = {
	title: "Pages/CompanyPage/DependentCompaniesCard",
	component: DependentCompaniesCard,
	tags: ["autodocs"],
	args: { file: withDependentCompanies(), position: 7 },
	parameters: { viewport: { options: VIEWPORTS } },
	decorators: [
		(Story) => (
			<CompanySourceProvider list={customerListSource}>
				<MemoryRouter>
					<div className="p-4">
						<Story />
					</div>
				</MemoryRouter>
			</CompanySourceProvider>
		),
	],
};

export default meta;
type Story = StoryObj<typeof DependentCompaniesCard>;

/** Play test: a company in the list of companies links to its page by its ticker, at 1280 px. */
export const TwoCompanies: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = "/companies/EXSU";

		const link = await within(canvasElement).findByRole("link", {
			name: "EXAMPLE SUPPLIER CORP",
		});
		const result = link.getAttribute("href");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the "?" opens what the card shows, at 1280 px. */
export const Explained: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = null;

		await userEvent.click(
			canvas.getByRole("button", {
				name: /^What Companies That Rely on .* shows$/,
			}),
		);
		const result = canvas
			.getByText(/^Other companies that name this company/)
			.closest("[inert]");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the 10 largest of 21 shares at 1280 px, in the dark theme. The caption gives the count. */
export const LongListDark: Story = {
	args: { file: manyDependentCompanies() },
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult =
			"Share of their total revenue · the 10 largest of 21 shares";

		const result = within(canvasElement).getByText(expectedResult);

		await expect(result).toBeVisible();
	},
};

/** Play test: the long list at 390 px. The table shows every column without a scroll. */
export const LongListOnPhone: Story = {
	args: { file: manyDependentCompanies() },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const box = within(canvasElement).getByRole("table").parentElement;

		const expectedResult = box?.clientWidth;

		const result = box?.scrollWidth;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a company that no other one names shows no card. */
export const WithoutCompanies: Story = {
	args: { file: withLargeCustomers() },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = null;

		const result = within(canvasElement).queryByRole("region");

		await expect(result).toBe(expectedResult);
	},
};
