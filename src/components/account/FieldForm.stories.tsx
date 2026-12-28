import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent } from "storybook/test";

import { AlertDialog, AlertDialogContent } from "@/components/ui/alert-dialog";
import { failSlowly } from "@/test/failSlowly";
import { FieldForm } from "./FieldForm";

/** The form in an open dialog. The texts are samples. */
const meta: Meta<typeof FieldForm> = {
	title: "Components/Account/FieldForm",
	component: FieldForm,
	tags: ["autodocs"],
	parameters: { docs: { story: { inline: false, iframeHeight: 360 } } },
	args: {
		title: "Pick a city",
		label: "City",
		hint: "We show its weather.",
		input: { defaultValue: "Oslo" },
		submitLabel: { idle: "Save city", pending: "Saving…" },
		open: true,
		pending: false,
		error: null,
		invalid: false,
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
type Story = StoryObj<typeof FieldForm>;

/** `onSubmit` gets the text as the user typed it. */
export const Default: Story = {
	play: async ({ args }) => {
		const expectedResult = "Oslo ";

		const field = await screen.findByRole("textbox", { name: "City" });
		await userEvent.type(field, " {Enter}");

		await expect(args.onSubmit).toHaveBeenCalledWith(expectedResult);
	},
};

/** The form with a description below the title. A screen reader reads it with the field. */
export const WithDescription: Story = {
	args: { description: "The home page shows this city first." },
	play: async () => {
		const expectedResult =
			"The home page shows this city first. We show its weather.";

		const result = await screen.findByRole("textbox", { name: "City" });

		await expect(result).toHaveAccessibleDescription(expectedResult);
	},
};

/** The text is wrong, so the field is marked. */
export const InvalidText: Story = {
	args: { error: "We do not know this city.", invalid: true },
	play: async () => {
		const result = await screen.findByRole("textbox", { name: "City" });

		await expect(result).toBeInvalid();
	},
};

/** The request failed, but the text is fine, so the field is not marked. */
export const FailedRequest: Story = {
	args: { error: "The request did not work. Try again." },
	play: async () => {
		const result = await screen.findByRole("textbox", { name: "City" });

		await expect(result).toBeValid();
	},
};

/** The request runs, and both buttons are off. */
export const Pending: Story = {
	args: { pending: true },
	play: async () => {
		const expectedResult = ["Cancel", "Saving…"];

		await screen.findByRole("textbox", { name: "City" });
		const result = screen
			.getAllByRole("button")
			.filter((button) => button.matches(":disabled, [aria-disabled=true]"))
			.map((button) => button.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** The request fails, and the pressed button still has the focus. */
export const KeepsFocusAfterFailure: Story = {
	render: function Render(args) {
		const [pending, setPending] = useState(false);
		const [error, setError] = useState<string | null>(null);
		const submit = async () => {
			setPending(true);
			await failSlowly().catch(() => {});
			setPending(false);
			setError("The request did not work. Try again.");
		};
		return (
			<FieldForm {...args} pending={pending} error={error} onSubmit={submit} />
		);
	},
	play: async () => {
		await userEvent.click(
			await screen.findByRole("button", { name: "Save city" }),
		);
		await screen.findByText("The request did not work. Try again.");
		const result = screen.getByRole("button", { name: "Save city" });

		await expect(result).toHaveFocus();
	},
};

/** Enter in the field during the request sends nothing. */
export const EnterDuringRequest: Story = {
	args: { pending: true, onSubmit: fn() },
	play: async ({ args }) => {
		await userEvent.type(
			await screen.findByRole("textbox", { name: "City" }),
			"{Enter}",
		);

		await expect(args.onSubmit).not.toHaveBeenCalled();
	},
};
