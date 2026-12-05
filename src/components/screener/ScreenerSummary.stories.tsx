import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import {
	GOLD_SCREENER_ROWS,
	SPARSE_SCREENER_ROW,
	STORY_SCREENER_ROWS,
} from "@/test/fixtures/screener/screener-rows";

import { ScreenerSummary } from "./ScreenerSummary";

/**
 * The strip of medians above the screener results. Each cell prints the
 * median of the result set in mono, with the universe median below it for
 * comparison. The growth cell takes the `positive` or `negative` token. The
 * stories run on the six gold fixture companies and one company with missing
 * figures.
 *
 * Hairlines between the cells come from a 1 px gap over the `border` token,
 * so the lines stay even when the strip wraps from five columns to two.
 */
const meta: Meta<typeof ScreenerSummary> = {
	title: "Screener/ScreenerSummary",
	component: ScreenerSummary,
	tags: ["autodocs"],
	parameters: {
		layout: "padded",
	},
	args: {
		matched: [...GOLD_SCREENER_ROWS.slice(0, 3), SPARSE_SCREENER_ROW],
		universe: STORY_SCREENER_ROWS,
	},
	argTypes: {
		matched: { control: { disable: true } },
		universe: { control: { disable: true } },
		className: { control: { disable: true } },
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A screen of Apple, Microsoft, Amazon, and a company with missing figures.
 * The medians skip the missing figures, and the growth median is a gain.
 */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		// A probe carrying the loss class gives the color the token resolves to,
		// so a swapped gain and loss tone fails.
		const probe = document.createElement("span");
		probe.className = "text-positive";
		canvasElement.append(probe);
		const gainColor = getComputedStyle(probe).color;
		probe.remove();

		const expectedResult = { value: "+15.4%", color: gainColor };

		// Deviation from TESTING.md §2.2: a median has no role of its own, so
		// it is read from the first `dd` beside its label.
		const growth = (
			canvas.getByText("Median growth").parentElement as HTMLElement
		).querySelector("dd") as HTMLElement;
		const result = {
			value: growth.textContent,
			color: getComputedStyle(growth).color,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Every company matches, so each cell equals its universe median. */
export const WholeUniverse: Story = {
	args: { matched: STORY_SCREENER_ROWS },
};

/** No company matches. Every median reads `—` in a neutral tone. */
export const Empty: Story = {
	args: { matched: [] },
};

/**
 * At a phone width the strip wraps into two columns. The fifth cell spans
 * both columns.
 */
export const Mobile: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		// The fifth cell fills the width of the grid, so no hole in the border
		// color shows beside it.
		const expectedResult = { columns: 2, fifthCellFillsTheRow: true };

		// Deviation from TESTING.md §2.2: a `dl` has no role to query by, so
		// the grid is found by its tag.
		const grid = canvasElement.querySelector("dl") as HTMLElement;
		const fifth = grid.lastElementChild as HTMLElement;
		const result = {
			columns: getComputedStyle(grid).gridTemplateColumns.split(" ").length,
			fifthCellFillsTheRow:
				Math.abs(fifth.getBoundingClientRect().width - grid.clientWidth) < 1,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** At a desktop width the strip holds all five cells on one row. */
export const Desktop: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async ({ canvasElement }) => {
		const expectedResult = 5;

		// Deviation from TESTING.md §2.2: a `dl` has no role to query by, so
		// the grid is found by its tag.
		const grid = canvasElement.querySelector("dl") as HTMLElement;
		const result = getComputedStyle(grid).gridTemplateColumns.split(" ").length;

		await expect(result).toBe(expectedResult);
	},
};
