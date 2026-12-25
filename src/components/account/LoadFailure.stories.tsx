import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { failSlowly } from "@/test/failSlowly";
import { LoadFailure } from "./LoadFailure";

/** The text of a failed load, with "Try again". */
const meta: Meta<typeof LoadFailure> = {
	title: "Components/Account/LoadFailure",
	component: LoadFailure,
	tags: ["autodocs"],
	args: { text: "Your saved companies did not load.", onRetry: () => {} },
};

export default meta;
type Story = StoryObj<typeof LoadFailure>;

/** The load failed. */
export const Default: Story = {};

/** The new load runs, so the button is off. */
export const Loading: Story = {
	args: { onRetry: () => new Promise(() => {}) },
	play: async ({ canvasElement }) => {
		const button = within(canvasElement).getByRole("button");

		await userEvent.click(button);

		await expect(button).toHaveTextContent("Loading…");
	},
};

/** The new load fails too, and the button still has the focus. */
export const FailedAgain: Story = {
	args: { onRetry: () => failSlowly().catch(() => {}) },
	play: async ({ canvas }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
		await canvas.findByRole("button", { name: "Loading…" });
		const result = await canvas.findByRole("button", { name: "Try again" });

		await expect(result).toHaveFocus();
	},
};
