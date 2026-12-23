import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { CapitalRatioStrip } from "./CapitalRatioStrip";
import { capitalRatios } from "./capitalRatios";

/** The bars of one tile each, in the order of the tiles. */
const HISTORIES: Readonly<Record<string, readonly (number | null)[]>> = {
	alwaysPositive: [0.4, 0.6, 0.9, 1.2, 1.1, 0.8, 0.9, 0.7],
	alwaysNegative: [-173, -120, -90, -60, -80, -40, -20, -30],
	changesSign: [-3, -1, 2, 5, 8, -2, 6, 4],
	tinyBelowZero: [900, 1200, -1, 1500, 1400, 1300, 1100, 1000],
	zeroAndMissing: [null, null, 0, 2, -3, null, 1, 3],
	oneYear: [-5],
};

/** The tiles of Apple, each with one of the made-up histories. */
const tiles = capitalRatios(parseCompanyFile(goldCompanyFiles.AAPL)).map(
	(tile, index) => ({ ...tile, history: Object.values(HISTORIES)[index] }),
);

/** The widths of DESIGN.md §8: a phone at 390 px and a desktop at 1280 px. */
const VIEWPORTS = {
	phone: {
		name: "Phone",
		styles: { width: "390px", height: "844px" },
		type: "mobile",
	},
	desktop: {
		name: "Desktop",
		styles: { width: "1280px", height: "1024px" },
		type: "desktop",
	},
} as const;

const desktop = { viewport: { value: "desktop", isRotated: false } };
const phone = { viewport: { value: "phone", isRotated: false } };

/**
 * The small bars of the ratio strip on made-up histories. In order, the tiles
 * hold a ratio that is always positive, one that is always negative, one that
 * changes sign, one with a tiny value below zero, one with a zero and missing
 * years, and one with a single year. The figures of the tiles are those of
 * Apple and do not match the bars.
 */
const meta: Meta<typeof CapitalRatioStrip> = {
	title: "Pages/CompanyPage/CapitalRatioStrip/Bars",
	component: CapitalRatioStrip,
	tags: ["autodocs"],
	args: { tiles },
	parameters: { viewport: { options: VIEWPORTS } },
	decorators: [
		(Story) => (
			<div className="p-4">
				<Story />
			</div>
		),
	],
};

export default meta;
type Story = StoryObj<typeof CapitalRatioStrip>;

/** The bars of each tile, as elements, in the order of {@link HISTORIES}. */
function barsOfTiles(canvasElement: HTMLElement): HTMLElement[][] {
	return within(canvasElement)
		.getAllByRole("term")
		.map((term) => [
			...(term.parentElement?.querySelectorAll<HTMLElement>("[data-side]") ??
				[]),
		]);
}

/** Play test: at 1280 px, in the light theme, a value below zero draws below and every other value above. A missing value draws no bar. */
export const DrawsBelowZero: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = Object.values(HISTORIES).map((values) =>
			values
				.filter((value) => value !== null)
				.map((value) => (value < 0 ? "below" : "above")),
		);

		const result = barsOfTiles(canvasElement).map((bars) =>
			bars.map((bar) => bar.dataset.side),
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: at 390 px, in the dark theme, a zero line reaches past the bars in each tile with a value below zero, and in no other tile. */
export const ShowsZeroLineOnPhone: Story = {
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = [false, true, true, true, true, true];

		const result = barsOfTiles(canvasElement).map(([firstBar]) => {
			const line = firstBar
				.closest("dd")
				?.querySelector("[data-slot=zero-line]");
			return (
				line != null &&
				line.getBoundingClientRect().left <
					firstBar.getBoundingClientRect().left
			);
		});

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the 1 px mark of a zero stays inside the plot when no value is above zero. */
export const KeepsZeroInsidePlot: Story = {
	args: { tiles: [{ ...tiles[0], history: [0, -5] }] },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const [[zero]] = barsOfTiles(canvasElement);
		const plot = zero.parentElement?.parentElement;

		const expectedResult = plot?.getBoundingClientRect().top;

		const result = zero.getBoundingClientRect().top;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: at 1280 px, in the dark theme, every bar of a value other than zero is at least 2 px tall, and a bar of zero is 1 px. */
export const DrawsEveryValue: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = Object.values(HISTORIES).map((values) =>
			values
				.filter((value) => value !== null)
				.map((value) => (value === 0 ? "zero" : "visible")),
		);

		const result = barsOfTiles(canvasElement).map((bars) =>
			bars.map((bar) => {
				const { height } = bar.getBoundingClientRect();
				if (height >= 2) return "visible";
				return height === 1 ? "zero" : `${height} px`;
			}),
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: at 390 px, in the light theme, the plots of all six tiles have the same height, and no bar leaves its plot. */
export const KeepsHeightOnPhone: Story = {
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = { heights: 1, outside: 0 };

		const plots = barsOfTiles(canvasElement).map((bars) => ({
			bars: bars.map((bar) => bar.getBoundingClientRect()),
			plot: bars[0].parentElement?.parentElement?.getBoundingClientRect(),
		}));
		const result = {
			heights: new Set(plots.map(({ plot }) => plot?.height)).size,
			outside: plots.flatMap(({ bars, plot }) =>
				bars.filter(
					(bar) =>
						plot === undefined ||
						bar.top < plot.top - 0.5 ||
						bar.bottom > plot.bottom + 0.5,
				),
			).length,
		};

		await expect(result).toEqual(expectedResult);
	},
};
