import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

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
		const slide = canvasElement.querySelector('[data-slot="slide"]');
		if (!slide) throw new Error("[MissingSlide] No slide in the story");

		const expectedResult = "oklch(0.968 0.009 84.6)";

		const result = getComputedStyle(slide)
			.getPropertyValue("--background")
			.trim();

		await expect(result).toBe(expectedResult);
	},
};
