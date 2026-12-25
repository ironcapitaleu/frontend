import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, within } from "storybook/test";

import type { ApiUsage } from "@/lib/usage/gateway";
import { commaToDigitWidth } from "../../test/commaWidth";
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

/** The comma of a long count is narrower than a digit, so it does not split the number. */
export const ManyCallsWithANarrowComma: Story = {
	args: { usage: { ...withCallsToday(1_234), dailyLimit: 5_000 } },
	play: async ({ canvasElement }) => {
		await document.fonts.ready;

		const expectedResult = 0.5;

		const result = commaToDigitWidth(within(canvasElement).getByText("1,234"));

		await expect(result).toBeLessThan(expectedResult);
	},
};

/** The account used every call of today. */
export const NoCallsLeft: Story = {
	args: { usage: withCallsToday(1234) },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const expectedResult = {
			text: "No calls left today. The API answers with an error until 00:00 UTC, in 9 hours. The website still works.",
			plans: "/account/billing",
		};

		const result = {
			text: canvas.getByText("No calls left today.").parentElement?.textContent,
			plans: canvas.getByRole("link").getAttribute("href"),
		};

		await expect(result).toEqual(expectedResult);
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
			name: "API keys",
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

/** The plan has no API calls. The text stays the same after the reset. */
export const NoApiCalls: Story = {
	args: {
		usage: { ...fakeUsage, dailyLimit: null },
		now: new Date("2026-12-25T02:00:00Z"),
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const expectedResult = {
			text: "Your plan has no API calls.",
			plans: "/account/billing",
		};

		const result = {
			text: canvas.getByText(/no API calls/).textContent,
			plans: canvas
				.getByRole("link", { name: "See plans" })
				.getAttribute("href"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The count started again after the load, so the old count goes away. */
export const AfterTheReset: Story = {
	args: { now: new Date("2026-12-25T02:00:00Z") },
	play: async ({ canvasElement }) => {
		const expectedResult =
			"TodayThe count started again at 00:00 UTC. Reload the page to see the calls of today.";

		const result = canvasElement.textContent;

		await expect(result).toBe(expectedResult);
	},
};
