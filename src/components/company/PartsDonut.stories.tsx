import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, fireEvent, fn, userEvent, within } from "storybook/test";

import { PartsDonut } from "./PartsDonut";

/** Writes an amount in billions of dollars, such as `$112.1B` or `−$6.4B`. */
function formatBillions(value: number): string {
	return `${value < 0 ? "−" : ""}$${(Math.abs(value) / 1e9).toFixed(1)}B`;
}

/**
 * The ring of the parts of one whole at one date (DESIGN.md §3 "Form"). The
 * stories use the equity of Apple at two fiscal year ends: one with a
 * negative part, one with a missing part, and the two sides of the balance
 * sheet, whose entries open.
 */
const meta: Meta<typeof PartsDonut> = {
	title: "Company/PartsDonut",
	component: PartsDonut,
	tags: ["autodocs"],
	args: {
		format: formatBillions,
		total: "$404.5B",
		label: "Liabilities and Equity at the end of FY2026",
		parts: [
			{
				key: "liabilities",
				name: "Liabilities",
				value: 292.5e9,
				color: "var(--chart-1)",
				opens: true,
			},
			{
				key: "equity",
				name: "Equity",
				value: 112.1e9,
				color: "var(--chart-2)",
				opens: true,
			},
		],
		onPartClick: fn(),
	},
	decorators: [
		(Story) => (
			<div className="max-w-xl p-4">
				<Story />
			</div>
		),
	],
};

export default meta;
type Story = StoryObj<typeof PartsDonut>;

/** The parts of equity, which the "Equity" entry of the sides opens. */
const EQUITY_PARTS = [
	{
		key: "paidIn",
		name: "Paid-in capital and other",
		value: 104.8e9,
		color: "var(--chart-1)",
	},
	{
		key: "retained",
		name: "Retained earnings",
		value: 13.7e9,
		color: "var(--chart-2)",
	},
];

/** Play test: a click on the "Equity" entry of the legend calls `onPartClick` with its index. */
export const Sides: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult = 1;

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: /^Equity/ }),
		);
		const result = (args.onPartClick as ReturnType<typeof fn>).mock
			.calls[0]?.[0];

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the pointer on the "Equity" entry names the part and its share in the hole. */
export const ReadsThePart: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "Equity$112.1B27.7%";

		await userEvent.hover(
			within(canvasElement).getByRole("button", { name: /^Equity/ }),
		);
		const result = hole(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/** Replays the events of a real tap: `pointerdown`, the `mouseover` and `focus` that a browser adds, then `click`. */
function tap(target: HTMLElement | Element) {
	fireEvent.pointerDown(target, { pointerType: "touch" });
	fireEvent.mouseOver(target);
	if (target instanceof HTMLElement) target.focus();
	fireEvent.click(target, { detail: 1 });
}

/** The text in the hole of the ring. */
function hole(canvasElement: HTMLElement) {
	return canvasElement.querySelector('[data-slot="donut-hole"]')?.textContent;
}

/** Play test: a first tap on "Equity" reads the part and does not open it. */
export const FirstTapReads: Story = {
	play: async ({ args, canvasElement }) => {
		const equity = within(canvasElement).getByRole("button", {
			name: /^Equity/,
		});

		const expectedResult = 0;

		tap(equity);
		const result = (args.onPartClick as ReturnType<typeof fn>).mock.calls
			.length;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a second tap on "Equity" opens the part. */
export const SecondTapOpens: Story = {
	play: async ({ args, canvasElement }) => {
		const equity = within(canvasElement).getByRole("button", {
			name: /^Equity/,
		});

		const expectedResult = 1;

		tap(equity);
		tap(equity);
		const result = (args.onPartClick as ReturnType<typeof fn>).mock
			.calls[0]?.[0];

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a tap on "Liabilities" after a tap on "Equity" reads liabilities and opens nothing. */
export const TapOnAnotherPartReads: Story = {
	play: async ({ args, canvasElement }) => {
		const legend = within(canvasElement);

		const expectedResult = 0;

		tap(legend.getByRole("button", { name: /^Equity/ }));
		tap(legend.getByRole("button", { name: /^Liabilities/ }));
		const result = (args.onPartClick as ReturnType<typeof fn>).mock.calls
			.length;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: Enter on "Liabilities" after a tap on "Equity" opens liabilities at once. */
export const KeyAfterTapOpens: Story = {
	play: async ({ args, canvasElement }) => {
		const legend = within(canvasElement);
		tap(legend.getByRole("button", { name: /^Equity/ }));
		legend.getByRole("button", { name: /^Liabilities/ }).focus();

		const expectedResult = 0;

		await userEvent.keyboard("{Enter}");
		const result = (args.onPartClick as ReturnType<typeof fn>).mock
			.calls[0]?.[0];

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a first tap on the slice of equity reads the part and does not open it. */
export const FirstTapOnSliceReads: Story = {
	play: async ({ args, canvasElement }) => {
		const slice = canvasElement.querySelector('[data-part="equity"]');
		if (!slice) throw new Error("The ring draws no slice of equity");

		const expectedResult = 0;

		tap(slice);
		const result = (args.onPartClick as ReturnType<typeof fn>).mock.calls
			.length;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a second tap on the slice of equity opens the part. */
export const SecondTapOnSliceOpens: Story = {
	play: async ({ args, canvasElement }) => {
		const slice = () => {
			const found = canvasElement.querySelector('[data-part="equity"]');
			if (!found) throw new Error("The ring draws no slice of equity");
			return found;
		};

		const expectedResult = 1;

		tap(slice());
		// The read slice redraws larger, so the second tap finds it again.
		tap(slice());
		const result = (args.onPartClick as ReturnType<typeof fn>).mock
			.calls[0]?.[0];

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a tap on the legend row of a part that does not open reads the part. */
export const TapReadsARowThatDoesNotOpen: Story = {
	args: { total: "$118.5B", parts: EQUITY_PARTS },
	play: async ({ canvasElement }) => {
		const expectedResult = "Retained earnings$13.7B11.6%";

		tap(within(canvasElement).getByText("Retained earnings"));
		const result = hole(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a click on a part that does not open keeps it in the hole after the pointer leaves. */
export const ClickPinsAPart: Story = {
	args: { total: "$118.5B", parts: EQUITY_PARTS },
	play: async ({ canvasElement }) => {
		const row = within(canvasElement).getByRole("button", {
			name: /^Retained earnings/,
		});

		const expectedResult = "Retained earnings$13.7B11.6%";

		await userEvent.click(row);
		await userEvent.unhover(row);
		row.blur();
		const result = hole(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a second click on a pinned part frees it, so the hole shows the whole once the pointer leaves. */
export const SecondClickUnpins: Story = {
	args: { total: "$118.5B", parts: EQUITY_PARTS },
	play: async ({ canvasElement }) => {
		const row = within(canvasElement).getByRole("button", {
			name: /^Retained earnings/,
		});

		const expectedResult = "$118.5B";

		await userEvent.click(row);
		await userEvent.click(row);
		await userEvent.unhover(row);
		row.blur();
		const result = hole(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the legend row of a pinned part states the pin to a screen reader. */
export const PinnedRowIsPressed: Story = {
	args: { total: "$118.5B", parts: EQUITY_PARTS },
	play: async ({ canvasElement }) => {
		const row = within(canvasElement).getByRole("button", {
			name: /^Retained earnings/,
		});

		const expectedResult = "true";

		await userEvent.click(row);
		const result = row.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a second tap on a pinned part frees it and shows the whole. */
export const SecondTapUnpins: Story = {
	args: { total: "$118.5B", parts: EQUITY_PARTS },
	play: async ({ canvasElement }) => {
		const row = within(canvasElement).getByRole("button", {
			name: /^Retained earnings/,
		});

		const expectedResult = "$118.5B";

		tap(row);
		tap(row);
		const result = hole(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the `mouseenter` of a touch on a slice leaves the whole in the hole. */
export const TouchHoverKeepsTheHole: Story = {
	play: async ({ canvasElement }) => {
		const slice = canvasElement.querySelector('[data-part="equity"]');
		if (!slice) throw new Error("The ring draws no slice of equity");

		const expectedResult = "$404.5B";

		fireEvent.pointerOver(slice, { pointerType: "touch" });
		fireEvent.mouseOver(slice);
		const result = hole(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the pointer on the slice of equity names the part in the hole. */
export const ReadsTheSlice: Story = {
	play: async ({ canvasElement }) => {
		const slice = canvasElement.querySelector('[data-part="equity"]');
		if (!slice) throw new Error("The ring draws no slice of equity");

		const expectedResult = "Equity$112.1B27.7%";

		await userEvent.hover(slice);
		const result = hole(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: with a negative part first, the slice of the part that is read moves out of the ring. */
export const ReadSliceMovesOut: Story = {
	args: {
		total: "$112.1B",
		label: "Parts of equity at the end of FY2026",
		parts: [
			{
				key: "oci",
				name: "Other comprehensive income",
				value: -6.4e9,
				color: "var(--chart-3)",
			},
			{
				key: "paidIn",
				name: "Paid-in capital and other",
				value: 104.8e9,
				color: "var(--chart-1)",
			},
			{
				key: "retained",
				name: "Retained earnings",
				value: 13.7e9,
				color: "var(--chart-2)",
			},
		],
	},
	play: async ({ canvasElement }) => {
		const width = () =>
			(
				canvasElement.querySelector(
					'[data-part="retained"]',
				) as SVGGraphicsElement
			).getBBox().width;
		const before = width();

		const expectedResult = true;

		await userEvent.hover(within(canvasElement).getByText("Retained earnings"));
		const result = width() > before;

		await expect(result).toBe(expectedResult);
	},
};

/** The sides, which open the parts of equity when the reader opens "Equity". A "Total" button goes back. */
function SidesThatOpen(args: React.ComponentProps<typeof PartsDonut>) {
	const [opened, setOpened] = React.useState(false);
	return (
		<>
			<button type="button" onClick={() => setOpened(false)}>
				Total
			</button>
			{opened ? (
				<PartsDonut {...args} total="$112.1B" parts={EQUITY_PARTS} />
			) : (
				<PartsDonut {...args} onPartClick={() => setOpened(true)} />
			)}
		</>
	);
}

/** Play test: after "Equity" opens, the hole shows the new whole, not a part under no pointer. */
export const OpeningResetsTheHole: Story = {
	render: (args) => <SidesThatOpen {...args} />,
	play: async ({ canvasElement }) => {
		const expectedResult = "$112.1B";

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: /^Equity/ }),
		);
		const result = hole(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: after a tap opens "Equity" and the reader goes back, one tap on "Equity" reads it again. */
export const TapAfterGoingBackReads: Story = {
	render: (args) => <SidesThatOpen {...args} />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const equity = () => canvas.getByRole("button", { name: /^Equity/ });
		tap(equity());
		tap(equity());
		await userEvent.click(canvas.getByRole("button", { name: "Total" }));

		const expectedResult = "Equity$112.1B27.7%";

		tap(equity());
		const result = hole(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a negative part draws no slice. The ring draws two slices for three parts. */
export const NegativePart: Story = {
	args: {
		total: "$112.1B",
		label: "Parts of equity at the end of FY2026",
		parts: [
			{
				key: "paidIn",
				name: "Paid-in capital and other",
				value: 104.8e9,
				color: "var(--chart-1)",
			},
			{
				key: "retained",
				name: "Retained earnings",
				value: 13.7e9,
				color: "var(--chart-2)",
			},
			{
				key: "oci",
				name: "Other comprehensive income",
				value: -6.4e9,
				color: "var(--chart-3)",
			},
		],
	},
	play: async ({ canvasElement }) => {
		const expectedResult = 2;

		const result = canvasElement.querySelectorAll(
			".recharts-pie-sector",
		).length;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: with `whole`, a negative part has a share too, so the shares add up to the whole in the hole. */
export const SharesOfTheWhole: Story = {
	args: {
		total: "$112.1B",
		whole: 112.1e9,
		label: "Parts of equity at the end of FY2026",
		parts: [
			{
				key: "paidIn",
				name: "Paid-in capital and other",
				value: 104.8e9,
				color: "var(--chart-1)",
			},
			{
				key: "retained",
				name: "Retained earnings",
				value: 13.7e9,
				color: "var(--chart-2)",
			},
			{
				key: "oci",
				name: "Other comprehensive income",
				value: -6.4e9,
				color: "var(--chart-3)",
			},
		],
	},
	play: async ({ canvasElement }) => {
		const expectedResult = ["93.5%", "12.2%", "−5.7%"];

		const result = [
			...canvasElement.querySelectorAll("li [data-part=share]"),
		].map((share) => share.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** A missing part reads as a dimmed `—` and draws no slice. */
export const MissingPart: Story = {
	args: {
		total: "$57.0B",
		label: "Parts of equity at the end of FY2024",
		parts: [
			{
				key: "paidIn",
				name: "Paid-in capital and other",
				value: 76.2e9,
				color: "var(--chart-1)",
			},
			{
				key: "retained",
				name: "Retained earnings",
				value: -19.2e9,
				color: "var(--chart-2)",
			},
			{
				key: "oci",
				name: "Other comprehensive income",
				value: null,
				color: "var(--chart-3)",
			},
		],
	},
};

/** The sides at 390 px, in the dark theme. */
export const SidesOnPhoneDark: Story = {
	globals: {
		theme: "dark",
		viewport: { value: "mobile1", isRotated: false },
	},
};
