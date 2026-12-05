import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";

import type { PeriodView } from "@/lib/company/tabs";
import { PeriodSwitch } from "./PeriodSwitch";

/** The Annual / Quarterly switch of Overview and Financials. Annual is the default. */
const meta: Meta<typeof PeriodSwitch> = {
	title: "Company/PeriodSwitch",
	component: PeriodSwitch,
	tags: ["autodocs"],
	args: { value: "annual", onChange: fn() },
	render: function Render({ value: initial, onChange }) {
		const [value, setValue] = useState<PeriodView>(initial);
		return (
			<PeriodSwitch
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
type Story = StoryObj<typeof PeriodSwitch>;

/** Annual is pressed, in the light theme. */
export const Annual: Story = {
	globals: { theme: "light" },
};

/** Quarterly is pressed, in the dark theme. */
export const Quarterly: Story = {
	args: { value: "quarterly" },
	globals: { theme: "dark" },
};

/** Play test: pressing Quarterly reports the quarterly view once. */
export const PressQuarterly: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = [["quarterly"]];

		await userEvent.click(canvas.getByRole("button", { name: "Quarterly" }));
		const result = (args.onChange as ReturnType<typeof fn>).mock.calls;

		await expect(result).toEqual(expectedResult);
	},
};
