import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, fireEvent, fn, userEvent, within } from "storybook/test";

import { makeScreenerRow } from "@/test/fixtures/screener/screener-rows";

import {
	Distribution,
	type DistributionProps,
	MarkedDistribution,
} from "./Distribution";
import { positionOf } from "./distribution.logic";
import { EMPTY_FILTERS, filterRows, type Range } from "./screener.logic";

/** 600 made-up companies. Most sit near the middle, and a few sit far out on each side. */
const ROWS = Array.from({ length: 600 }, (_, index) => {
	const rank = (index + 0.5) / 600;
	const spread = Math.log(rank / (1 - rank));
	return makeScreenerRow({
		cik: String(index),
		revenueTtm: 4e8 * 10 ** (spread * 0.45),
		operatingMarginTtm: index % 5 === 0 ? null : 0.08 + spread * 0.09,
		netDebt: Math.sign(spread) * 1e8 * 10 ** (Math.abs(spread) * 0.5),
	});
});

const OPEN: Range = { min: null, max: null };

/** Holds the range, and counts the matches of the field again after each change. */
function StatefulDistribution({
	field,
	range: initial,
	onRangeChange,
	...props
}: DistributionProps) {
	const [range, setRange] = React.useState(initial);
	const matched = React.useMemo(
		() =>
			filterRows(props.rows, { ...EMPTY_FILTERS, ranges: { [field]: range } }),
		[props.rows, field, range],
	);
	return (
		<Distribution
			{...props}
			field={field}
			matched={matched}
			range={range}
			onRangeChange={(next) => {
				onRangeChange(next);
				setRange(next);
			}}
		/>
	);
}

/** Presses the bars at the first value, and drags to the second one. */
async function drag(
	canvasElement: HTMLElement,
	args: DistributionProps,
	from: number,
	to: number,
): Promise<void> {
	const bars = within(canvasElement).getByRole("img");
	const { left, width } = bars.getBoundingClientRect();
	const at = (value: number) => ({
		clientX: left + positionOf(args.field, value) * width,
	});
	await userEvent.pointer([
		{ keys: "[MouseLeft>]", target: bars, coords: at(from) },
		{ target: bars, coords: at(to) },
		{ keys: "[/MouseLeft]", target: bars, coords: at(to) },
	]);
}

/**
 * How the companies of the screener spread over one figure. The grey bars
 * count every company, and the ink counts the ones that match every filter.
 * A drag across the bars sets the range of the figure.
 */
const meta: Meta<typeof Distribution> = {
	title: "Screener/Distribution",
	component: Distribution,
	tags: ["autodocs"],
	render: (args) => <StatefulDistribution {...args} />,
	decorators: [
		(Story) => (
			<div className="w-[320px]">
				<Story />
			</div>
		),
	],
	args: {
		field: "operatingMarginTtm",
		rows: ROWS,
		matched: ROWS,
		range: OPEN,
		onRangeChange: fn(),
	},
	argTypes: {
		rows: { control: { disable: true } },
		matched: { control: { disable: true } },
	},
};

export default meta;
type Story = StoryObj<typeof Distribution>;

/** No filter. Every bar is ink. */
export const Default: Story = {};

/** A range with one end. The bars outside it stay grey. */
export const WithMinimum: Story = { args: { range: { min: 0.1, max: null } } };

/** A range with two ends. */
export const WithRange: Story = { args: { range: { min: 0, max: 0.2 } } };

/** The thin blue line marks one company, such as the row under the pointer. */
export const WithMarkedCompany: Story = {
	args: { range: { min: 0.1, max: null }, marked: 0.27 },
};

/** Amounts on both sides of zero. The scale is a log scale on each side. */
export const SignedAmounts: Story = {
	args: { field: "netDebt", range: { min: null, max: 0 } },
};

/** The width of a column of the table. */
export const InColumnWidth: Story = {
	args: { field: "revenueTtm", range: { min: 1e9, max: null } },
	decorators: [
		(Story) => (
			<div className="w-[97px]">
				<Story />
			</div>
		),
	],
};

/** The reader presses the bars at 0% and drags to 20%. The range follows from edge to edge. */
export const DragSetsRange: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult = [[{ min: 0, max: null }], [{ min: 0.2, max: null }]];

		await drag(canvasElement, args, 0, 0.2);

		await expect(
			(args.onRangeChange as ReturnType<typeof fn>).mock.calls,
		).toEqual(expectedResult);
	},
};

/** A pointer that moves over the bars after the drag changes nothing. */
export const DragEndsWithThePress: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult = { min: 0.2, max: null };

		await drag(canvasElement, args, 0, 0.2);
		const bars = within(canvasElement).getByRole("img");
		await userEvent.pointer({
			target: bars,
			coords: { clientX: bars.getBoundingClientRect().left },
		});

		await expect(args.onRangeChange).toHaveBeenLastCalledWith(expectedResult);
	},
};

/** Puts a finger on the bars at 0%, moves it to 20%, and ends with `last`. */
function touch(
	canvasElement: HTMLElement,
	last: "pointerUp" | "pointerCancel",
): void {
	const bars = within(canvasElement).getByRole("img");
	const { left, width } = bars.getBoundingClientRect();
	const at = (value: number) => ({
		pointerId: 1,
		pointerType: "touch",
		clientX: left + positionOf("operatingMarginTtm", value) * width,
	});
	fireEvent.pointerDown(bars, at(0));
	fireEvent.pointerMove(bars, at(0.2));
	fireEvent[last](bars, at(0.2));
}

/** A finger sets the range once it moves across the bars. */
export const TouchDragSetsRange: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult = [[{ min: 0.2, max: null }]];

		touch(canvasElement, "pointerUp");
		const result = (args.onRangeChange as ReturnType<typeof fn>).mock.calls;

		await expect(result).toEqual(expectedResult);
	},
};

/** The browser takes the finger for a scroll of the page. The range is as before. */
export const TouchScrollKeepsRange: Story = {
	args: { range: { min: 0.1, max: null } },
	play: async ({ args, canvasElement }) => {
		const expectedResult = { min: 0.1, max: null };

		touch(canvasElement, "pointerCancel");

		await expect(args.onRangeChange).toHaveBeenLastCalledWith(expectedResult);
	},
};

/** The browser takes the finger before the page shows the new range. The range is still as before. */
export const TouchScrollBeforeTheNextRender: Story = {
	args: { range: { min: 0.1, max: null } },
	render: (args) => <Distribution {...args} />,
	play: async ({ args, canvasElement }) => {
		const expectedResult = { min: 0.1, max: null };

		touch(canvasElement, "pointerCancel");

		await expect(args.onRangeChange).toHaveBeenLastCalledWith(expectedResult);
	},
};

/** A finger that taps the bars without a move sets nothing. */
export const TapSetsNothing: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult: unknown[] = [];

		const bars = within(canvasElement).getByRole("img");
		const finger = {
			pointerId: 1,
			pointerType: "touch",
			clientX: bars.getBoundingClientRect().right - 40,
		};
		fireEvent.pointerDown(bars, finger);
		fireEvent.pointerUp(bars, finger);
		const result = (args.onRangeChange as ReturnType<typeof fn>).mock.calls;

		await expect(result).toEqual(expectedResult);
	},
};

/** A finger that moves more down than sideways scrolls the page, and sets nothing on the way. */
export const TouchDownwardsSetsNothing: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult: unknown[] = [];

		const bars = within(canvasElement).getByRole("img");
		const { right, top } = bars.getBoundingClientRect();
		const at = (across: number, down: number) => ({
			pointerId: 1,
			pointerType: "touch",
			clientX: right - 60 + across,
			clientY: top + 10 + down,
		});
		fireEvent.pointerDown(bars, at(0, 0));
		fireEvent.pointerMove(bars, at(1, 0));
		fireEvent.pointerMove(bars, at(12, 20));
		fireEvent.pointerCancel(bars, at(12, 20));
		const result = (args.onRangeChange as ReturnType<typeof fn>).mock.calls;

		await expect(result).toEqual(expectedResult);
	},
};

/** The grey bars with a marker at one company. They take no drag. */
export const Marked: Story = {
	render: ({ rows }) => (
		<MarkedDistribution
			field="operatingMarginTtm"
			rows={rows}
			marked={0.27}
			className="w-48"
		/>
	),
	play: async ({ canvasElement }) => {
		const mark = canvasElement.querySelector(
			'[data-slot="distribution-mark"]',
		) as HTMLElement;
		const plot = (mark.parentElement as HTMLElement).getBoundingClientRect();

		const expectedResult = positionOf("operatingMarginTtm", 0.27);

		const { left, width } = mark.getBoundingClientRect();
		const result = (left + width / 2 - plot.left) / plot.width;

		await expect(result).toBeCloseTo(expectedResult, 2);
	},
};
