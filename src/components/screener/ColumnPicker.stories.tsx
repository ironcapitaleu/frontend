import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { ColumnPicker, type ColumnPickerProps } from "./ColumnPicker";
import { DEFAULT_COLUMNS, toggleColumn } from "./ScreenerTable.logic";

/** Holds the columns, so a story reacts to the menu as the screener does. */
function StatefulColumnPicker({
	columns: initial,
	onToggle,
	...props
}: ColumnPickerProps) {
	const [columns, setColumns] = React.useState(initial);
	return (
		<ColumnPicker
			{...props}
			columns={columns}
			onToggle={(field) => {
				onToggle(field);
				setColumns((previous) => toggleColumn(previous, field));
			}}
		/>
	);
}

/** The menu that sets which figures the table of the screener shows. */
const meta: Meta<typeof ColumnPicker> = {
	title: "Screener/ColumnPicker",
	component: ColumnPicker,
	tags: ["autodocs"],
	render: (args) => (
		<div className="flex min-h-[640px] items-start justify-end">
			<StatefulColumnPicker {...args} />
		</div>
	),
	args: { columns: DEFAULT_COLUMNS, onToggle: fn() },
	argTypes: { columns: { control: { disable: true } } },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** Waits until `item` has the focus. The menu moves the focus a frame after a key, so an early key misses `item`. */
const focusOn = (item: HTMLElement) =>
	waitFor(() => {
		if (document.activeElement !== item)
			throw new Error(`No focus on "${item.textContent}"`);
	});

/** The menu is closed. */
export const Default: Story = {};

/** The open menu. The nine default columns carry a check mark, and the other six do not. */
export const Open: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = { shown: 9, hidden: 6 };

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Columns" }),
		);
		const items = await screen.findAllByRole("menuitemcheckbox");
		const shown = items.filter((item) => item.ariaChecked === "true").length;
		const result = { shown, hidden: items.length - shown };

		await expect(result).toEqual(expectedResult);
	},
};

/** The keyboard turns two columns on, one after the other, and the menu stays open. */
export const KeyboardTurnsColumnsOn: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult = [["sharesOutstanding"], ["equity"]];

		within(canvasElement).getByRole("button", { name: "Columns" }).focus();
		await userEvent.keyboard("{Enter}");
		const items = await screen.findAllByRole("menuitemcheckbox");
		await focusOn(items[0]);
		await userEvent.keyboard("{End}");
		await focusOn(items[items.length - 1]);
		await userEvent.keyboard("{Enter}{ArrowUp}");
		await focusOn(items[items.length - 2]);
		await userEvent.keyboard("{Enter}");
		const result = (args.onToggle as ReturnType<typeof fn>).mock.calls;

		await expect(result).toEqual(expectedResult);
	},
};
