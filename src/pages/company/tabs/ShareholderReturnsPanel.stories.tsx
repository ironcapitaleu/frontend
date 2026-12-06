import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { COMPANY_TABS } from "../../../lib/company/tabs";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { ShareholderReturnsPanel } from "./ShareholderReturnsPanel";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const metaPlatforms = parseCompanyFile(goldCompanyFiles.META);
const amazon = parseCompanyFile(goldCompanyFiles.AMZN);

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
 * Shareholder returns cards 4.1 to 4.4 on the gold company files of Apple,
 * Meta, and Amazon. Each company shows in both themes at 1280 px and at
 * 390 px.
 */
const meta: Meta<typeof ShareholderReturnsPanel> = {
	title: "Pages/CompanyPage/ShareholderReturnsPanel",
	component: ShareholderReturnsPanel,
	tags: ["autodocs"],
	args: {
		tab: COMPANY_TABS[3],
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
type Story = StoryObj<typeof ShareholderReturnsPanel>;

/** Waits until the chart of the card `name` draws its bars, and returns the period of each bar. */
function barPeriods(canvasElement: HTMLElement, name: string) {
	const card = within(canvasElement).getByRole("region", { name });
	return waitFor(() => {
		const periods = [...card.querySelectorAll("[data-mark]")].map((mark) =>
			mark.getAttribute("data-period"),
		);
		if (periods.length === 0) throw new Error("No bar has drawn yet");
		return periods;
	});
}

/** Play test: Apple at 1280 px, in the light theme. The card titles are those of DESIGN.md §8. */
export const Apple: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"4.1 Repurchases and Dividends",
			"4.2 Shareholder Returns as a Share of Free Cash Flow",
			"4.3 Diluted Earnings per Share",
			"4.4 Change in Shares Outstanding",
		];

		const result = within(canvasElement)
			.getAllByRole("heading", { level: 2 })
			.map((heading) => heading.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple at 1280 px, in the dark theme. Free cash flow of FY2015 is
 * missing, so card 4.2 draws no bar for it, and the other twelve years draw.
 */
export const AppleDark: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"0",
			"2",
			"3",
			"4",
			"5",
			"6",
			"7",
			"8",
			"9",
			"10",
			"11",
			"12",
		];

		const result = await barPeriods(
			canvasElement,
			"4.2 Shareholder Returns as a Share of Free Cash Flow",
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** Apple at 390 px, in the light theme. */
export const AppleOnPhone: Story = {
	globals: { ...phone, theme: "light" },
};

/** Apple at 390 px, in the dark theme. */
export const AppleOnPhoneDark: Story = {
	globals: { ...phone, theme: "dark" },
};

/**
 * Play test: Meta at 1280 px, in the light theme. Card 4.4 needs the shares
 * of the year before, so FY2014, the first year, draws no bar.
 */
export const MetaPlatforms: Story = {
	args: { file: metaPlatforms },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"1",
			"2",
			"3",
			"4",
			"5",
			"6",
			"7",
			"8",
			"9",
			"10",
			"11",
		];

		const result = await barPeriods(
			canvasElement,
			"4.4 Change in Shares Outstanding",
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** Meta at 1280 px, in the dark theme. */
export const MetaPlatformsDark: Story = {
	args: { file: metaPlatforms },
	globals: { ...desktop, theme: "dark" },
};

/** Meta at 390 px, in the light theme. */
export const MetaPlatformsOnPhone: Story = {
	args: { file: metaPlatforms },
	globals: { ...phone, theme: "light" },
};

/** Meta at 390 px, in the dark theme. */
export const MetaPlatformsOnPhoneDark: Story = {
	args: { file: metaPlatforms },
	globals: { ...phone, theme: "dark" },
};

/**
 * Play test: Amazon at 1280 px, in the light theme. Amazon reports no
 * dividends paid line, so the "Data" table of card 4.1 lists share
 * repurchases alone.
 */
export const Amazon: Story = {
	args: { file: amazon },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "4.1 Repurchases and Dividends",
		});
		await userEvent.click(within(card).getByRole("button", { name: "Data" }));

		const expectedResult = ["Share repurchases"];

		const result = within(card)
			.getAllByRole("rowheader")
			.map((header) => header.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Amazon at 1280 px, in the dark theme. */
export const AmazonDark: Story = {
	args: { file: amazon },
	globals: { ...desktop, theme: "dark" },
};

/** Amazon at 390 px, in the light theme. */
export const AmazonOnPhone: Story = {
	args: { file: amazon },
	globals: { ...phone, theme: "light" },
};

/** Amazon at 390 px, in the dark theme. */
export const AmazonOnPhoneDark: Story = {
	args: { file: amazon },
	globals: { ...phone, theme: "dark" },
};
