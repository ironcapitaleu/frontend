import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, fn, screen, userEvent, within } from "storybook/test";

import { STORY_SCREENER_ROWS } from "@/test/fixtures/screener/screener-rows";

import { FilterRow, type FilterRowProps } from "./FilterRow";
import { EMPTY_FILTERS } from "./screener.logic";

/** Holds the filters, so a story reacts to the row as the screener does. */
function StatefulFilterRow({
	filters: initial,
	onFiltersChange,
	...props
}: FilterRowProps) {
	const [filters, setFilters] = React.useState(initial);
	return (
		<FilterRow
			{...props}
			filters={filters}
			onFiltersChange={(update) => {
				onFiltersChange(update);
				setFilters(update);
			}}
		/>
	);
}

/**
 * The filter row of the screener on the seven story companies. Six fields
 * always show, and a filter on another field joins them while it is set.
 */
const meta: Meta<typeof FilterRow> = {
	title: "Screener/FilterRow",
	component: FilterRow,
	tags: ["autodocs"],
	render: (args) => <StatefulFilterRow {...args} />,
	args: {
		rows: STORY_SCREENER_ROWS,
		filters: EMPTY_FILTERS,
		onFiltersChange: fn(),
	},
	argTypes: {
		rows: { control: { disable: true } },
		filters: { control: { disable: true } },
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/** No filter is set. The six standing fields show. */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"Revenue",
			"Revenue growth",
			"Operating margin",
			"FCF margin",
			"Net debt",
			"Common shares, 1Y change",
		];

		const result = within(canvasElement)
			.getAllByRole("button")
			.map((button) => button.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** The data loads, so every button is out of use. */
export const Loading: Story = { args: { rows: null } };

/** A search and a filter on gross margin, a field that does not always show. */
export const WithSearchAndJoinedField: Story = {
	args: {
		filters: {
			search: "corp",
			ranges: { grossMarginTtm: { min: 0.4, max: null } },
		},
	},
	play: async ({ canvasElement }) => {
		const expectedResult = ["Search", "corp", "Gross margin≥ 40%"];

		const row = within(canvasElement);
		const result = [
			row.getByText("Search").textContent,
			row.getByText("corp").textContent,
			row.getByRole("button", { name: /^Gross margin/ }).textContent,
		];

		await expect(result).toEqual(expectedResult);
	},
};

/** The reader clears a joined field in its own menu. The menu and its button stay. */
export const JoinedFieldStaysWhileOpen: Story = {
	args: {
		filters: {
			search: "",
			ranges: { grossMarginTtm: { min: 0.4, max: null } },
		},
	},
	play: async ({ canvasElement }) => {
		const expectedResult = { menu: true, button: "Gross margin" };

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: /^Gross margin/ }),
		);
		const menu = await screen.findByRole("dialog");
		await userEvent.click(within(menu).getByRole("button", { name: "Clear" }));
		const result = {
			menu: screen.queryByRole("dialog") !== null,
			button: [...canvasElement.querySelectorAll("button")].find((button) =>
				button.textContent?.startsWith("Gross margin"),
			)?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** A phone width. The row stays on one line and scrolls sideways. */
export const Mobile: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const expectedResult = 1;

		const tops = within(canvasElement)
			.getAllByRole("button")
			.map((button) => button.getBoundingClientRect().top);
		const result = new Set(tops).size;

		await expect(result).toBe(expectedResult);
	},
};
