import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { fakeUsage } from "../../test/fixtures/usage/usage";
import { UsageBySource } from "./UsageBySource";

/** The API calls per key. The numbers are sample data. */
const meta: Meta<typeof UsageBySource> = {
	title: "Components/Account/UsageBySource",
	component: UsageBySource,
	tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof UsageBySource>;

const [script, connectedApps, oldLaptop] = fakeUsage.sources;

/** Three keys and the connected apps. One key is revoked, and two hit a limit. */
export const Default: Story = {
	args: { usage: fakeUsage },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"Screener script",
			"Connected apps",
			"Old laptop Revoked",
			"Test server",
		];

		const names = within(canvasElement).getAllByRole("rowheader");
		const result = names.map((name) =>
			[...name.childNodes]
				.filter((node) => !(node instanceof HTMLDivElement))
				.map((node) => node.textContent)
				.join(" "),
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** The account made calls before the first count per key, so the text names the day. */
export const EarlierCalls: Story = {
	args: { usage: fakeUsage },
	play: async ({ canvasElement }) => {
		const expectedResult = /The counts per key start on 20 Dec 2026\./;

		const result = within(canvasElement).getByText(/All keys/);

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** Each day with a call has a count per key, so the text names no day. */
export const OneKey: Story = {
	args: {
		usage: {
			...fakeUsage,
			sources: [script],
			sourcesSince: fakeUsage.days[0].day,
		},
	},
	play: async ({ canvasElement }) => {
		const expectedResult = /The counts per key start/;

		const result = within(canvasElement).getByText(/All keys/);

		await expect(result).not.toHaveTextContent(expectedResult);
	},
};

/** The only key hit both limits. */
export const LimitHits: Story = {
	args: { usage: { ...fakeUsage, sources: [oldLaptop] } },
};

/** Only connected apps, such as Claude, made calls. */
export const OnlyConnectedApps: Story = {
	args: { usage: { ...fakeUsage, sources: [connectedApps] } },
};

/** An account without a key and without a connected app gets no list. */
export const NoKey: Story = {
	args: { usage: { ...fakeUsage, sources: [], sourcesSince: null } },
	play: async ({ canvasElement }) => {
		const expectedResult = null;

		const result = within(canvasElement).queryByRole("table");

		await expect(result).toBe(expectedResult);
	},
};
