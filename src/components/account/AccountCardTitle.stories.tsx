import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { Card, CardDescription, CardHeader } from "@/components/ui/card";
import { AccountCardTitle } from "./AccountCardTitle";

/** The title in the header of a card. The texts are samples. */
const meta: Meta<typeof AccountCardTitle> = {
	title: "Components/Account/AccountCardTitle",
	component: AccountCardTitle,
	tags: ["autodocs"],
	args: { children: "Email" },
	decorators: [
		(Story) => (
			<Card>
				<CardHeader>
					<Story />
					<CardDescription>The address of your account.</CardDescription>
				</CardHeader>
			</Card>
		),
	],
};

export default meta;
type Story = StoryObj<typeof AccountCardTitle>;

/** The title is a heading of level 2, so a screen reader can jump to the card. */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "Email";

		const result = within(canvasElement).getByRole("heading", { level: 2 });

		await expect(result).toHaveTextContent(expectedResult);
	},
};
