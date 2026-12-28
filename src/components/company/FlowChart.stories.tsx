import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";

import { overlappingLabels } from "../../test/flowLabels";
import { FlowChart, FlowTable } from "./FlowChart";
import { buildFlow } from "./flow";

/** Writes an amount in billions of dollars, such as `$112.1B`. */
function formatBillions(value: number): string {
	return `$${(value / 1e9).toFixed(1)}B`;
}

function node(key: string, name: string, color: string) {
	return { key, name, color };
}

function link(from: string, to: string, billions: number, color: string) {
	return { from, to, value: billions * 1e9, color };
}

const MUTED = "var(--muted-foreground)";

/** Three segments, one of them tiny, that flow through the revenue into costs and income. */
const flow = buildFlow(
	[
		node("cloud", "Cloud", "var(--chart-1)"),
		node("ads", "Advertising", "var(--chart-2)"),
		node("bets", "Other bets", "var(--chart-3)"),
		node("revenue", "Total revenue", "var(--foreground)"),
		node("income", "Operating income", "var(--positive)"),
		node("costs", "Costs and expenses", MUTED),
	],
	[
		link("cloud", "revenue", 60, "var(--chart-1)"),
		link("ads", "revenue", 39.9, "var(--chart-2)"),
		link("bets", "revenue", 0.1, "var(--chart-3)"),
		link("revenue", "income", 30, "var(--positive)"),
		link("revenue", "costs", 70, MUTED),
	],
);

/** Three small sources with long names below a large one. */
const longNameFlow = buildFlow(
	[
		node("cloud", "Cloud", "var(--chart-1)"),
		node("a", "Corporate and unallocated items", "var(--chart-2)"),
		node("b", "Hedging gains and losses of the year", "var(--chart-3)"),
		node("c", "Other and eliminations", MUTED),
		node("revenue", "Total revenue", "var(--foreground)"),
	],
	[
		link("cloud", "revenue", 99.7, "var(--chart-1)"),
		link("a", "revenue", 0.1, "var(--chart-2)"),
		link("b", "revenue", 0.1, "var(--chart-3)"),
		link("c", "revenue", 0.1, MUTED),
	],
);

/** An operating loss that pays for the costs above the revenue. */
const lossFlow = buildFlow(
	[
		node("cloud", "Cloud", "var(--chart-1)"),
		node("ads", "Advertising", "var(--chart-2)"),
		node("revenue", "Total revenue", "var(--foreground)"),
		node("loss", "Operating loss", "var(--negative)"),
		node("costs", "Costs and expenses", MUTED),
	],
	[
		link("cloud", "revenue", 60, "var(--chart-1)"),
		link("ads", "revenue", 40, "var(--chart-2)"),
		link("revenue", "costs", 100, MUTED),
		link("loss", "costs", 20, "var(--negative)"),
	],
);

/**
 * Amounts that flow from left to right (DESIGN.md §3 "Flows"). The company
 * page draws the revenue of the segments with it, down to the net income.
 * The amounts here are made up.
 */
const meta: Meta<typeof FlowChart> = {
	title: "Company/FlowChart",
	component: FlowChart,
	tags: ["autodocs"],
	args: {
		flow,
		label: "Revenue flow by segment, FY2025",
		period: "FY2025",
		format: formatBillions,
		whole: 100e9,
		wholeName: "revenue",
	},
	decorators: [
		(Story) => (
			<div className="bg-card p-4">
				<Story />
			</div>
		),
	],
};

export default meta;
type Story = StoryObj<typeof FlowChart>;

/** Waits until the chart draws the item with `key`, and returns its mark. */
function mark(canvasElement: HTMLElement, key: string): Promise<Element> {
	return waitFor(() => {
		const found = canvasElement.querySelector(`[data-flow-item="${key}"]`);
		if (found === null) throw new Error(`No mark for ${key} has drawn yet`);
		return found;
	});
}

/** Returns the lines of the tooltip, or `null` when none shows. */
function tooltip(canvasElement: HTMLElement): (string | null)[] | null {
	const shown = canvasElement.querySelector('[data-slot="flow-tooltip"]');
	return shown ? [...shown.children].map((line) => line.textContent) : null;
}

/**
 * Play test: the revenue of "Other bets" is a thousandth of the total. Its node
 * and its link draw 3 px, and a note under the chart says so.
 */
export const SmallFlow: Story = {
	play: async ({ canvasElement }) => {
		const bets = await mark(canvasElement, "bets");

		const expectedResult = { height: "3", note: true };

		const result = {
			height: bets.querySelector("rect")?.getAttribute("height"),
			note:
				canvasElement.querySelector('[data-slot="chart-raised-note"]') !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** An operating loss is a source that pays for the costs above the revenue. */
export const OperatingLoss: Story = { args: { flow: lossFlow } };

/** Play test: small neighbors with long names keep their labels apart. */
export const LongNames: Story = {
	args: { flow: longNameFlow },
	play: async ({ canvasElement }) => {
		await mark(canvasElement, "c");

		const expectedResult: string[] = [];

		const result = overlappingLabels(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: on a phone, the names wrap to more lines, and the plot grows to keep the labels apart. */
export const LongNamesOnPhone: Story = {
	...LongNames,
	parameters: {
		viewport: {
			options: {
				phone: {
					name: "Phone",
					styles: { width: "390px", height: "844px" },
					type: "mobile",
				},
			},
		},
	},
	globals: { viewport: { value: "phone", isRotated: false } },
};

const LONG_ROW_NAME =
	"Subscriptions, platforms, and devices, including hardware and content sales";

/** Play test: the table on a phone. A long row label wraps, so it leaves room for the figures. */
export const TableLeavesRoomForTheFigures: Story = {
	args: {
		flow: buildFlow(
			[
				node("long", LONG_ROW_NAME, "var(--chart-1)"),
				node("revenue", "Total revenue", "var(--foreground)"),
			],
			[link("long", "revenue", 100, "var(--chart-1)")],
		),
	},
	parameters: LongNamesOnPhone.parameters,
	globals: LongNamesOnPhone.globals,
	render: (args) => <FlowTable {...args} />,
	play: async ({ canvasElement }) => {
		const expectedResult = true;

		const label = within(canvasElement).getByRole("rowheader", {
			name: LONG_ROW_NAME,
		});
		const result =
			label.getBoundingClientRect().width < (window.innerWidth * 2) / 3;

		await expect(result).toBe(expectedResult);
	},
};

/** The chart in the dark theme. */
export const Dark: Story = { globals: { theme: "dark" } };

/**
 * Play test: the pointer on a link shows its two ends, its amount, its share,
 * and the year. The items that the link does not touch fade.
 */
export const PointerReadsALink: Story = {
	play: async ({ canvasElement, step }) => {
		const link = await mark(canvasElement, "cloud>revenue");

		await step("show the tooltip", async () => {
			const expectedResult = [
				"Cloud → Total revenue",
				"$60.0B60.0% of revenue",
				"FY2025",
			];

			await fireEvent.pointerMove(link.querySelector("path") as Element, {
				pointerType: "mouse",
				clientX: 200,
				clientY: 200,
			});
			const result = tooltip(canvasElement);

			await expect(result).toEqual(expectedResult);
		});

		await step("fade the other items", async () => {
			const expectedResult = ["1", "0.4"];

			const result = ["cloud", "ads"].map((key) =>
				canvasElement
					.querySelector(`[data-flow-item="${key}"]`)
					?.getAttribute("opacity"),
			);

			await expect(result).toEqual(expectedResult);
		});
	},
};

/** Play test: a tap reads a node, and a tap outside the plot hides the tooltip. */
export const TapReadsANode: Story = {
	play: async ({ canvasElement, step }) => {
		const costs = await mark(canvasElement, "costs");

		await step("read the node", async () => {
			const expectedResult = "Costs and expenses";

			await fireEvent.pointerDown(costs, { pointerType: "touch" });
			await fireEvent.pointerLeave(costs, { pointerType: "touch" });
			const result = tooltip(canvasElement)?.[0];

			await expect(result).toBe(expectedResult);
		});

		await step("hide the tooltip", async () => {
			const expectedResult = null;

			await fireEvent.pointerDown(document.body, { pointerType: "touch" });
			const result = tooltip(canvasElement);

			await expect(result).toBe(expectedResult);
		});
	},
};

/**
 * Play test: `Tab` reads the first node, an arrow key moves to its link, and
 * `Escape` hides the tooltip. A screen reader hears each item.
 */
export const KeyboardReadsTheFlow: Story = {
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);
		await mark(canvasElement, "cloud");

		await step("read the first node on focus", async () => {
			const expectedResult = "Cloud: $60.0B, 60.0% of revenue";

			await userEvent.tab();
			const result = canvas.getByRole("status").textContent;

			await expect(result).toBe(expectedResult);
		});

		await step("move to its link", async () => {
			const expectedResult = "Cloud → Total revenue: $60.0B, 60.0% of revenue";

			await userEvent.keyboard("{ArrowRight}");
			const result = canvas.getByRole("status").textContent;

			await expect(result).toBe(expectedResult);
		});

		await step("wrap to the last item", async () => {
			const expectedResult = "Costs and expenses: $70.0B, 70.0% of revenue";

			await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
			const result = canvas.getByRole("status").textContent;

			await expect(result).toBe(expectedResult);
		});

		await step("hide the tooltip", async () => {
			const expectedResult = null;

			await userEvent.keyboard("{Escape}");
			const result = tooltip(canvasElement);

			await expect(result).toBe(expectedResult);
		});
	},
};

/** Play test: the Escape that hides the tooltip does nothing else on the page, such as leave feedback mode. */
export const EscapeStaysWithTheTooltip: Story = {
	play: async ({ canvasElement }) => {
		const cloud = await mark(canvasElement, "cloud");
		await userEvent.hover(cloud);

		const expectedResult = { hides: true, hidesAgain: false };

		const result = {
			hides: !fireEvent.keyDown(cloud, { key: "Escape" }),
			hidesAgain: !fireEvent.keyDown(cloud, { key: "Escape" }),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The same amounts as a table, which the "Data" button of the card shows. */
export const AsTable: Story = {
	render: (args) => <FlowTable {...args} />,
};

/** Play test: the chart gets narrower with its container. */
export const NarrowsWithItsContainer: Story = {
	play: async ({ canvasElement }) => {
		await mark(canvasElement, "cloud");
		const chart = canvasElement.querySelector<HTMLElement>(
			'[data-slot="flow-chart"]',
		);

		const expectedResult = "640";

		if (chart) chart.style.width = "640px";

		await waitFor(() =>
			expect(chart?.querySelector("svg")?.getAttribute("width")).toBe(
				expectedResult,
			),
		);
	},
};

/** Play test: Alt and an arrow key stay with the browser, which goes back a page. */
export const LeavesModifiedArrows: Story = {
	play: async ({ canvasElement }) => {
		await mark(canvasElement, "cloud");

		const expectedResult = true;

		// `fireEvent` returns false when a handler prevents the default action.
		const result = fireEvent.keyDown(
			within(canvasElement).getByRole("application"),
			{ key: "ArrowLeft", altKey: true },
		);

		await expect(await result).toBe(expectedResult);
	},
};

/** Play test: on a phone, a plot with `isWide` draws the desktop layout, so the labels of the sources sit left of their nodes. */
export const WideOnPhone: Story = {
	args: { isWide: true },
	decorators: [
		(Story) => (
			<div style={{ width: 720 }}>
				<Story />
			</div>
		),
	],
	parameters: LongNamesOnPhone.parameters,
	globals: LongNamesOnPhone.globals,
	play: async ({ canvasElement }) => {
		const expectedResult = "end";

		const label = await waitFor(() => {
			const text = canvasElement.querySelector("[data-flow-item] text");
			if (text === null) throw new Error("The flow did not draw yet");
			return text;
		});
		const result = label.getAttribute("text-anchor");

		await expect(result).toBe(expectedResult);
	},
};
