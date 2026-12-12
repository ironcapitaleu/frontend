import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { ChartWatermark } from "./ChartWatermark";

/** Example bars, in billions, from oldest to newest. */
const EXAMPLE_BARS = [260, 274, 366, 394, 383, 391] as const;

/** A plain bar chart that stands in for a real chart in the stories. */
function ExampleChart() {
	const highest = Math.max(...EXAMPLE_BARS);
	return (
		<div className="flex flex-col gap-1">
			<span className="text-sm font-semibold">[COMPANY] · Revenue</span>
			<span className="text-xs text-muted-foreground">
				Example data, in billions
			</span>
			<div className="mt-2 flex h-48 items-end gap-3">
				{EXAMPLE_BARS.map((value) => (
					<div
						key={value}
						className="flex-1 rounded-t-sm bg-chart-1"
						style={{ height: `${(value / highest) * 100}%` }}
					/>
				))}
			</div>
		</div>
	);
}

/**
 * The `ChartWatermark` marks a chart as Arkadic's. A strip under the chart
 * holds the logo, the source and the link. The mark beside the name sits
 * large over the chart in the text color at low opacity, so a crop through
 * the middle of the chart keeps a piece of it. Switch the theme in the toolbar for dark and light.
 */
const meta: Meta<typeof ChartWatermark> = {
	title: "Company/ChartWatermark",
	component: ChartWatermark,
	tags: ["autodocs"],
	args: {
		source: "SEC filings",
		link: "arkadic.com/companies/AAPL",
		children: <ExampleChart />,
	},
	decorators: [
		(Story) => (
			<div className="max-w-xl rounded-md border border-border p-4">
				<Story />
			</div>
		),
	],
};

export default meta;
type Story = StoryObj<typeof ChartWatermark>;

/** A bar chart with its watermark. The strip logo keeps the 120 px minimum of the inline lockup. */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		await document.fonts.ready;
		const stripLogo = canvasElement.querySelector("figcaption [role='img']");

		await expect(
			stripLogo?.getBoundingClientRect().width,
		).toBeGreaterThanOrEqual(120);
	},
};

/**
 * The left third of the same chart, as a crop would show it. Part of the
 * large logo stays.
 */
export const Cropped: Story = {
	decorators: [
		(Story) => (
			<div className="w-56 overflow-hidden">
				<div className="w-xl">
					<Story />
				</div>
			</div>
		),
	],
};
