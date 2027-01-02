import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";

import {
	Area as RechartsArea,
	AreaChart,
	Bar as RechartsBar,
	BarChart,
	CartesianGrid,
	Line as RechartsLine,
	LineChart,
	XAxis,
	YAxis,
} from "recharts";

import { FailedPageLoad } from "@/lib/pages/pageOnDemand";
import {
	ChartContainer,
	ChartLegend,
	ChartLegendContent,
	ChartTooltip,
	ChartTooltipContent,
	type ChartConfig,
} from "./chart";

type ChartStoryArgs = {
	chartType: "area" | "bar" | "line";
	showGrid: boolean;
	showYAxis: boolean;
	showLegend: boolean;
	showTooltip: boolean;
	tooltipIndicator: "dot" | "line" | "dashed";
};

const chartData = [
	{ month: "Jan", revenue: 1860, orders: 120 },
	{ month: "Feb", revenue: 3050, orders: 180 },
	{ month: "Mar", revenue: 2370, orders: 160 },
	{ month: "Apr", revenue: 730, orders: 90 },
	{ month: "May", revenue: 2090, orders: 140 },
	{ month: "Jun", revenue: 2140, orders: 150 },
];

const config: ChartConfig = {
	revenue: {
		label: "Revenue",
		color: "var(--color-chart-1)",
	},
	orders: {
		label: "Orders",
		color: "var(--color-chart-2)",
	},
};

function ChartStory({
	chartType,
	showGrid,
	showYAxis,
	showLegend,
	showTooltip,
	tooltipIndicator,
}: ChartStoryArgs) {
	const common = {
		grid: showGrid ? <CartesianGrid vertical={false} /> : null,
		xAxis: <XAxis dataKey="month" tickLine={false} axisLine={false} />,
		yAxis: showYAxis ? <YAxis tickLine={false} axisLine={false} /> : null,
		tooltip: showTooltip ? (
			<ChartTooltip
				content={<ChartTooltipContent indicator={tooltipIndicator} />}
			/>
		) : null,
		legend: showLegend ? (
			<ChartLegend content={<ChartLegendContent />} />
		) : null,
	};

	const chart =
		chartType === "area" ? (
			<AreaChart data={chartData} margin={{ left: 12, right: 12 }}>
				{common.grid}
				{common.xAxis}
				{common.yAxis}
				{common.tooltip}
				{common.legend}

				<RechartsArea
					type="monotone"
					dataKey="revenue"
					stroke="var(--color-revenue)"
					fill="var(--color-revenue)"
					fillOpacity={0.25}
					strokeWidth={2}
				/>
				<RechartsArea
					type="monotone"
					dataKey="orders"
					stroke="var(--color-orders)"
					fill="var(--color-orders)"
					fillOpacity={0.15}
					strokeWidth={2}
				/>
			</AreaChart>
		) : chartType === "bar" ? (
			<BarChart data={chartData} margin={{ left: 12, right: 12 }}>
				{common.grid}
				{common.xAxis}
				{common.yAxis}
				{common.tooltip}
				{common.legend}

				<RechartsBar dataKey="revenue" fill="var(--color-revenue)" radius={4} />
				<RechartsBar dataKey="orders" fill="var(--color-orders)" radius={4} />
			</BarChart>
		) : (
			<LineChart data={chartData} margin={{ left: 12, right: 12 }}>
				{common.grid}
				{common.xAxis}
				{common.yAxis}
				{common.tooltip}
				{common.legend}

				<RechartsLine
					type="monotone"
					dataKey="revenue"
					stroke="var(--color-revenue)"
					strokeWidth={2}
					dot={false}
				/>
				<RechartsLine
					type="monotone"
					dataKey="orders"
					stroke="var(--color-orders)"
					strokeWidth={2}
					dot={false}
				/>
			</LineChart>
		);

	return (
		<div className="max-w-3xl">
			<ChartContainer config={config}>{chart}</ChartContainer>
		</div>
	);
}

/**
 * A generic `Chart` component.
 * A `Chart` is a visual component that represents data graphically to help users quickly understand patterns, trends, and comparisons.
 * Use a `Chart` when you want to communicate insights or relationships in data more effectively than raw numbers, such as trends over time, distributions, or comparisons between values.
 * A `Chart` is not inherently interactive, but it can become interactive when enhanced with features like tooltips, hover states, filtering, zooming, or selection.
 */
const meta: Meta<typeof ChartStory> = {
	title: "Components/Chart",
	component: ChartStory,
	tags: ["autodocs"],
	parameters: {},
	args: {
		chartType: "area",
		showGrid: true,
		showYAxis: false,
		showLegend: true,
		showTooltip: true,
		tooltipIndicator: "dot",
	},
	argTypes: {
		chartType: { control: "inline-radio", options: ["area", "bar", "line"] },
		showGrid: { control: "boolean" },
		showYAxis: { control: "boolean" },
		showLegend: { control: "boolean" },
		showTooltip: { control: "boolean" },
		tooltipIndicator: {
			control: "inline-radio",
			options: ["dot", "line", "dashed"],
		},
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Interactive playground for the Chart component.
 */

// ==========================================
// PLAYGROUND
// ==========================================

export const Playground: Story = {
	render: (args) => <ChartStory {...args} />,
};

// ==========================================
// CHART TYPE STORIES
// ==========================================

export const Area: Story = {
	render: (args) => <ChartStory {...args} />,
	args: {
		chartType: "area",
	},
	argTypes: {
		chartType: { control: { disable: true } },
	},
};

export const Bar: Story = {
	render: (args) => <ChartStory {...args} />,
	args: {
		chartType: "bar",
	},
	argTypes: {
		chartType: { control: { disable: true } },
	},
};

export const Line: Story = {
	render: (args) => <ChartStory {...args} />,
	args: {
		chartType: "line",
	},
	argTypes: {
		chartType: { control: { disable: true } },
	},
};

// ==========================================
// OPTION STORIES
// ==========================================

export const Minimal: Story = {
	render: (args) => <ChartStory {...args} />,
	args: {
		chartType: "area",
		showGrid: false,
		showYAxis: false,
		showLegend: false,
		showTooltip: false,
	},
	argTypes: {
		chartType: { control: { disable: true } },
		showGrid: { control: { disable: true } },
		showYAxis: { control: { disable: true } },
		showLegend: { control: { disable: true } },
		showTooltip: { control: { disable: true } },
	},
};

export const DashedTooltipIndicator: Story = {
	render: (args) => <ChartStory {...args} />,
	args: {
		chartType: "line",
		tooltipIndicator: "dashed",
	},
	argTypes: {
		chartType: { control: { disable: true } },
		tooltipIndicator: { control: { disable: true } },
	},
};

// ==========================================
// ADDITIONAL EXAMPLES
// ==========================================

/** Charts two screens down, which mount on a press. */
function ChartsBelowTheScreen({ count }: { count: number }) {
	const [isShown, setIsShown] = useState(false);
	return (
		<div>
			<button type="button" onClick={() => setIsShown(true)}>
				Show the charts
			</button>
			<div className="h-[200vh]" />
			{isShown &&
				Array.from({ length: count }, (_, index) => (
					<ChartContainer
						// biome-ignore lint/suspicious/noArrayIndexKey: the charts are equal and never change places.
						key={index}
						config={config}
						className="aspect-auto h-64 w-96"
					>
						<BarChart data={chartData}>
							<RechartsBar dataKey="revenue" isAnimationActive={false} />
						</BarChart>
					</ChartContainer>
				))}
		</div>
	);
}

/** Throws the error of a chart whose code is missing. */
function MissingCode(): never {
	throw new FailedPageLoad("404");
}

/** The code of the charts did not load. A short text takes the place of the chart, and the page stays. */
export const CodeDidNotLoad: Story = {
	render: () => (
		<ChartContainer config={{}} className="h-64 w-full">
			<MissingCode />
		</ChartContainer>
	),
	parameters: { controls: { disable: true } },
	play: async ({ canvasElement }) => {
		const expectedResult = "The chart did not load. Reload the page.";

		const result = await waitFor(() => {
			const text = canvasElement.querySelector("[data-chart-failed]");
			if (!text) throw new Error("The chart has not failed yet");
			return text.textContent;
		});

		await expect(result).toBe(expectedResult);
	},
};

/** The docs page shows these stories in a frame, so their empty screens leave no gap. */
const BELOW_THE_SCREEN = {
	controls: { disable: true },
	docs: { story: { inline: false, iframeHeight: 320 } },
};

/**
 * A chart below the screen waits for its turn. A print draws it at once, because the browser prints
 * right after the event `beforeprint`.
 */
export const PrintDrawsAWaitingChart: Story = {
	render: () => <ChartsBelowTheScreen count={1} />,
	parameters: BELOW_THE_SCREEN,
	play: async ({ canvasElement }) => {
		const countBars = () =>
			canvasElement.querySelectorAll(".recharts-bar-rectangle").length;
		canvasElement.querySelector("button")?.click();
		// React renders the press in a microtask. The turn of the chart is a task, so it still waits.
		await Promise.resolve();

		const expectedResult = { waiting: 0, printed: chartData.length };

		const waiting = countBars();
		window.dispatchEvent(new Event("beforeprint"));
		const result = { waiting, printed: countBars() };

		await expect(result).toEqual(expectedResult);
	},
};

/** Charts below the screen draw one at a time, so the page answers a press between two charts. */
export const WaitingChartsDrawOneAtATime: Story = {
	render: () => <ChartsBelowTheScreen count={3} />,
	parameters: BELOW_THE_SCREEN,
	play: async ({ canvasElement }) => {
		const expectedResult = [1, 2, 3];

		const result: number[] = [];
		const observer = new MutationObserver(() => {
			const drawn = canvasElement.querySelectorAll(
				".recharts-responsive-container",
			).length;
			if (drawn > 0 && result.at(-1) !== drawn) result.push(drawn);
		});
		observer.observe(canvasElement, { childList: true, subtree: true });
		canvasElement.querySelector("button")?.click();
		await waitFor(() => {
			if (result.at(-1) !== 3) throw new Error("A chart still waits");
		});
		observer.disconnect();

		await expect(result).toEqual(expectedResult);
	},
};
