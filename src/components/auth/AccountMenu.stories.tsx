import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { AccountMenu } from "./AccountMenu";

/**
 * The menu of a signed-in user. It names the email of the account, links to the
 * profile, and signs the user out.
 */
const meta: Meta<typeof AccountMenu> = {
	title: "Components/Account Menu",
	component: AccountMenu,
	tags: ["autodocs"],
	parameters: { layout: "centered" },
	decorators: [
		(Story) => (
			<MemoryRouter>
				<Story />
			</MemoryRouter>
		),
	],
	args: { email: "investor@arkadic.test", onSignOut: fn() },
};

export default meta;
type Story = StoryObj<typeof AccountMenu>;

/** The closed menu. */
export const Default: Story = {};

const openMenu = async (canvasElement: HTMLElement) => {
	await userEvent.click(
		within(canvasElement).getByRole("button", { name: "Account" }),
	);
	return within(document.body).findByRole("menu");
};

/** The open menu with the email of the account. */
export const Open: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "investor@arkadic.test";

		const result = await openMenu(canvasElement);

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** A long email breaks into lines inside the menu. */
export const LongEmail: Story = {
	args: {
		email: "a.very.long.name.of.an.investor.who.reads.filings@arkadic.test",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = 0;

		const menu = await openMenu(canvasElement);
		const result = menu.scrollWidth - menu.clientWidth;

		await expect(result).toBe(expectedResult);
	},
};

/** An account without an email shows no email line. */
export const NoEmail: Story = {
	args: { email: null },
	play: async ({ canvasElement }) => {
		const expectedResult = "ProfileSign out";

		const result = (await openMenu(canvasElement)).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the arrow key opens the menu and moves the focus to the first item. */
export const OpensWithArrowKey: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "Profile";

		within(canvasElement).getByRole("button").focus();
		await userEvent.keyboard("{ArrowDown}");

		await waitFor(() =>
			expect(document.activeElement?.textContent?.trim()).toBe(expectedResult),
		);
	},
};
