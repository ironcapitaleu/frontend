import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { AlphaTag } from "./AlphaTag";

/** The tag beside the brand mark, and the note that a press on it opens. */
const meta: Meta<typeof AlphaTag> = {
	title: "Components/AlphaTag",
	component: AlphaTag,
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
type Story = StoryObj<typeof AlphaTag>;

/** At rest, only the tag shows. */
export const Closed: Story = {};

/** A press opens the note. */
export const OpensOnPress: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "Arkadic is in alpha";

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Alpha" }),
		);
		const result = await within(canvasElement.ownerDocument.body).findByRole(
			"dialog",
		);

		await expect(result).toHaveAccessibleName(expectedResult);
	},
};

/** On a phone, the note keeps clear of both edges of the screen. */
export const OpenOnPhone: Story = {
	...OpensOnPress,
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** The Escape key closes the note, and the focus returns to the tag. */
export const ClosesOnEscape: Story = {
	play: async ({ canvasElement }) => {
		const tag = within(canvasElement).getByRole("button", { name: "Alpha" });
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = { noteIsOpen: false, focusIsOnTag: true };

		await userEvent.click(tag);
		await page.findByRole("dialog");
		await userEvent.keyboard("{Escape}");

		await waitFor(() =>
			expect({
				noteIsOpen: page.queryByRole("dialog") !== null,
				focusIsOnTag: canvasElement.ownerDocument.activeElement === tag,
			}).toEqual(expectedResult),
		);
	},
};
