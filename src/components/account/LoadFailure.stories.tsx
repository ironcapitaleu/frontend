import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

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

const loadAgain = fn(() => failSlowly().catch(() => {}));

/** The new load fails too, and the button still has the focus. */
export const KeepsFocusAfterFailure: Story = {
	args: { onRetry: loadAgain },
	play: async ({ canvas }) => {
		loadAgain.mockClear();

		await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
		await loadAgain.mock.results[0].value;
		const result = await canvas.findByRole("button", { name: "Try again" });

		await expect(result).toHaveFocus();
	},
};
