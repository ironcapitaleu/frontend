import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, within } from "storybook/test";

import { FailedAccountDeletion } from "@/lib/account/errors";
import { DeletionFailure } from "./DeletionFailure";

/** The message after a deletion of the account that did not work. */
const meta: Meta<typeof DeletionFailure> = {
	title: "Components/Account/DeletionFailure",
	component: DeletionFailure,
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
type Story = StoryObj<typeof DeletionFailure>;

/** The backend said that the account is as before. */
export const Unchanged: Story = {
	args: { error: new FailedAccountDeletion("The service is in maintenance") },
	play: async ({ canvasElement }) => {
		const expectedResult =
			"Your account was not deleted.Nothing changed. Try again. If it fails again, write to us.";

		const result = within(canvasElement).getByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The answer got lost, so nobody knows whether the account is gone. */
export const UnknownResult: Story = {
	args: { error: new TypeError("Cannot read the answer") },
	play: async ({ canvasElement }) => {
		const expectedResult =
			"We do not know if the deletion worked.Try again. If it fails again, write to us.";

		const result = within(canvasElement).getByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The link leads to the contact page. */
export const ContactLink: Story = {
	args: { error: new FailedAccountDeletion() },
	play: async ({ canvasElement }) => {
		const expectedResult = "/contact";

		const link = within(canvasElement).getByRole("link", {
			name: "write to us",
		});
		const result = link.getAttribute("href");

		await expect(result).toBe(expectedResult);
	},
};
