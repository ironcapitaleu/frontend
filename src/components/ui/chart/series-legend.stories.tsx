import type { Meta, StoryObj } from "@storybook/react-vite";

import { SeriesLegend } from "./series-legend";

const ENTRIES = [
	{ key: "revenue", name: "Revenue", color: "var(--chart-1)" },
	{ key: "net-income", name: "Net income", color: "var(--chart-2)" },
	{ key: "free-cash-flow", name: "Free cash flow", color: "var(--chart-3)" },
];

const meta: Meta<typeof SeriesLegend> = {
	title: "Components/Chart/SeriesLegend",
	component: SeriesLegend,
	args: { entries: ENTRIES },
};

export default meta;
type Story = StoryObj<typeof SeriesLegend>;

/** The legend of a bar chart: a square swatch per series. */
export const Bars: Story = { args: { mark: "bar" } };

/** The legend of a line chart: a short line per series. */
export const Lines: Story = { args: { mark: "line" } };

/** The legend of a bar chart in the light theme. */
export const BarsLight: Story = { ...Bars, globals: { theme: "light" } };

/** An entry after the series that names no series, such as "Derived quarter". */
export const WithExtraEntry: Story = {
	args: {
		mark: "bar",
		children: (
			<li className="flex items-center gap-1.5">
				<span aria-hidden="true" className="size-2.5 border border-border" />
				Derived quarter
			</li>
		),
	},
};
