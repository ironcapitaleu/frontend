import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, within } from "storybook/test";

import { PeriodMenu } from "./PeriodMenu";

const YEARS = [
	{ endsOn: "2025-09-27", label: "FY2025" },
	{ endsOn: "2024-09-28", label: "FY2024" },
	{ endsOn: "2023-09-30", label: "FY2023" },
];

/** The menu that chooses the fiscal year or the quarter of a card on the company page. */
const meta: Meta<typeof PeriodMenu> = {
	title: "Company/PeriodMenu",
	component: PeriodMenu,
	tags: ["autodocs"],
	args: {
		label: "Fiscal year of the flow",
		periods: YEARS,
		value: "2025-09-27",
		onChange: fn(),
	},
	render: function Render({ value: initial, onChange, ...props }) {
		const [value, setValue] = useState(initial);
		return (
			<PeriodMenu
				{...props}
				value={value}
				onChange={(next) => {
					setValue(next);
					onChange(next);
				}}
			/>
		);
	},
};

export default meta;
type Story = StoryObj<typeof PeriodMenu>;

/** The button names the newest year, in the light theme. */
export const NewestYear: Story = {
	globals: { theme: "light" },
};

/** The button names an older year, in the dark theme. */
export const OlderYear: Story = {
	args: { value: "2023-09-30" },
	globals: { theme: "dark" },
};

/** Play test: the first press opens the list, and a pick reports the end of the year. */
export const PickYear: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = [["2024-09-28"]];

		await userEvent.click(canvas.getByRole("combobox"));
		await userEvent.click(
			await screen.findByRole("option", { name: "FY2024" }),
		);
		const result = (args.onChange as ReturnType<typeof fn>).mock.calls;

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the first Arrow Down key opens the list, as it does on every select. */
export const OpenWithKeyboard: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = ["FY2025", "FY2024", "FY2023"];

		within(canvasElement).getByRole("combobox").focus();
		await userEvent.keyboard("{ArrowDown}");
		const list = await screen.findByRole("listbox");
		const result = within(list)
			.getAllByRole("option")
			.map((option) => option.textContent);

		await expect(result).toEqual(expectedResult);
	},
};
