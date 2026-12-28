import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { VIEWPORTS } from "@/test/viewports";
import { ChartImage } from "./ChartImage";
import { PeriodBarChart } from "./PeriodBarChart";

const YEARS = [2023, 2024, 2025, 2026];
const PERIODS = YEARS.map((year) => ({
	label: `FY${year}`,
	end: `${year}-09-30`,
}));

/** A series of billions with one value per year of {@link YEARS}. */
function seriesOf(name: string, values: readonly number[]) {
	return {
		key: name,
		name,
		points: values.map((value) => ({ value: value * 1e9 })),
		format: (value: number) => `$${value / 1e9}B`,
	};
}

/** Example amounts of two segments. The smallest is a thousandth of the largest, so its bar draws taller. */
const SERIES = [
	seriesOf("Cloud", [120, 150, 180, 200]),
	seriesOf("Devices", [40, 30, 10, 0.2]),
];

/**
 * The picture that "Save as image" saves. It is 800 px wide on every screen.
 * The foot names the filings behind the numbers, and the faint logo lies over
 * the chart, so a cropped picture still names Arkadic.
 */
const meta: Meta<typeof ChartImage> = {
	title: "Company/ChartImage",
	component: ChartImage,
	tags: ["autodocs"],
	parameters: { viewport: { options: VIEWPORTS } },
	args: {
		company: "Example Corp",
		ticker: "EXMP",
		title: "Revenue by Segment",
		caption: "FY2023 to FY2026 · USD",
		chart: (
			<PeriodBarChart
				periods={PERIODS}
				series={SERIES}
				layout="stacked"
				label="Revenue by segment, FY2023 to FY2026"
			/>
		),
		lines: {
			source:
				"Source: 4 annual reports (10-K) filed with the SEC, 2023 to 2026",
			note: null,
			address: "Check each number: arkadic.com/companies/EXMP/segments",
		},
	},
};

export default meta;
type Story = StoryObj<typeof ChartImage>;

/** Every value has a known filing. */
export const KnownFilings: Story = { globals: { theme: "light" } };

/** A quiet line under the chart says what the values rest on. */
export const WithNote: Story = {
	args: { note: "Adjusted for the 2-for-1 stock split of June 2025." },
	globals: { theme: "light" },
};

/** The same picture in the dark theme. */
export const KnownFilingsDark: Story = { globals: { theme: "dark" } };

/** A value has no known filing, so the foot claims no count. The company has no ticker, and a note names the calculated values. */
export const UnknownFilings: Story = {
	args: {
		ticker: null,
		lines: {
			source: "Source: SEC filings",
			note: "Arkadic calculated the values from the filings.",
			address: "arkadic.com/companies/0000000001/segments",
		},
	},
};

/** Play test: at 390 px, the picture keeps its width of 800 px. */
export const SameWidthOnPhone: Story = {
	globals: { viewport: { value: "phone", isRotated: false } },
	play: async ({ canvasElement }) => {
		const expectedResult = 800;

		const result = canvasElement.querySelector<HTMLElement>(
			'[data-slot="chart-image"]',
		)?.offsetWidth;

		await expect(result).toBe(expectedResult);
	},
};
