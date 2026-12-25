import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, within } from "storybook/test";

import { AccountDeleted } from "./AccountDeleted";

/** The confirmation that the account is gone, with the way to the home page. */
const meta: Meta<typeof AccountDeleted> = {
	title: "Components/Account/AccountDeleted",
	component: AccountDeleted,
	tags: ["autodocs"],
	decorators: [
		(Story) => (
			<MemoryRouter>
				<Story />
			</MemoryRouter>
		),
	],
};

export default meta;
type Story = StoryObj<typeof AccountDeleted>;

/** The link leads to the home page. */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "/";

		const link = within(canvasElement).getByRole("link", {
			name: "Go to the home page",
		});
		const result = link.getAttribute("href");

		await expect(result).toBe(expectedResult);
	},
};

/** The page on a phone. */
export const Mobile: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
};
