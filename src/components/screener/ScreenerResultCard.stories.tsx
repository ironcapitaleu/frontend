import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import {
	GOLD_SCREENER_ROWS,
	SPARSE_SCREENER_ROW,
	STOPPED_FILER_SCREENER_ROW,
	STORY_SCREENER_ROWS,
} from "@/test/fixtures/screener/screener-rows";

import { ScreenerResultCard } from "./ScreenerResultCard";

const [apple, , amazon] = GOLD_SCREENER_ROWS;

/**
 * A screener result on a phone. The card replaces a table row below 768 px:
 * the company name, the ticker and the latest quarter end, and four figures.
 * Growth and free cash flow take the inks of the table.
 *
 * A tap anywhere on the card opens the preview, and the company name is the
 * button for the keyboard. The list draws the hairlines between cards. All
 * stories render at a phone width on the gold fixture companies.
 */
const meta: Meta<typeof ScreenerResultCard> = {
	title: "Screener/ScreenerResultCard",
	component: ScreenerResultCard,
	tags: ["autodocs"],
	parameters: {
		layout: "padded",
	},
	globals: { viewport: { value: "mobile1", isRotated: false } },
	args: {
		row: apple,
		onSelect: fn(),
	},
	argTypes: {
		row: { control: { disable: true } },
		onSelect: { control: { disable: true } },
		className: { control: { disable: true } },
	},
	decorators: [
		(Story) => (
			<div className="max-w-sm">
				<Story />
			</div>
		),
	],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** Apple: growth and free cash flow are gains and read in `positive`. */
export const Gain: Story = {};

/** Amazon: free cash flow is a loss and reads in `negative`. */
export const NegativeFreeCashFlow: Story = {
	args: { row: amazon },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		// A probe carrying the loss class gives the color the token resolves to,
		// so a swapped gain and loss tone fails.
		const probe = document.createElement("span");
		probe.className = "text-negative";
		canvasElement.append(probe);
		const lossColor = getComputedStyle(probe).color;
		probe.remove();

		const expectedResult = { value: "−46.9B", color: lossColor };

		const figure = canvas.getByText("−46.9B");
		const result = {
			value: figure.textContent,
			color: getComputedStyle(figure).color,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** A company with missing figures. Each one reads as a dimmed dash. */
export const MissingFigures: Story = {
	args: { row: SPARSE_SCREENER_ROW },
};

/** A company that stopped filing. The mono line names its latest filing. */
export const StoppedFiler: Story = {
	args: { row: STOPPED_FILER_SCREENER_ROW },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "GONE · Last filed 2024-02-02";

		const result = canvas.getByText(/Last filed/).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** The card whose preview is open. It carries the thin accent mark. */
export const Selected: Story = {
	args: { selected: true },
};

/** Every story company in a list. The list draws the hairlines between them. */
export const InAList: Story = {
	render: (args) => (
		<div className="divide-y divide-border">
			{STORY_SCREENER_ROWS.map((row) => (
				<ScreenerResultCard key={row.cik} {...args} row={row} />
			))}
		</div>
	),
};

/** Tapping the card reports its CIK, so the page opens the preview. */
export const SelectsOnTap: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "0000320193";

		await userEvent.click(canvas.getByRole("button", { name: /^APPLE INC\./ }));
		const result = (args.onSelect as ReturnType<typeof fn>).mock.lastCall?.[0];

		await expect(result).toBe(expectedResult);
	},
};
