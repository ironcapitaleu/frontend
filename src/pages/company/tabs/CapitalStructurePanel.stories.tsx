import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { COMPANY_TABS } from "../../../lib/company/tabs";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { CapitalStructurePanel } from "./CapitalStructurePanel";
import { noLadderLine } from "./capitalStructureCards";

/** The columns of the ladder, nearest first. */
const LADDER_LABELS = ["Y1", "Y2", "Y3", "Y4", "Y5", "Later"];

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const nvidia = parseCompanyFile(goldCompanyFiles.NVDA);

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
 * Capital structure cards 5.1 and 5.2 on the gold company files. Apple tags
 * every bucket of the ladder. NVIDIA tags none, so card 5.1 shows one line.
 * Each company shows in both themes at 1280 px and at 390 px.
 */
const meta: Meta<typeof CapitalStructurePanel> = {
	title: "Pages/CompanyPage/CapitalStructurePanel",
	component: CapitalStructurePanel,
	tags: ["autodocs"],
	args: {
		tab: COMPANY_TABS.find(({ key }) => key === "capitalStructure"),
		file: apple,
		period: "annual",
		periodSwitch: null,
	},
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
type Story = StoryObj<typeof CapitalStructurePanel>;

/** Play test: Apple at 1280 px, in the light theme. The card titles are those of DESIGN.md §8. */
export const Apple: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"5.1 Debt Maturity Ladder",
			"5.2 Long-Term Debt",
			"5.4 Interest Expense",
			"5.5 Free Cash Flow Over Interest Expense",
		];

		const result = within(canvasElement)
			.getAllByRole("heading", { level: 2 })
			.map((heading) => heading.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple at 1280 px, in the dark theme. "Data" lists the buckets of
 * the ladder nearest first, as the chart draws them.
 */
export const AppleDark: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.1 Debt Maturity Ladder",
		});

		const expectedResult = LADDER_LABELS;

		await userEvent.click(within(card).getByRole("button", { name: "Data" }));
		const result = within(card)
			.getAllByRole("columnheader")
			.slice(1)
			.map((header) => header.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 390 px, in the light theme. The axis prints all six columns of the ladder. */
export const AppleOnPhone: Story = {
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.1 Debt Maturity Ladder",
		});

		const expectedResult = LADDER_LABELS;

		const result = await waitFor(() => {
			const labels = [
				...card.querySelectorAll(".recharts-xAxis-tick-labels text"),
			].map((label) => label.textContent ?? "");
			if (labels.at(-1) !== "Later") {
				throw new Error("The axis does not end on Later");
			}
			return labels;
		});

		await expect(result).toEqual(expectedResult);
	},
};

/** Apple at 390 px, in the dark theme. */
export const AppleOnPhoneDark: Story = {
	globals: { ...phone, theme: "dark" },
};

/** Play test: NVIDIA at 1280 px, in the light theme. Card 5.1 says that the file holds no ladder. */
export const NoLadder: Story = {
	args: { file: nvidia },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.1 Debt Maturity Ladder",
		});

		const expectedResult = noLadderLine(nvidia);

		const result = card.querySelector("[data-slot=card-content]")?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** NVIDIA at 1280 px, in the dark theme. */
export const NoLadderDark: Story = {
	args: { file: nvidia },
	globals: { ...desktop, theme: "dark" },
};

/** NVIDIA at 390 px, in the light theme. */
export const NoLadderOnPhone: Story = {
	args: { file: nvidia },
	globals: { ...phone, theme: "light" },
};

/** NVIDIA at 390 px, in the dark theme. */
export const NoLadderOnPhoneDark: Story = {
	args: { file: nvidia },
	globals: { ...phone, theme: "dark" },
};
