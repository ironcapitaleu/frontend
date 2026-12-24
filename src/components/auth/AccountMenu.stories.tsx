import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { AccountMenu } from "./AccountMenu";

/**
 * The menu of a signed-in user in the header. It names the email of the account and signs the user
 * out. The header shows the link "Sign in" in its place when nobody is signed in.
 */
const meta: Meta<typeof AccountMenu> = {
	title: "Components/Account Menu",
	component: AccountMenu,
	tags: ["autodocs"],
	parameters: { layout: "centered" },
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

/** An account without an email shows "Sign out" alone. */
export const NoEmail: Story = {
	args: { email: null },
	play: async ({ canvasElement }) => {
		const expectedResult = "Sign out";

		const result = (await openMenu(canvasElement)).textContent;

		await expect(result).toBe(expectedResult);
	},
};
