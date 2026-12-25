import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, within } from "storybook/test";

import { SameIndustryCard } from "./SameIndustryCard";

const desktop = { viewport: { value: "desktop", isRotated: false } };
const phone = { viewport: { value: "mobile1", isRotated: false } };

/** The links from a company to a few others of the same industry, on made-up companies. */
const meta: Meta<typeof SameIndustryCard> = {
	title: "Company/SameIndustryCard",
	component: SameIndustryCard,
	tags: ["autodocs"],
	args: {
		number: "1.9",
		sic: "3571",
		companies: [
			{ ticker: "EXMP", name: "EXAMPLE CORP" },
			{ ticker: "NRTH", name: "NORTH HARBOR COMPUTER, INC." },
			{
				ticker: "LONG-A",
				name: "INTERNATIONAL LONG NAME MACHINES HOLDINGS LTD",
			},
			{ ticker: "MRDN", name: "MERIDIAN SYSTEMS" },
			{ ticker: "ABC", name: "ALPHABET BLOCK COMPUTER CO" },
			{ ticker: "Z", name: "ZENITH DEVICES" },
		],
	},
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
type Story = StoryObj<typeof SameIndustryCard>;

/** Play test: six companies on a desktop, in the light theme. Each row leads to the page of its company. */
export const Light: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"/companies/EXMP",
			"/companies/NRTH",
			"/companies/LONG-A",
			"/companies/MRDN",
			"/companies/ABC",
			"/companies/Z",
		];

		const result = within(canvasElement)
			.getAllByRole("link")
			.map((link) => link.getAttribute("href"));

		await expect(result).toEqual(expectedResult);
	},
};

/** Six companies on a desktop, in the dark theme. */
export const Dark: Story = { globals: { ...desktop, theme: "dark" } };

/** Play test: six companies on a phone. Each row is at least 44 px high, and a long name wraps. */
export const Phone: Story = {
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult: string[] = [];

		const result = within(canvasElement)
			.getAllByRole("link")
			.filter((link) => link.getBoundingClientRect().height < 44)
			.map((link) => link.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: no other company of the industry. The card renders nothing. */
export const NoCompany: Story = {
	args: { companies: [] },
	play: async ({ canvasElement }) => {
		const expectedResult = null;

		const result = within(canvasElement).queryByRole("region");

		await expect(result).toBe(expectedResult);
	},
};
