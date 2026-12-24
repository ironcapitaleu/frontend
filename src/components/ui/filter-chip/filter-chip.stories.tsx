import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { FilterChip, FilterChipToggle } from ".";

/**
 * A `FilterChip` names one active filter, with its bound in mono and a button
 * that removes it. The chip is outlined in `muted-foreground` at the
 * `rounded-lg` radius, with no fill. An `inverted` chip is filled with ink.
 *
 * The remove button is labelled "Remove {label} filter" for screen readers.
 * Its hit area is 49.5 by 49.5 px and stays inside the chip's right edge. It
 * covers the right end of the chip, so a click on a short bound such as `DE`
 * removes the filter. With no bound, a click on the tail of the label does.
 * The hit area also reaches 9 px above and below the chip, so a chip row needs
 * at least that much clear space above and below it.
 */
const meta: Meta<typeof FilterChip> = {
	title: "Components/FilterChip",
	component: FilterChip,
	tags: ["autodocs"],
	parameters: {
		layout: "centered",
	},
	argTypes: {
		label: { control: "text", description: "Names the filter." },
		value: { control: "text", description: "The bound, in mono." },
		inverted: { control: "boolean", description: "Fills the chip with ink." },
		onRemove: { control: { disable: true } },
		className: { control: { disable: true } },
	},
	args: {
		label: "P/E",
		value: "≤ 20",
		onRemove: fn(),
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/** One numeric bound, driven from the Controls panel. */
export const Playground: Story = {};

/** A switch filter has no bound, so the chip shows only its label. */
export const WithoutValue: Story = {
	args: { label: "Near 52-week low", value: "" },
};

/**
 * A long label truncates inside a narrow row, and the bound and the remove
 * button stay visible.
 */
export const LongLabel: Story = {
	args: { label: "Current ratio of the latest fiscal year", value: "≥ 1.5" },
	decorators: [
		(Story) => (
			<div className="w-48">
				<Story />
			</div>
		),
	],
};

/** Filled with ink, for a chip that stands beside filter buttons that are on. */
export const Inverted: Story = { args: { inverted: true } };

/** The focus ring of the × is paper on the ink fill, so it reads apart from it. */
export const InvertedFocus: Story = {
	args: { inverted: true },
	play: async ({ canvasElement }) => {
		const remove = within(canvasElement).getByRole("button");

		const expectedResult = true;

		// The test browser matches no :focus-visible after a script focus, so
		// the story checks the class that sets the color of the ring.
		const result = remove.classList.contains("focus-visible:ring-background");

		await expect(result).toBe(expectedResult);
	},
};

/**
 * A wrapped row of chips. The remove targets stay
 * inside their own chips, so a click on one chip never removes its neighbor.
 * The 13.5 px `gap-y-3` between rows clears the 9 px vertical reach, so keep
 * the row gap at least that wide.
 */
export const Row: Story = {
	render: (args) => (
		<div className="flex w-72 flex-wrap gap-x-1.5 gap-y-3">
			<FilterChip {...args} />
			<FilterChip
				label="Dividend yield"
				value="≥ 2%"
				onRemove={args.onRemove}
			/>
			<FilterChip label="Country" value="DE" onRemove={args.onRemove} />
			<FilterChip label="Near 52-week low" onRemove={args.onRemove} />
		</div>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const chip = canvas
			.getByText("P/E")
			.closest('[data-slot="filter-chip"]') as HTMLElement;
		const box = chip.getBoundingClientRect();
		const neighbor = canvas
			.getByText("Dividend yield")
			.closest('[data-slot="filter-chip"]') as HTMLElement;

		const expectedResult = {
			neighbor: "on the same row",
			chipAtRightEdge: "none",
		};

		// Deviation from TESTING.md §2.2: a hit area has no accessible query, so
		// a hit test just past the chip's right edge checks its geometry. The
		// point belongs to no chip, so neither this chip nor its neighbor
		// reaches into the gap.
		const hit = canvasElement.ownerDocument.elementFromPoint(
			box.right + 1,
			box.top + box.height / 2,
		);
		const owner = hit?.closest('[data-slot="filter-chip"]') ?? null;
		const result = {
			neighbor:
				neighbor.getBoundingClientRect().top === box.top
					? "on the same row"
					: "wrapped to the next row",
			chipAtRightEdge:
				hit === null
					? "nothing, the chip is off screen"
					: owner === null
						? "none"
						: (owner.textContent ?? ""),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Clicking the remove button calls `onRemove` once. */
export const RemovesOnClick: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);
		const removeButton = canvas.getByRole("button", {
			name: "Remove P/E filter",
		});

		const expectedResult = 1;

		await userEvent.click(removeButton);
		const result = (args.onRemove as ReturnType<typeof fn>).mock.calls.length;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * A chip that closes something other than a filter names its remove button
 * with `removeLabel`, such as card 2.3 of the balance sheet, which folds an
 * open part back.
 */
export const RemoveLabel: Story = {
	args: {
		label: "Current assets",
		value: undefined,
		removeLabel: "Fold Current assets back",
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = true;

		const result =
			canvas.queryByRole("button", { name: "Fold Current assets back" }) !==
			null;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * `FilterChipToggle` calls `onPressedChange` with the new state when pressed.
 * The pressed chip is inverted (`bg-foreground text-background`).
 */
export const Toggle: Story = {
	render: (args) => (
		<div className="flex gap-1.5">
			<FilterChipToggle
				label="10-K"
				value="3"
				pressed={false}
				onPressedChange={args.onRemove}
			/>
			<FilterChipToggle
				label="8-K"
				value="2"
				pressed
				onPressedChange={args.onRemove}
			/>
		</div>
	),
	play: async ({ args, canvasElement }) => {
		const chip = within(canvasElement).getByRole("button", {
			name: "10-K 3",
			pressed: false,
		});

		const expectedResult = [[true]];

		await userEvent.click(chip);
		const result = (args.onRemove as ReturnType<typeof fn>).mock.calls;

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * A pressed chip fills with ink, so its focus draws an outline with a clear gap
 * that reads apart from the fill.
 */
export const PressedFocus: Story = {
	render: () => (
		<FilterChipToggle
			label="8-K"
			value="2"
			pressed
			onPressedChange={() => null}
		/>
	),
	play: async ({ canvasElement }) => {
		const chip = within(canvasElement).getByRole("button", { pressed: true });

		const expectedResult = true;

		// The test browser matches no :focus-visible after a script focus, so
		// the story checks the class that sets the clear gap. It does not prove
		// that the class wins in the cascade.
		const result = chip.classList.contains("focus-visible:outline-offset-2");

		await expect(result).toBe(expectedResult);
	},
};
