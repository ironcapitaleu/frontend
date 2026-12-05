import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { COMPANY_TABS } from "../../../lib/company/tabs";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { OverviewPanel } from "./OverviewPanel";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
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
 * Overview cards 1.1 to 1.4 on the gold company files, in the annual and the
 * quarterly view. Each case shows in both themes at 1280 px and at 390 px.
 */
const meta: Meta<typeof OverviewPanel> = {
	title: "Pages/CompanyPage/OverviewPanel",
	component: OverviewPanel,
	tags: ["autodocs"],
	args: {
		tab: COMPANY_TABS[0],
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
type Story = StoryObj<typeof OverviewPanel>;

/** Waits until the margins of card 1.2 have chosen whether their end labels fit, and returns the choice. */
function endLabelChoice(canvasElement: HTMLElement): Promise<string> {
	const card = within(canvasElement).getByRole("region", {
		name: "1.2 Margins",
	});
	return waitFor(() => {
		const choice = card
			.querySelector('[data-slot="end-labels"]')
			?.getAttribute("data-fits");
		if (!choice) throw new Error("The end labels have not chosen yet");
		return choice;
	});
}

/** Play test: Apple by fiscal year at 1280 px, in the light theme. The card titles are those of DESIGN.md §8. */
export const AppleAnnual: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"1.1 Revenue and Net Income",
			"1.2 Margins",
			"1.3 Revenue Growth",
			"1.4 Free Cash Flow Against Shareholder Returns",
		];

		const result = within(canvasElement)
			.getAllByRole("heading", { level: 2 })
			.map((heading) => heading.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple by fiscal year at 1280 px, in the dark theme. Card 1.2
 * takes one column, and its lines carry their end labels.
 */
export const AppleAnnualDark: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = "true";

		const result = await endLabelChoice(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple by fiscal year at 390 px, in the light theme. The end
 * labels of card 1.2 take more than a third of the chart width, so none shows.
 */
export const AppleAnnualOnPhone: Story = {
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = "false";

		const result = await endLabelChoice(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/** Apple by fiscal year at 390 px, in the dark theme. */
export const AppleAnnualOnPhoneDark: Story = {
	globals: { ...phone, theme: "dark" },
};

/**
 * Play test: Apple's latest 20 quarters at 1280 px, in the light theme. Each
 * card draws derived quarters hatched, so each legend names "Derived quarter".
 */
export const AppleQuarterly: Story = {
	args: { period: "quarterly" },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = 4;

		const result = (
			await within(canvasElement).findAllByText("Derived quarter")
		).length;

		await expect(result).toBe(expectedResult);
	},
};

/** Apple's latest 20 quarters at 1280 px, in the dark theme. */
export const AppleQuarterlyDark: Story = {
	args: { period: "quarterly" },
	globals: { ...desktop, theme: "dark" },
};

/** Apple's latest 20 quarters at 390 px, in the light theme. */
export const AppleQuarterlyOnPhone: Story = {
	args: { period: "quarterly" },
	globals: { ...phone, theme: "light" },
};

/** Apple's latest 20 quarters at 390 px, in the dark theme. */
export const AppleQuarterlyOnPhoneDark: Story = {
	args: { period: "quarterly" },
	globals: { ...phone, theme: "dark" },
};

/**
 * Play test: Amazon by fiscal year at 1280 px, in the light theme. Revenue
 * growth needs the year before, so FY2014, the first year, draws no bar.
 */
export const Amazon: Story = {
	args: { file: amazon },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "1.3 Revenue Growth",
		});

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

		const result = await waitFor(() => {
			const periods = [...card.querySelectorAll("[data-mark]")].map((mark) =>
				mark.getAttribute("data-period"),
			);
			if (periods.length === 0) throw new Error("No bar has drawn yet");
			return periods;
		});

		await expect(result).toEqual(expectedResult);
	},
};

/** Amazon by fiscal year at 1280 px, in the dark theme. */
export const AmazonDark: Story = {
	args: { file: amazon },
	globals: { ...desktop, theme: "dark" },
};

/** Amazon by fiscal year at 390 px, in the light theme. */
export const AmazonOnPhone: Story = {
	args: { file: amazon },
	globals: { ...phone, theme: "light" },
};

/** Amazon by fiscal year at 390 px, in the dark theme. */
export const AmazonOnPhoneDark: Story = {
	args: { file: amazon },
	globals: { ...phone, theme: "dark" },
};
