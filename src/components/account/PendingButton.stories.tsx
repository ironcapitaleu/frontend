import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent } from "storybook/test";

import { PendingButton } from "./PendingButton";

/** A button that turns off while its request runs, and keeps the focus. */
const meta: Meta<typeof PendingButton> = {
	title: "Components/Account/PendingButton",
	component: PendingButton,
	tags: ["autodocs"],
	args: { variant: "outline", children: "Remove" },
};

export default meta;
type Story = StoryObj<typeof PendingButton>;

/** The button is ready. */
export const Default: Story = {};

/** The request runs, and the button is off. */
export const Pending: Story = { args: { disabled: true } };

/** The button turns off on a press and still has the focus. */
export const KeepsFocus: Story = {
	render: function Render(args) {
		const [pending, setPending] = useState(false);
		return (
			<PendingButton
				{...args}
				disabled={pending}
				onClick={() => setPending(true)}
			/>
		);
	},
	play: async ({ canvas }) => {
		const button = canvas.getByRole("button", { name: "Remove" });

		const expectedResult = { hasFocus: true, isOff: "true" };

		await userEvent.click(button);
		// In the next frame, the browser takes the focus from a button that is off.
		await new Promise((done) => requestAnimationFrame(() => done(null)));
		await new Promise((done) => setTimeout(done, 100));
		const result = {
			hasFocus: document.activeElement === button,
			isOff: button.getAttribute("aria-disabled"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

const onPress = fn();

/** While the button is off, Enter does nothing, although the button has the focus. */
export const EnterIgnoredWhilePending: Story = {
	args: { disabled: true, onClick: onPress },
	play: async ({ canvas }) => {
		onPress.mockClear();
		const button = canvas.getByRole("button", { name: "Remove" });

		const expectedResult = { hasFocus: true, presses: 0 };

		button.focus();
		await userEvent.keyboard("{Enter}");
		const result = {
			hasFocus: document.activeElement === button,
			presses: onPress.mock.calls.length,
		};

		await expect(result).toEqual(expectedResult);
	},
};
