import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { STORY_SCREENER_ROWS } from "@/test/fixtures/screener/screener-rows";

import { NoMatch } from "./NoMatch";

/**
 * What the screener shows when no company meets every filter: one button per
 * filter that brings companies back, and one that clears all.
 */
const meta: Meta<typeof NoMatch> = {
	title: "Screener/NoMatch",
	component: NoMatch,
	tags: ["autodocs"],
	args: {
		rows: STORY_SCREENER_ROWS,
		filters: {
			search: "",
			ranges: {
				revenueTtm: { min: null, max: 10e9 },
				operatingMarginTtm: { min: 0.3, max: null },
			},
		},
		onClear: fn(),
		onClearAll: fn(),
	},
	argTypes: {
		rows: { control: { disable: true } },
		filters: { control: { disable: true } },
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/** Two filters exclude every company together. Each button names its filter and the number it brings back. */
export const Default: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult = "operatingMarginTtm";

		await userEvent.click(
			within(canvasElement).getByRole("button", {
				name: /^Without Operating margin/,
			}),
		);

		await expect(args.onClear).toHaveBeenCalledWith(expectedResult);
	},
};

/** Every company fails both filters, so no single removal helps. Only "Clear all filters" shows. */
export const NoSingleWayBack: Story = {
	args: {
		filters: {
			search: "",
			ranges: {
				revenueTtm: { min: 900e12, max: null },
				operatingMarginTtm: { min: 0.99, max: null },
			},
		},
	},
	play: async ({ canvasElement }) => {
		const expectedResult = ["Clear all filters"];

		const result = within(canvasElement)
			.getAllByRole("button")
			.map((button) => button.textContent);

		await expect(result).toEqual(expectedResult);
	},
};
