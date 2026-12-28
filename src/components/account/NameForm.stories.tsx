import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";

import { AlertDialog, AlertDialogContent } from "@/components/ui/alert-dialog";
import { NameForm } from "./NameForm";

/** The form in an open dialog. The texts are samples. */
const meta: Meta<typeof NameForm> = {
	title: "Components/Account/NameForm",
	component: NameForm,
	tags: ["autodocs"],
	parameters: { docs: { story: { inline: false, iframeHeight: 360 } } },
	args: {
		title: "Name this list",
		submitLabel: { idle: "Save list", pending: "Saving…" },
		hint: "Saves two companies.",
		open: true,
		pending: false,
		requestError: null,
		onSubmit: fn(),
	},
	decorators: [
		(Story) => (
			<AlertDialog open>
				<AlertDialogContent>
					<Story />
				</AlertDialogContent>
			</AlertDialog>
		),
	],
};

export default meta;
type Story = StoryObj<typeof NameForm>;

const findField = () => screen.findByRole("textbox", { name: "Name" });

/** The user types a name. The form cuts the spaces around it. */
export const Default: Story = {
	play: async ({ args }) => {
		const expectedResult = "Chip makers";

		await userEvent.type(await findField(), "  Chip makers {Enter}");

		await expect(args.onSubmit).toHaveBeenCalledWith(
			expect.objectContaining({ value: expectedResult }),
		);
	},
};

/** The user submits an empty name. The error is part of the description of the field. */
export const InvalidName: Story = {
	play: async () => {
		const expectedResult =
			"Saves two companies. Enter a name of 1 to 100 characters.";

		const result = await findField();
		await userEvent.type(result, "{Enter}");

		await expect(result).toHaveAccessibleDescription(expectedResult);
	},
};

/** The caller refuses a valid name, and the field is marked. */
export const RefusedName: Story = {
	args: {
		defaultName: "Chip makers",
		refusalOf: () => "Another list has this name.",
	},
	play: async () => {
		const result = await findField();
		await userEvent.type(result, "{Enter}");

		await expect(result).toBeInvalid();
	},
};

/** The request failed. The name is valid, so the field has no mark. */
export const RequestFailed: Story = {
	args: {
		defaultName: "Chip makers",
		requestError: "The request did not work. Try again.",
	},
	play: async () => {
		const result = await findField();

		await expect(result).toBeValid();
	},
};

/** The request runs, and both buttons are off. */
export const Pending: Story = {
	args: { defaultName: "Chip makers", pending: true },
	play: async () => {
		const expectedResult = ["Cancel", "Saving…"];

		await findField();
		const result = screen
			.getAllByRole("button")
			.filter((button) => button.matches(":disabled, [aria-disabled=true]"))
			.map((button) => button.textContent);

		await expect(result).toEqual(expectedResult);
	},
};
