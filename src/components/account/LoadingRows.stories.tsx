import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { LoadingRows } from "./LoadingRows";

/** The gray rows of a list that loads. */
const meta: Meta<typeof LoadingRows> = {
	title: "Components/Account/LoadingRows",
	component: LoadingRows,
	tags: ["autodocs"],
	args: { label: "Loading the saved companies" },
	decorators: [
		(Story) => (
			<div className="max-w-6xl">
				<Story />
			</div>
		),
	],
};

export default meta;
type Story = StoryObj<typeof LoadingRows>;

/** The label names the list that loads. */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "Loading the saved companies";

		const result = within(canvasElement).getByRole("status");

		await expect(result).toHaveAccessibleName(expectedResult);
	},
};

/** A short list holds the place of two rows. */
export const TwoRows: Story = { args: { count: 2 } };
