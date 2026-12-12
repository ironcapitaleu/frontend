import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { Logo } from ".";

/**
 * The `Logo` is the Arkadic brand: the apex mark, alone or with the name
 * ARKADIC. The metal finish follows the theme, champagne on dark and deep
 * champagne on light, so switch the theme in the toolbar to see both. Below
 * 32 px a metal mark renders in the flat color of its metal.
 */
const meta: Meta<typeof Logo> = {
	title: "Components/Logo",
	component: Logo,
	tags: ["autodocs"],
	parameters: { layout: "centered" },
	args: {
		arrangement: "mark",
		finish: "metal",
		size: 96,
		motion: "none",
		label: "Arkadic",
	},
	argTypes: {
		arrangement: {
			control: "inline-radio",
			options: ["mark", "stacked", "inline"],
		},
		finish: { control: "inline-radio", options: ["metal", "flat", "text"] },
		motion: { control: "inline-radio", options: ["none", "build", "hover"] },
		size: { control: { type: "range", min: 16, max: 240, step: 4 } },
		label: { control: "text" },
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Interactive playground for the logo.
 */
export const Playground: Story = {};

// ==========================================
// FINISHES
// ==========================================

/**
 * The metal finish: champagne on dark, deep champagne on light.
 */
export const Metal: Story = {
	args: { finish: "metal" },
	argTypes: { finish: { control: { disable: true } } },
};

/**
 * The flat color of the theme's metal.
 */
export const Flat: Story = {
	args: { finish: "flat" },
	argTypes: { finish: { control: { disable: true } } },
};

/**
 * The text color: flat black on light, the fallback, and white on dark.
 */
export const Text: Story = {
	args: { finish: "text" },
	argTypes: { finish: { control: { disable: true } } },
};

/**
 * Below 32 px a metal mark renders flat, because a gradient does not read at
 * that size. The marks here are 16, 24, 32, and 48 px wide.
 */
export const SmallSizes: Story = {
	parameters: { controls: { disable: true } },
	render: (args) => (
		<div className="flex items-end gap-6">
			{[16, 24, 32, 48].map((size) => (
				<Logo key={size} {...args} size={size} />
			))}
		</div>
	),
};

// ==========================================
// ARRANGEMENTS
// ==========================================

/**
 * The mark beside the name, with its steps. The header uses it on desktop.
 */
export const Inline: Story = {
	args: { arrangement: "inline", size: 48 },
	argTypes: { arrangement: { control: { disable: true } } },
};

/**
 * The mark over the name, without its steps. The name takes the place of the base.
 */
export const Stacked: Story = {
	args: { arrangement: "stacked", size: 160 },
	argTypes: { arrangement: { control: { disable: true } } },
};

// ==========================================
// MOTION
// ==========================================

/**
 * The build-in: the steps draw out, the pillars rise, then the roof closes.
 * It plays once on mount. Reload the story to see it again.
 */
export const BuildIn: Story = {
	args: { motion: "build", size: 160 },
	argTypes: { motion: { control: { disable: true } } },
};

/**
 * The hover motion inside a home link: the roof lifts, the pillars grow, and
 * the steps settle while the link is hovered or focused.
 */
export const HoverInLink: Story = {
	args: { motion: "hover", arrangement: "inline", size: 48 },
	argTypes: { motion: { control: { disable: true } } },
	render: (args) => (
		<a href="#home" aria-label="Arkadic home" className="rounded-lg p-2">
			<Logo {...args} />
		</a>
	),
};

// ==========================================
// INTERACTION TESTS
// ==========================================

/**
 * Play test: the logo is one image named by its label, so the name is not read twice.
 */
export const ReadsAsOneImage: Story = {
	args: { arrangement: "inline", size: 48 },
	parameters: { controls: { disable: true } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = 1;

		const result = canvas.getAllByRole("img", { name: "Arkadic" }).length;

		await expect(result).toBe(expectedResult);
	},
};
