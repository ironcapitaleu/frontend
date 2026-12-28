import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import {
	expect,
	fireEvent,
	fn,
	screen,
	userEvent,
	waitFor,
	within,
} from "storybook/test";

import { STORY_SCREENER_ROWS } from "@/test/fixtures/screener/screener-rows";

import { FilterSheet, type FilterSheetProps } from "./FilterSheet";
import {
	describeActiveFilters,
	EMPTY_FILTERS,
	filterRows,
	setRange,
} from "./screener.logic";

/** Holds the filters, so a story reacts to the sheet as the screener does. */
function StatefulFilterSheet({
	filters: initial,
	onRangeChange,
	onClearAll,
	...props
}: FilterSheetProps) {
	const [filters, setFilters] = React.useState(initial);
	return (
		<FilterSheet
			{...props}
			filters={filters}
			matched={filterRows(props.rows, filters)}
			activeCount={describeActiveFilters(filters).length}
			onRangeChange={(field, range) => {
				onRangeChange(field, range);
				setFilters((previous) => setRange(previous, field, range));
			}}
			onClearAll={() => {
				onClearAll();
				setFilters(EMPTY_FILTERS);
			}}
		/>
	);
}

/** Opens the sheet of the story. */
async function openSheet(canvasElement: HTMLElement): Promise<HTMLElement> {
	await userEvent.click(
		within(canvasElement).getByRole("button", { name: /^Filters/ }),
	);
	return screen.findByRole("dialog", { name: "Filters" });
}

/** The part of the sheet that holds the figure `name`. */
function figure(sheet: HTMLElement, name: string): HTMLElement {
	return within(sheet).getByText(name).closest("li") as HTMLElement;
}

/**
 * The button "Filters" of the screener on a phone, on the seven story
 * companies. Its sheet holds the distributions of the default columns, and of
 * each other figure with a filter. A drag across the bars or the button with
 * the range sets a filter. The button opens the sheet below 768 px only, so open
 * a single story to try it.
 */
const meta: Meta<typeof FilterSheet> = {
	title: "Screener/FilterSheet",
	component: FilterSheet,
	tags: ["autodocs"],
	globals: { viewport: { value: "mobile2", isRotated: false } },
	render: (args) => <StatefulFilterSheet {...args} />,
	args: {
		rows: STORY_SCREENER_ROWS,
		matched: STORY_SCREENER_ROWS,
		filters: EMPTY_FILTERS,
		activeCount: 0,
		onRangeChange: fn(),
		onClearAll: fn(),
	},
	argTypes: {
		rows: { control: { disable: true } },
		matched: { control: { disable: true } },
		filters: { control: { disable: true } },
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/** No filter is in force. */
export const Default: Story = {};

/** The data loads, so the button is out of use. */
export const Loading: Story = { args: { rows: [], disabled: true } };

/** The open sheet. Every default column has its distribution and the number of companies that report it. */
export const Open: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = {
			figures: 9,
			coverage: "6 of 7 companies report it in US dollars.",
		};

		const sheet = await openSheet(canvasElement);
		const result = {
			figures: within(sheet).getAllByRole("listitem").length,
			coverage: figure(sheet, "Net debt").querySelector("p")?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The sheet with two filters in force. Each figure names its range. */
export const OpenWithFilters: Story = {
	args: {
		filters: {
			search: "",
			ranges: {
				revenueTtm: { min: 100_000_000_000, max: null },
				grossMarginTtm: { min: 0.4, max: 0.8 },
			},
		},
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "Gross margin, range: 40% to 80%";

		const sheet = await openSheet(canvasElement);
		const result = within(figure(sheet, "Gross margin")).getByRole(
			"button",
		).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** A filter is on equity, which is not a default column. The sheet lists the figure, also after the reader takes the filter away. */
export const FilterOutsideTheDefaults: Story = {
	args: {
		filters: { search: "", ranges: { equity: { min: 1_000_000, max: null } } },
	},
	play: async ({ canvasElement }) => {
		const expectedResult = {
			before: "Equity, range: ≥ 1M",
			after: "Equity, range: Any",
		};

		const sheet = await openSheet(canvasElement);
		const range = () =>
			within(figure(sheet, "Equity")).getByRole("button").textContent;
		const before = range();
		await userEvent.click(
			within(sheet).getByRole("button", { name: "Clear all" }),
		);
		const result = { before, after: range() };

		await expect(result).toEqual(expectedResult);
	},
};

/** A drag across the bars sets the range. The button "Show" follows with the new count. */
export const DragSetsARange: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult = { field: "revenueTtm", counts: true };

		const sheet = await openSheet(canvasElement);
		const show = within(sheet).getByRole("button", { name: /^Show/ });
		const before = show.textContent;
		const bars = figure(sheet, "Revenue").querySelector(
			'[data-slot="distribution"]',
		) as HTMLElement;
		const { left, top, width } = bars.getBoundingClientRect();
		const at = (share: number) => ({
			pointerId: 1,
			button: 0,
			buttons: 1,
			clientX: left + width * share,
			clientY: top + 10,
		});
		fireEvent.pointerDown(bars, at(0.05));
		fireEvent.pointerMove(bars, at(0.95));
		fireEvent.pointerUp(bars, at(0.95));
		const result = {
			field: (args.onRangeChange as ReturnType<typeof fn>).mock.lastCall?.[0],
			counts: show.textContent !== before,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The reader types a bound in the sheet of one range. That sheet closes, and "Filters" stays open. */
export const TypesABound: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = { open: 1, range: "Net debt, range: ≤ 0" };

		const sheet = await openSheet(canvasElement);
		await userEvent.click(
			within(figure(sheet, "Net debt")).getByRole("button"),
		);
		const range = await screen.findByRole("dialog", { name: "Net debt" });
		await userEvent.type(
			within(range).getByRole("textbox", { name: "To" }),
			"0{Enter}",
		);
		await waitFor(() => {
			if (range.isConnected) throw new Error("still open");
		});
		const result = {
			open: screen.getAllByRole("dialog").length,
			range: within(figure(sheet, "Net debt")).getByRole("button").textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** "Clear all" takes every filter away. The sheet stays open, and the focus stays on the button. */
export const ClearsAll: Story = {
	args: OpenWithFilters.args,
	play: async ({ canvasElement }) => {
		const expectedResult = {
			range: "Gross margin, range: Any",
			focus: "Clear all",
		};

		const sheet = await openSheet(canvasElement);
		await userEvent.click(
			within(sheet).getByRole("button", { name: "Clear all" }),
		);
		const result = {
			range: within(figure(sheet, "Gross margin")).getByRole("button")
				.textContent,
			focus: canvasElement.ownerDocument.activeElement?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};
