import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { FeedbackLauncher } from "./FeedbackLauncher";

/**
 * The round Feedback button in the bottom right corner. It stays in place while the page scrolls
 * and starts feedback mode.
 */
const meta: Meta<typeof FeedbackLauncher> = {
	title: "Feedback/FeedbackLauncher",
	component: FeedbackLauncher,
	parameters: { layout: "fullscreen" },
	args: { onPress: fn() },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** The button as the visitor first sees it. */
export const Default: Story = {};

/** A press starts feedback mode. */
export const PressStartsFeedback: Story = {
	play: async ({ args, canvasElement }) => {
		const page = within(canvasElement);
		await userEvent.click(page.getByRole("button", { name: "Feedback" }));
		await expect(args.onPress).toHaveBeenCalledOnce();
	},
};

/** On a phone the button is at least 44 px on each side, the size of a finger. */
export const OnAPhone: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement);
		const { width, height } = page
			.getByRole("button", { name: "Feedback" })
			.getBoundingClientRect();

		const expectedResult = { fitsAFinger: true };

		const result = { fitsAFinger: width >= 44 && height >= 44 };

		await expect(result).toEqual(expectedResult);
	},
};
