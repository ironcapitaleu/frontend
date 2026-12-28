import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import type { ApiUsage, SourceUsage } from "../../lib/usage/gateway";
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

const [script, connectedApps, oldLaptop, testServer] = fakeUsage.sources;

/** The usage of an account that made `calls` calls today, and none before. */
function onlyToday(calls: number, source: SourceUsage): ApiUsage {
	const days = fakeUsage.days.map(({ day }, index, all) => ({
		day,
		calls: index === all.length - 1 ? calls : 0,
	}));
	return {
		...fakeUsage,
		days,
		sources: [{ ...source, callsToday: source.calls }],
		sourcesSince: days[days.length - 1].day,
	};
}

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
		const result = names.map((name) => name.innerText);

		await expect(result).toEqual(expectedResult);
	},
};

/** The account made calls before the first day of the counts, so the text names the day. */
export const EarlierCalls: Story = {
	args: { usage: fakeUsage },
	play: async ({ canvasElement }) => {
		const expectedResult =
			/The counts per key start on 19 Dec 2026, so earlier calls/;

		const result = within(canvasElement).getByText(/All keys/);

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** On the first day of the counts, the account also made calls before their start. */
export const UncountedCallsOnTheFirstDay: Story = {
	args: { usage: onlyToday(1200, script) },
	play: async ({ canvasElement }) => {
		const expectedResult = /The counts per key start on 24 Dec 2026/;

		const result = within(canvasElement).getByText(/All keys/);

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The account made its calls before the counts started, so the key has none. */
export const NoCountYet: Story = {
	args: {
		usage: { ...fakeUsage, sources: [testServer], sourcesSince: null },
	},
	play: async ({ canvasElement }) => {
		const expectedResult = /Your calls so far have no count per key\./;

		const result = within(canvasElement).getByText(/All keys/);

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** Each call has a count per key, so the text names no day. */
export const OneKey: Story = {
	args: { usage: onlyToday(script.calls, script) },
	play: async ({ canvasElement }) => {
		const expectedResult = /The counts per key start/;

		const result = within(canvasElement).getByText(/All keys/);

		await expect(result).not.toHaveTextContent(expectedResult);
	},
};

/** The only key hit both limits. */
export const LimitHits: Story = {
	args: { usage: onlyToday(oldLaptop.calls, oldLaptop) },
};

/** Only connected apps, such as Claude, made calls. */
export const OnlyConnectedApps: Story = {
	args: { usage: onlyToday(connectedApps.calls, connectedApps) },
};

/** On a phone, the limit hits stand under the name. */
export const Mobile: Story = {
	args: { usage: fakeUsage },
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const result = within(canvasElement).getByText("Minute limit hits: 14");

		await expect(result).toBeVisible();
	},
};

/** The plan has no API calls, so the text names no shared limits. */
export const NoApiCalls: Story = {
	args: { usage: { ...fakeUsage, dailyLimit: null, minuteLimit: null } },
	play: async ({ canvasElement }) => {
		const expectedResult = null;

		const result = within(canvasElement).queryByText(/share the limits/);

		await expect(result).toBe(expectedResult);
	},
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
