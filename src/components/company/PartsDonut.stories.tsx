import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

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
		label: "Liabilities and equity at the end of FY2026",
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
		const result = canvasElement.querySelector("p[aria-live]")?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a first tap on "Equity" reads the part and does not open it. */
export const FirstTapReads: Story = {
	play: async ({ args, canvasElement }) => {
		const equity = within(canvasElement).getByRole("button", {
			name: /^Equity/,
		});

		const expectedResult = 0;

		equity.dispatchEvent(
			new PointerEvent("click", { bubbles: true, pointerType: "touch" }),
		);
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
		const tap = () =>
			equity.dispatchEvent(
				new PointerEvent("click", { bubbles: true, pointerType: "touch" }),
			);

		const expectedResult = 1;

		tap();
		// The second tap comes once the hole reads the part, as a reader sees it.
		await waitFor(() => {
			if (
				!canvasElement
					.querySelector("p[aria-live]")
					?.textContent?.startsWith("Equity")
			)
				throw new Error("The hole does not read Equity yet");
		});
		tap();
		const result = (args.onPartClick as ReturnType<typeof fn>).mock
			.calls[0]?.[0];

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
