import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { PeriodTooltip } from "./PeriodTooltip";

const meta: Meta<typeof PeriodTooltip> = {
	title: "Company/PeriodTooltip",
	component: PeriodTooltip,
	tags: ["autodocs"],
	args: {
		period: { label: "Q4 FY2025", end: "2025-09-27" },
		rows: [
			{
				key: "revenue",
				name: "Revenue",
				color: "var(--chart-1)",
				text: "$102.5B",
				derived: true,
			},
			{
				key: "netIncome",
				name: "Net income",
				color: "var(--chart-2)",
				text: "$27.5B",
				derived: true,
			},
			{
				key: "capex",
				name: "Capital expenditures",
				color: "var(--chart-3)",
				text: null,
				derived: false,
			},
		],
	},
	decorators: [
		(Story) => (
			<div className="inline-block p-4">
				<Story />
			</div>
		),
	],
};

export default meta;

type Story = StoryObj<typeof PeriodTooltip>;

/**
 * Play test: the tooltip of one quarter. Two derived values add "derived",
 * and the missing value reads "no value".
 */
export const DerivedAndMissing: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult =
			"Revenue$102.5B derivedNet income$27.5B derivedCapital expendituresno value";

		const result = canvasElement.querySelector("dl")?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** The tooltip in the light theme. */
export const DerivedAndMissingLight: Story = {
	...DerivedAndMissing,
	globals: { theme: "light" },
};
