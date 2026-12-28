import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { expect, userEvent, within } from "storybook/test";

import type { UsageGateway } from "@/lib/usage/gateway";
import { alwaysFailingUsage } from "../../test/fixtures/usage/always-failing";
import { alwaysLoadedUsage } from "../../test/fixtures/usage/always-loaded";
import { fakeUsage } from "../../test/fixtures/usage/usage";
import { UsageSection } from "./UsageSection";

/** The API calls of an account. The numbers are sample data. */
const meta: Meta<typeof UsageSection> = {
	title: "Components/Account/UsageSection",
	component: UsageSection,
	tags: ["autodocs"],
	args: { now: new Date("2026-12-24T15:00:00Z") },
	decorators: [
		(Story) => (
			<MemoryRouter>
				<Story />
			</MemoryRouter>
		),
	],
};

export default meta;
type Story = StoryObj<typeof UsageSection>;

/** A gateway whose first load fails and whose later loads work. */
function workingLater(): UsageGateway {
	let source = alwaysFailingUsage();
	return {
		readUsage: () => {
			const answer = source.readUsage();
			source = alwaysLoadedUsage();
			return answer;
		},
	};
}

/** The calls loaded. */
export const Default: Story = {
	args: { gateway: alwaysLoadedUsage() },
	play: async ({ canvasElement }) => {
		const expectedResult = ["Today", "Calls per key", "Last 30 days"];

		const headings = await within(canvasElement).findAllByRole("heading");
		const result = headings.map((heading) => heading.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** No key and no call in the last 30 days, so the section has no list of keys and no chart. */
export const NoCallsYet: Story = {
	args: {
		gateway: alwaysLoadedUsage({
			...fakeUsage,
			days: fakeUsage.days.map(({ day }) => ({ day, calls: 0 })),
			sources: [],
			sourcesSince: null,
		}),
	},
	play: async ({ canvasElement }) => {
		const expectedResult = ["Today"];

		const headings = await within(canvasElement).findAllByRole("heading");
		const result = headings.map((heading) => heading.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** The calls load. */
export const Loading: Story = {
	args: { gateway: { readUsage: () => new Promise(() => {}) } },
	play: async ({ canvasElement }) => {
		const expectedResult = "Loading your usage";

		const result = within(canvasElement).getByRole("status");

		await expect(result).toHaveAccessibleName(expectedResult);
	},
};

/** The calls did not load. */
export const Failed: Story = { args: { gateway: alwaysFailingUsage() } };

/** "Try again" loads the calls, and the section takes the focus of the button. */
export const LoadedAfterRetry: Story = {
	render: function WithNewGateway({ now }) {
		const [gateway] = useState(workingLater);
		return <UsageSection gateway={gateway} now={now} />;
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await userEvent.click(
			await canvas.findByRole("button", { name: "Try again" }),
		);
		await canvas.findByRole("meter");
		const result = canvas.getByRole("region", { name: "API usage" });

		await expect(result).toHaveFocus();
	},
};
