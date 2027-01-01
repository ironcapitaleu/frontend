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

/** The token that paints the bar, or `undefined` if no known bar color matches. */
function barToken(canvasElement: HTMLElement) {
	const track = within(canvasElement).getByRole("meter").firstElementChild;
	const bar = track?.firstElementChild;
	if (!track || !bar) return undefined;
	const probe = track.appendChild(document.createElement("span"));
	const token = ["primary", "warning", "destructive"].find((name) => {
		probe.style.backgroundColor = `var(--${name})`;
		return (
			getComputedStyle(probe).backgroundColor ===
			getComputedStyle(bar).backgroundColor
		);
	});
	probe.remove();
	return token;
}

/** The text about the calls left, and the token that paints the bar. */
const warningIn = (canvasElement: HTMLElement) => ({
	text: within(canvasElement).getByText(/left today/).textContent,
	bar: barToken(canvasElement),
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

/** One call below 80% of the limit, the card does not warn yet. */
export const BelowTheWarning: Story = {
	args: { usage: { ...withCallsToday(799), dailyLimit: 1000 } },
	play: async ({ canvasElement }) => {
		const expectedResult = { text: "201 calls left today.", bar: "primary" };

		const result = warningIn(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** From 80% of the limit, the bar is yellow and the text warns. */
export const AlmostUsedUp: Story = {
	args: { usage: { ...withCallsToday(800), dailyLimit: 1000 } },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			text: "Almost used up. 200 calls left today.",
			bar: "warning",
		};

		const result = warningIn(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** One call is left, so the text has the singular. */
export const OneCallLeft: Story = {
	args: { usage: withCallsToday(1233) },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			text: "Almost used up. 1 call left today.",
			bar: "warning",
		};

		const result = warningIn(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** The account used every call of today, so the bar is red. */
export const NoCallsLeft: Story = {
	args: { usage: withCallsToday(1234) },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			text: "No calls left today. The API answers with an error until 00:00 UTC, in 9 hours. The website still works.",
			bar: "destructive",
		};

		const text = within(canvasElement).getByText("No calls left today.");
		const result = {
			text: text.parentElement?.textContent,
			bar: barToken(canvasElement),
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
			"You can make 56 calls per minute at most. The count starts again at 00:00 UTC, in 9 hours. All your keys and connected apps, such as Claude, share it.";

		const result = canvasElement;

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The plan has no API calls. The text stays the same after the reset. */
export const NoApiCalls: Story = {
	args: {
		usage: { ...fakeUsage, dailyLimit: null, minuteLimit: null },
		now: new Date("2026-12-25T02:00:00Z"),
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "TodayYour plan has no API calls.";

		const result = canvasElement.textContent;

		await expect(result).toBe(expectedResult);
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
