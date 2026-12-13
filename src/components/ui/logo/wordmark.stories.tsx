import type { Meta, StoryObj } from "@storybook/react-vite";

import { Wordmark } from ".";

/**
 * The `Wordmark` sets the name Arkadic in the serif, as typed, in the text
 * color. `Logo` uses it, and so does a layout that places the name itself,
 * such as the home hero. The caller sets the size.
 */
const meta: Meta<typeof Wordmark> = {
	title: "Components/Logo/Wordmark",
	component: Wordmark,
	tags: ["autodocs"],
	parameters: { layout: "centered" },
	args: { className: "text-5xl" },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** The name at the size of the home hero. */
export const Default: Story = {};

/** The name in a muted text color, as a caller tints it. */
export const Muted: Story = {
	args: { className: "text-5xl text-muted-foreground" },
};
