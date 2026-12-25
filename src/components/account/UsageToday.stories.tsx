import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, within } from "storybook/test";

import type { ApiUsage } from "@/lib/usage/gateway";
import { fakeUsage } from "../../test/fixtures/usage/usage";
import { UsageToday } from "./UsageToday";

/** The sample usage with another number of calls today. */
const withCallsToday = (calls: number): ApiUsage => ({
	...fakeUsage,
	days: fakeUsage.days.map((day, index) =>
		index === fakeUsage.days.length - 1 ? { ...day, calls } : day,
	),
});

/** The calls of today. The calls and the limit are sample data. */
const meta: Meta<typeof UsageToday> = {
	title: "Components/Account/UsageToday",
	component: UsageToday,
	tags: ["autodocs"],
	args: { usage: fakeUsage, now: new Date("2026-12-24T15:00:00Z") },
	decorators: [
		(Story) => (
			<MemoryRouter>
				<Story />
			</MemoryRouter>
		),
	],
};

export default meta;
type Story = StoryObj<typeof UsageToday>;

/** Some calls are left. */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "342 of 1,234 API calls";

		const result = within(canvasElement).getByRole("meter");

		await expect(result).toHaveAttribute("aria-valuetext", expectedResult);
	},
};

/** One call against a high limit still draws a mark. */
export const OneCall: Story = {
	args: { usage: { ...withCallsToday(1), dailyLimit: 1_000_000 } },
	play: async ({ canvasElement }) => {
		const expectedResult = 8;

		const meter = within(canvasElement).getByRole("meter");
		const mark = meter.firstElementChild?.firstElementChild;
		const result = mark?.getBoundingClientRect().width;

		await expect(result).toBeGreaterThanOrEqual(expectedResult);
	},
};

/** The account used every call of today. */
export const NoCallsLeft: Story = {
	args: { usage: withCallsToday(1234) },
	play: async ({ canvasElement }) => {
		const expectedResult = "/account/billing";

		const result = within(canvasElement).getByRole("link", {
			name: "See plans",
		});

		await expect(result).toHaveAttribute("href", expectedResult);
	},
};

/** The account made no call in the last 30 days. */
export const NoCallsYet: Story = {
	args: {
		usage: {
			...fakeUsage,
			days: fakeUsage.days.map(({ day }) => ({ day, calls: 0 })),
		},
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "/account/api-keys";

		const result = within(canvasElement).getByRole("link", {
			name: "Create key",
		});

		await expect(result).toHaveAttribute("href", expectedResult);
	},
};

/** No call today, but calls on earlier days. */
export const NoCallsToday: Story = {
	args: { usage: withCallsToday(0) },
	play: async ({ canvasElement }) => {
		const expectedResult =
			"The count starts again at 00:00 UTC, in 9 hours. All your keys share it.";

		const result = canvasElement;

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The plan has no API calls. */
export const NoApiCalls: Story = {
	args: { usage: { ...fakeUsage, dailyLimit: null } },
	play: async ({ canvasElement }) => {
		const expectedResult = "Your plan has no API calls.";

		const result = canvasElement;

		await expect(result).toHaveTextContent(expectedResult);
	},
};
