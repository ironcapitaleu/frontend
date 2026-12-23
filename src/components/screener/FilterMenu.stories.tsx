import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { STORY_SCREENER_ROWS } from "@/test/fixtures/screener/screener-rows";

import { FilterMenu, type FilterMenuProps } from "./FilterMenu";
import { EMPTY_FILTERS, setRange } from "./screener.logic";

/** Holds the filters, so a story reacts to the menu as the screener does. */
function StatefulFilterMenu({
	filters: initial,
	onRangeChange,
	...props
}: FilterMenuProps) {
	const [filters, setFilters] = React.useState(initial);
	return (
		<FilterMenu
			{...props}
			filters={filters}
			onRangeChange={(range) => {
				onRangeChange(range);
				setFilters((previous) => setRange(previous, props.field, range));
			}}
		/>
	);
}

/** Opens the menu of the story, and returns it. */
async function openMenu(canvasElement: HTMLElement): Promise<HTMLElement> {
	await userEvent.click(within(canvasElement).getByRole("button"));
	return screen.findByRole("dialog");
}

/** Waits until the menu is closed. */
async function waitForClose(): Promise<void> {
	await waitFor(() => {
		if (screen.queryByRole("dialog")) throw new Error("The menu is open");
	});
}

/**
 * One filter of the screener's filter row, on the seven story companies. The
 * button names the field, and its range while a filter is set. The menu holds
 * the ready-made ranges with their counts, and the fields "From" and "To".
 */
const meta: Meta<typeof FilterMenu> = {
	title: "Screener/FilterMenu",
	component: FilterMenu,
	tags: ["autodocs"],
	parameters: { docs: { story: { inline: false, iframeHeight: 560 } } },
	render: (args) => <StatefulFilterMenu {...args} />,
	decorators: [
		(Story) => (
			<div className="min-h-[520px]">
				<Story />
			</div>
		),
	],
	args: {
		field: "revenueTtm",
		rows: STORY_SCREENER_ROWS,
		filters: EMPTY_FILTERS,
		onRangeChange: fn(),
	},
	argTypes: {
		rows: { control: { disable: true } },
		filters: { control: { disable: true } },
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/** No filter is set. The button carries only the name of the field. */
export const Default: Story = {};

/** A filter is set. The button is inverted and names the range. */
export const Active: Story = {
	args: {
		filters: setRange(EMPTY_FILTERS, "revenueTtm", { min: 1e9, max: 10e9 }),
	},
};

/** The data loads, so the button is out of use. */
export const Disabled: Story = { args: { disabled: true } };

/** The open menu. A press on a ready-made range sets the filter and shows a check mark. */
export const PicksARange: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = { trigger: "Revenue≥ 100B", pressed: "true" };

		const menu = within(await openMenu(canvasElement));
		const option = menu.getByRole("button", { name: /^At least 100B/ });
		await userEvent.click(option);
		const result = {
			trigger: canvasElement.querySelector("button")?.textContent,
			pressed: option.getAttribute("aria-pressed"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** A press on a ready-made range sets it, also when the text names the same range. */
export const PicksTheRangeOfTheText: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult = [[{ min: 100e9, max: null }]];

		const menu = within(await openMenu(canvasElement));
		await userEvent.type(menu.getByLabelText("From"), "100B");
		await userEvent.click(menu.getByRole("button", { name: /^At least 100B/ }));
		const result = (args.onRangeChange as ReturnType<typeof fn>).mock.calls;

		await expect(result).toEqual(expectedResult);
	},
};

/** A second press on the range in force removes the filter. */
export const ClearsARange: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult = { min: null, max: null };

		const menu = within(await openMenu(canvasElement));
		const option = menu.getByRole("button", { name: /^At least 100B/ });
		await userEvent.click(option);
		await userEvent.click(option);

		await expect(args.onRangeChange).toHaveBeenLastCalledWith(expectedResult);
	},
};

/** "Clear" removes the filter in force. */
export const ClearsWithTheButton: Story = {
	args: Active.args,
	play: async ({ args, canvasElement }) => {
		const expectedResult = { min: null, max: null };

		const menu = within(await openMenu(canvasElement));
		await userEvent.click(menu.getByRole("button", { name: "Clear" }));

		await expect(args.onRangeChange).toHaveBeenLastCalledWith(expectedResult);
	},
};

/** "Clear" drops the text of the fields, and the focus stays in the text field. */
export const ClearKeepsTheFocus: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = { text: "", focused: true };

		const menu = within(await openMenu(canvasElement));
		const from = menu.getByLabelText<HTMLInputElement>("From");
		await userEvent.type(from, "large");
		await userEvent.click(menu.getByRole("button", { name: "Clear" }));
		const result = {
			text: from.value,
			focused: from === document.activeElement,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** "Show" counts the companies that the text gives. A press applies the text and closes the menu. */
export const ShowsTheCountOfTheText: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult = {
			label: "Show 6",
			calls: [[{ min: 100e9, max: null }]],
		};

		const menu = within(await openMenu(canvasElement));
		await userEvent.type(menu.getByLabelText("From"), "100B");
		const show = menu.getByRole("button", { name: /^Show/ });
		const label = show.textContent;
		await userEvent.click(show);
		await waitForClose();
		const result = {
			label,
			calls: (args.onRangeChange as ReturnType<typeof fn>).mock.calls,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The menu says how many companies do not report the figure. */
export const CountsMissingValues: Story = {
	args: { field: "netDebt" },
	play: async ({ canvasElement }) => {
		const expectedResult = "1 of 7 companies do not report it.";

		const menu = within(await openMenu(canvasElement));
		const result = menu.getByText(/do not report it/).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** The reader writes both ends, and Enter applies them together. */
export const WritesARange: Story = {
	args: { field: "operatingMarginTtm" },
	play: async ({ args, canvasElement }) => {
		const expectedResult = [[{ min: 0.1, max: 0.355 }]];

		const menu = within(await openMenu(canvasElement));
		await userEvent.type(menu.getByLabelText("From"), "10%");
		await userEvent.type(menu.getByLabelText("To"), "35.5{Enter}");
		const result = (args.onRangeChange as ReturnType<typeof fn>).mock.calls;

		await expect(result).toEqual(expectedResult);
	},
};

/** A press outside the menu applies the text, because the reader is done with it. */
export const AppliesOnTheWayOut: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult = { min: 1.5e9, max: null };

		const menu = within(await openMenu(canvasElement));
		await userEvent.type(menu.getByLabelText("From"), "1.5B");
		await userEvent.click(canvasElement.ownerDocument.body);

		await expect(args.onRangeChange).toHaveBeenLastCalledWith(expectedResult);
	},
};

/** A press outside closes the menu and drops text that names no number. */
export const DropsOtherTextOnTheWayOut: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult = { text: "", calls: 0 };

		const menu = within(await openMenu(canvasElement));
		await userEvent.type(menu.getByLabelText("From"), "large");
		await userEvent.click(canvasElement.ownerDocument.body);
		await waitForClose();
		const reopened = within(await openMenu(canvasElement));
		const result = {
			text: reopened.getByLabelText<HTMLInputElement>("From").value,
			calls: (args.onRangeChange as ReturnType<typeof fn>).mock.calls.length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Escape closes the menu and drops the text. */
export const EscapeDropsTheText: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult = 0;

		const menu = within(await openMenu(canvasElement));
		await userEvent.type(menu.getByLabelText("From"), "1.5B{Escape}");
		await waitForClose();
		const result = (args.onRangeChange as ReturnType<typeof fn>).mock.calls
			.length;

		await expect(result).toBe(expectedResult);
	},
};

/** Text that names no number. An error line asks for an amount, and no filter is set. */
export const RefusesOtherText: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult = {
			error: "Write an amount such as 1.5B or 300M.",
			calls: 0,
		};

		const menu = within(await openMenu(canvasElement));
		await userEvent.type(menu.getByLabelText("From"), "large{Enter}");
		const result = {
			error: menu.getByRole("alert").textContent,
			calls: (args.onRangeChange as ReturnType<typeof fn>).mock.calls.length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The first change of the text removes the error line, and the line stays away while the reader types. */
export const DropsTheErrorOnNewText: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = null;

		const menu = within(await openMenu(canvasElement));
		const from = menu.getByLabelText("From");
		await userEvent.type(from, "large{Enter}");
		await userEvent.clear(from);
		await userEvent.type(from, "1.");
		const result = menu.queryByRole("alert");

		await expect(result).toBe(expectedResult);
	},
};

/** A field without ready-made ranges offers only the two text fields. */
export const WithoutReadyMadeRanges: Story = {
	args: { field: "netIncomeTtm" },
	play: async ({ canvasElement }) => {
		const expectedResult = ["Clear", "Show 7"];

		const menu = within(await openMenu(canvasElement));
		const result = menu
			.getAllByRole("button")
			.map((button) => button.textContent);

		await expect(result).toEqual(expectedResult);
	},
};
