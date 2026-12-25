import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { fakeUsage } from "../../test/fixtures/usage/usage";
import { UsageChart } from "./UsageChart";

/** The API calls per day. The numbers are sample data. */
const meta: Meta<typeof UsageChart> = {
	title: "Components/Account/UsageChart",
	component: UsageChart,
	tags: ["autodocs"],
	args: { days: fakeUsage.days },
};

export default meta;
type Story = StoryObj<typeof UsageChart>;

/** The calls of 30 days. The keyboard shows the calls and the weekday of a day. */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "API calls12025 Nov · Wednesday";

		await userEvent.tab();
		await userEvent.tab();

		await waitFor(() => {
			const result = canvasElement.querySelector(
				'[data-slot="period-tooltip"]',
			);
			expect(result).toHaveTextContent(expectedResult);
		});
	},
};

/** The last day draws in ink. */
export const LastDayInInk: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "var(--primary)";

		await waitFor(() => {
			const result = canvasElement.querySelector('[data-period="29"]');
			expect(result).toHaveAttribute("fill", expectedResult);
		});
	},
};

/** "Data" shows a table, the newest day first. */
export const Data: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const expectedResult = ["24 Dec", "23 Dec", "22 Dec"];

		await userEvent.click(canvas.getByRole("button", { name: "Data" }));
		const result = canvas
			.getAllByRole("columnheader", { name: /Dec/ })
			.slice(0, 3)
			.map((header) => header.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** One day has a thousand times the calls of the others. Each bar still shows. */
export const VeryDifferentDays: Story = {
	args: {
		days: fakeUsage.days.map(({ day }, index) => ({
			day,
			calls: index === 12 ? 480_000 : (index % 4) * 90,
		})),
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "Small parts draw taller than their value.";

		const result = canvasElement;

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** One call in 30 days. The value axis names whole calls only. */
export const OneCall: Story = {
	args: {
		days: fakeUsage.days.map(({ day }, index) => ({
			day,
			calls: index === 20 ? 1 : 0,
		})),
	},
	play: async ({ canvasElement }) => {
		const expectedResult = ["0", "1"];

		await waitFor(() => {
			const ticks = canvasElement.querySelectorAll(
				".recharts-yAxis-tick-labels text",
			);
			const result = [...ticks]
				.map((tick) => tick.textContent)
				.filter((text) => text !== "");
			expect(result).toEqual(expectedResult);
		});
	},
};
