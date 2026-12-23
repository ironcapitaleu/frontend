import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, within } from "storybook/test";

import { fontSizeOf } from "@/test/touchScreens";

import SearchBar from "./SearchBar";

/**
 * The search field with the flowing gradient glow, the modern spark of the
 * design language (DESIGN.md §5). Without props it carries a general
 * placeholder and label. A page controls it with `value` and `onChange`.
 */
const meta: Meta<typeof SearchBar> = {
	title: "Components/SearchBar",
	component: SearchBar,
	tags: ["autodocs"],
	parameters: {
		layout: "padded",
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/** The field without props, uncontrolled. */
export const Default: Story = {};

/**
 * Controlled by the page, as the screener masthead does. The placeholder and
 * the label name what the field searches.
 */
export const Controlled: Story = {
	render: () => {
		const [value, setValue] = useState("ALFA");
		return (
			<SearchBar
				placeholder="Search by ticker or company"
				aria-label="Search by ticker or company"
				value={value}
				onChange={(event) => setValue(event.target.value)}
			/>
		);
	},
};

/**
 * On a phone, the whole placeholder fits. The frame has the width of the field
 * on a screen of 360 px. The play function writes the text as the value,
 * because the browser measures only a value.
 */
export const ShowsTheWholePlaceholderOnAPhone: Story = {
	globals: { viewport: { value: "mobile2", isRotated: false } },
	args: {
		placeholder: "Search by ticker or company",
		"aria-label": "Search by ticker or company",
	},
	decorators: [
		(Story) => (
			<div className="w-[324px]">
				<Story />
			</div>
		),
	],
	play: async ({ canvasElement }) => {
		const field =
			within(canvasElement).getByRole<HTMLInputElement>("searchbox");

		const expectedResult = 0;

		await document.fonts.ready;
		field.value = field.placeholder;
		const result = field.scrollWidth - field.clientWidth;
		field.value = "";

		await expect(result).toBe(expectedResult);
	},
};

/** On a desktop, the text keeps the size that it has on a phone. */
export const KeepsItsTextSizeOnADesktop: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async ({ canvasElement }) => {
		const field = within(canvasElement).getByRole("searchbox");

		const expectedResult = 18;

		const result = fontSizeOf(field);

		await expect(result).toBe(expectedResult);
	},
};
