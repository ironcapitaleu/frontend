import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { FeedbackLauncher } from "./FeedbackLauncher";

/**
 * The round Feedback button in the bottom right corner. It stays in place while the page scrolls
 * and starts feedback mode. Once a report is started, a badge counts its marks and a press opens
 * the report again.
 */
const meta: Meta<typeof FeedbackLauncher> = {
	title: "Feedback/FeedbackLauncher",
	component: FeedbackLauncher,
	parameters: { layout: "fullscreen" },
	args: { isReportStarted: false, markCount: 0, onPress: fn() },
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

/** A held Enter, such as the one that confirmed a discard, does not press the button. */
export const HeldEnterStartsNothing: Story = {
	play: async ({ canvasElement }) => {
		const held = new KeyboardEvent("keydown", {
			key: "Enter",
			repeat: true,
			bubbles: true,
			cancelable: true,
		});
		within(canvasElement)
			.getByRole("button", { name: "Feedback" })
			.dispatchEvent(held);
		await expect(held.defaultPrevented).toBe(true);
	},
};

/** A started report with marks: the badge counts them, and the name says what a press does. */
export const StartedReportWithMarks: Story = {
	args: { isReportStarted: true, markCount: 3 },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement);
		await expect(
			page.getByRole("button", { name: "Resume your report, 3 marks" }),
		).toHaveTextContent("3");
	},
};

/** A started report with no marks, such as one with answers only: a dot marks the button. */
export const StartedReportWithoutMarks: Story = {
	args: { isReportStarted: true, markCount: 0 },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement);
		await expect(
			page.getByRole("button", { name: "Resume your report" }),
		).toBeVisible();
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
