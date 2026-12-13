import type { Meta, StoryObj } from "@storybook/react-vite";

import { Wordmark } from ".";

/**
 * The `Wordmark` sets the name ARKADIC in the finish of the mark. `Logo` uses
 * it, and so does a layout that places the name itself, such as the home
 * hero. The caller sets the size.
 */
const meta: Meta<typeof Wordmark> = {
	title: "Components/Logo/Wordmark",
	component: Wordmark,
	tags: ["autodocs"],
	parameters: { layout: "centered" },
	args: { finish: "metal", className: "text-5xl" },
	argTypes: {
		finish: { control: "inline-radio", options: ["metal", "flat", "text"] },
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/** The name in the theme's metal. */
export const Metal: Story = {};

/** The name in the flat color of the theme's metal. */
export const Flat: Story = { args: { finish: "flat" } };

/** The name in the text color. */
export const Text: Story = { args: { finish: "text" } };
