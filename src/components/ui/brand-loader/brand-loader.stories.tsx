import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { BrandLoader } from ".";

/**
 * The `Brand Loader` is the loader of a page or a section: the apex mark in
 * the theme's metal, its pillars rising and falling one after another while
 * the roof and the steps pulse. Under reduced motion the mark stands still.
 * A small inline wait uses the `Spinner`.
 */
const meta: Meta<typeof BrandLoader> = {
	title: "Components/Brand Loader",
	component: BrandLoader,
	tags: ["autodocs"],
	parameters: { layout: "centered" },
	args: { size: 56, label: "Loading" },
	argTypes: {
		size: { control: { type: "range", min: 16, max: 160, step: 4 } },
		label: { control: "text" },
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Interactive playground for the brand loader.
 */
export const Playground: Story = {};

/**
 * The loader of a section, at 40 px.
 */
export const Section: Story = {
	args: { size: 40 },
	argTypes: { size: { control: { disable: true } } },
};

/**
 * The loader of a whole page, at 96 px.
 */
export const Page: Story = {
	args: { size: 96 },
	argTypes: { size: { control: { disable: true } } },
};

/**
 * Play test: the loader is a status named by its label.
 */
export const AnnouncesItsLabel: Story = {
	args: { label: "Loading the company" },
	parameters: { controls: { disable: true } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "Loading the company";

		const result = canvas.getByRole("status", { name: "Loading the company" });

		await expect(result).toHaveAccessibleName(expectedResult);
	},
};
