import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { Bar, BarChart } from "recharts";

import { type ChartConfig, ChartContainer } from "../ui/chart/chart";
import { ContentSlide, SectionSlide, SlideFrame, TitleSlide } from "./Slide";

/** Example bars, in billions, from oldest to newest. */
const EXAMPLE_BARS = [260, 274, 366, 394, 383, 391] as const;

/** A plain bar chart that stands in for a real chart. */
function ExampleChart() {
	const highest = Math.max(...EXAMPLE_BARS);
	return (
		<div className="flex h-full items-end gap-[1.2cqw]">
			{EXAMPLE_BARS.map((value) => (
				<div
					key={value}
					className="flex-1 rounded-t-sm bg-chart-1"
					style={{ height: `${(value / highest) * 100}%` }}
				/>
			))}
		</div>
	);
}

/**
 * The slide layouts of an Arkadic deck, each a 16:9 frame that scales its
 * text with its width. Slides are dark in every theme of the app, except the
 * light slide for long text. The title slide uses the mark over the name, the
 * content slides carry the small mark beside the name in the top corner.
 */
const meta: Meta<typeof SlideFrame> = {
	title: "Slides/Layouts",
	component: SlideFrame,
	tags: ["autodocs"],
	decorators: [
		(Story) => (
			<div className="max-w-3xl">
				<Story />
			</div>
		),
	],
};

export default meta;
type Story = StoryObj<typeof SlideFrame>;

/** The first slide of a deck. */
export const Title: Story = {
	render: () => <TitleSlide subtitle="[PRESENTATION TITLE] · [DATE]" />,
};

/** The divider before a section. */
export const SectionDivider: Story = {
	render: () => <SectionSlide number="02" title="[SECTION TITLE]" />,
};

/** A content slide with three points beside a chart. */
export const ContentWithChart: Story = {
	render: () => (
		<ContentSlide number="02" title="[SLIDE TITLE]">
			<div className="grid h-full grid-cols-[1fr_1.4fr] items-center gap-[3cqw]">
				<ul className="flex flex-col gap-[0.8cqw]">
					<li>[POINT ONE]</li>
					<li>[POINT TWO]</li>
					<li>[POINT THREE]</li>
				</ul>
				<div className="h-[70%]">
					<ExampleChart />
				</div>
			</div>
		</ContentSlide>
	),
};

/** A light slide for long text. It stays light in the dark theme of the app. */
export const LightText: Story = {
	globals: { theme: "dark" },
	render: () => (
		<ContentSlide number="03" title="[SLIDE TITLE]" tone="light">
			<p className="max-w-[60%]">[BODY TEXT]</p>
		</ContentSlide>
	),
	play: async ({ canvasElement }) => {
		requireDarkTheme();
		const slide = canvasElement.querySelector('[data-slot="slide"]');
		if (!slide) throw new Error("[MissingSlide] No slide in the story");

		const expectedResult = "oklch(0.968 0.009 84.6)";

		const result = getComputedStyle(slide)
			.getPropertyValue("--background")
			.trim();

		await expect(result).toBe(expectedResult);
	},
};

/** The light and dark colors of the chart on {@link LightChart}. They differ, so the play test can tell which rule won. */
const LIGHT_CHART_CONFIG = {
	revenue: {
		label: "Revenue",
		theme: { light: "rgb(10, 20, 30)", dark: "rgb(200, 210, 220)" },
	},
} satisfies ChartConfig;

/** Throws unless the story runs in the dark theme, so a light-slide check cannot pass in the light theme by default. */
function requireDarkTheme(): void {
	if (!document.documentElement.classList.contains("dark"))
		throw new Error("[MissingDarkTheme] The story needs the dark theme");
}

/** A chart and a `dark:` utility on a light slide. Both keep their light look in the dark theme of the app. */
export const LightChart: Story = {
	globals: { theme: "dark" },
	render: () => (
		<ContentSlide number="04" title="[SLIDE TITLE]" tone="light">
			<p data-testid="dark-utility" className="dark:opacity-50">
				[BODY TEXT]
			</p>
			<ChartContainer config={LIGHT_CHART_CONFIG} className="h-[60%] w-full">
				<BarChart data={EXAMPLE_BARS.map((revenue) => ({ revenue }))}>
					<Bar dataKey="revenue" fill="var(--color-revenue)" />
				</BarChart>
			</ChartContainer>
		</ContentSlide>
	),
	play: async ({ canvasElement, step }) => {
		requireDarkTheme();

		await step("the chart keeps its light colors", async () => {
			const chart = canvasElement.querySelector("[data-chart]");
			if (!chart) throw new Error("[MissingChart] No chart in the story");

			const expectedResult = "rgb(10, 20, 30)";

			const result = getComputedStyle(chart)
				.getPropertyValue("--color-revenue")
				.trim();

			await expect(result).toBe(expectedResult);
		});

		await step("a dark: utility does not apply", async () => {
			const text = canvasElement.querySelector('[data-testid="dark-utility"]');
			if (!text) throw new Error("[MissingText] No text in the story");

			const expectedResult = "1";

			const result = getComputedStyle(text).opacity;

			await expect(result).toBe(expectedResult);
		});
	},
};
