import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";

import { CompanySourceProvider } from "../../../contexts/CompanySourceContext";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { COMPANY_TABS } from "../../../lib/company/tabs";
import { bankCompanyFile } from "../../../test/fixtures/company/bank-company-file";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { appleShareOrigins } from "../../../test/fixtures/company/share-origins";
import {
	minimalCompanyFile,
	minimalMetrics,
} from "../../../test/fixtures/company/minimal-company-file";
import { noOperatingIncomeCompanyFile } from "../../../test/fixtures/company/no-operating-income-company-file";
import { totalDebtCompanyFile } from "../../../test/fixtures/company/total-debt-company-file";
import { savedImage } from "../../../test/savedImage";
import { OverviewPanel } from "./OverviewPanel";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const bank = parseCompanyFile(bankCompanyFile());
const bankWithoutPretaxIncome = parseCompanyFile(
	bankCompanyFile(["PretaxIncome"]),
);
const amazon = parseCompanyFile(goldCompanyFiles.AMZN);
const metaPlatforms = parseCompanyFile(goldCompanyFiles.META);
const nvidia = parseCompanyFile(goldCompanyFiles.NVDA);
const noOperatingIncome = parseCompanyFile(noOperatingIncomeCompanyFile());
const totalDebt = parseCompanyFile(totalDebtCompanyFile());

const example = minimalCompanyFile();
/** A made-up company with a very small equity, so its return on equity is 5,000%. */
const smallEquity = parseCompanyFile({
	...example,
	financials: {
		...example.financials,
		annual: {
			...example.financials.annual,
			lines: { NetIncome: [40, 50], Equity: [1, 1], Assets: [500, 500] },
		},
	},
});

/** A made-up company without goodwill and intangible assets. */
const withoutGoodwill = parseCompanyFile({
	...example,
	financials: {
		...example.financials,
		annual: {
			...example.financials.annual,
			period_ends: ["2023-01-29", "2024-01-28", "2025-01-26", "2026-01-25"],
			lines: {
				NetIncome: [30, 35, 40, 50],
				Equity: [150, 180, 200, 240],
				Assets: [400, 450, 500, 500],
			},
			metrics: minimalMetrics(4),
		},
	},
});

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
 * Overview cards 1.1 to 1.8 on the gold company files, in the annual and the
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
	},
	parameters: { viewport: { options: VIEWPORTS } },
	decorators: [
		(Story) => (
			<CompanySourceProvider>
				<div className="p-4">
					<Story />
				</div>
			</CompanySourceProvider>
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
			"1.5 Cash and Investments Against Long-Term Debt",
			"1.6 Common Shares Outstanding",
			"1.7 Research and Development",
			"1.8 Return on Equity and Assets",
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
 * Play test: Apple's latest 20 quarters at 1280 px, in the light theme. Cards
 * 1.1 to 1.4 and 1.7 draw derived quarters, so each of their legends names
 * "Derived quarter". The balance sheet of card 1.5, the shares of card 1.6
 * and the fiscal years of card 1.8 hold no derived quarter.
 */
export const AppleQuarterly: Story = {
	args: { period: "quarterly" },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = 5;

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
 * Play test: NVIDIA by fiscal year at 1280 px, in the light theme. The note
 * under card 1.6 names both splits.
 */
export const Nvidia: Story = {
	args: { file: nvidia },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "1.6 Common Shares Outstanding",
		});

		const expectedResult =
			"Values before the 4-for-1 split of 2021 and the 10-for-1 split of 2024 are restated on the new basis.";

		const result = card.querySelector('[data-slot="chart-note"]')?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: NVIDIA by fiscal year at 1280 px, in the dark theme. The file
 * holds no long-term debt for FY2014 to FY2019, so card 1.5 draws no debt bar
 * in those years.
 */
export const NvidiaDark: Story = {
	args: { file: nvidia },
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "1.5 Cash and Investments Against Long-Term Debt",
		});

		const expectedResult = ["6", "7", "8", "9", "10", "11", "12"];

		const result = await waitFor(() => {
			const periods = [
				...card.querySelectorAll('[data-mark][data-series="1"]'),
			].map((mark) => mark.getAttribute("data-period"));
			if (periods.length === 0) throw new Error("No debt bar has drawn yet");
			return periods;
		});

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: a company that stops reporting the long-term part of its debt.
 * Card 1.5 draws the total long-term debt of the seven fiscal years that have one.
 */
export const TotalDebtOnly: Story = {
	args: { file: totalDebt },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "1.5 Cash and Investments Against Long-Term Debt",
		});

		const expectedResult = { named: true, bars: 7 };

		const bars = await waitFor(() => {
			const marks = card.querySelectorAll('[data-mark][data-series="1"]');
			if (marks.length === 0) throw new Error("No debt bar has drawn yet");
			return marks.length;
		});
		const result = {
			named: within(card).queryAllByText("Total long-term debt").length > 0,
			bars,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The total long-term debt at 390 px, in the dark theme. */
export const TotalDebtOnlyOnPhoneDark: Story = {
	args: { file: totalDebt },
	globals: { ...phone, theme: "dark" },
};

/** NVIDIA by fiscal year at 390 px, in the light theme. */
export const NvidiaOnPhone: Story = {
	args: { file: nvidia },
	globals: { ...phone, theme: "light" },
};

/** NVIDIA by fiscal year at 390 px, in the dark theme. */
export const NvidiaOnPhoneDark: Story = {
	args: { file: nvidia },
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

/**
 * Play test: Amazon by fiscal year at 1280 px, in the dark theme. Amazon
 * reports no R&D expense, so card 1.7 draws no plot and says so.
 */
export const AmazonDark: Story = {
	args: { file: amazon },
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "1.7 Research and Development",
		});

		const expectedResult = "The company file holds no values for this chart.";

		const result = card.querySelector(
			'[data-slot="period-line-chart"]',
		)?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** The rows of the "Data" table of card 1.8 at the fiscal year `label`, after a press on "Data". */
async function returnsIn(canvasElement: HTMLElement, label: string) {
	const card = within(
		within(canvasElement).getByRole("region", {
			name: "1.8 Return on Equity and Assets",
		}),
	);
	await userEvent.click(card.getByRole("button", { name: "Data" }));
	const column = card
		.getAllByRole("columnheader")
		.findIndex((header) => header.textContent === label);
	return card
		.getAllByRole("row")
		.slice(1)
		.map((row) => [
			row.children[0].textContent,
			row.children[column].textContent,
		]);
}

/** Play test: Apple at 1280 px. Card 1.8 gives the returns of a year with a profit, and its table adds the inputs. */
export const AppleReturns: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			["Return on equity", "142.3%"],
			["Return on assets", "34.6%"],
			["Return on tangible equity", "180.0%"],
			["Net income", "$132.2B"],
			["Equity", "$112.1B"],
			["Assets", "$404.5B"],
			["Goodwill", "—no value"],
			["Intangible assets", "$25.7B"],
		];

		const result = await returnsIn(canvasElement, "FY2026");

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: "Facts" of card 1.8 opens the fiscal year when the switch reads "Quarterly". */
export const ReturnFactsInTheQuarterlyView: Story = {
	args: { period: "quarterly" },
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "1.8 Return on Equity and Assets",
		});

		const expectedResult = {
			title: "Return on equity, FY2026",
			amount: "142.3%",
		};

		await userEvent.click(within(card).getByRole("button", { name: "Facts" }));
		const dialog = await screen.findByRole("dialog");
		const result = {
			title: within(dialog).getByRole("heading", { level: 2 }).textContent,
			amount: dialog.querySelector('[aria-live="polite"]')?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the view of card 1.6 multiplies the filed shares of June 2020 by the 4-for-1 split, at 1280 px. */
export const FactsOfTheShares: Story = {
	globals: { ...desktop, theme: "light" },
	decorators: [
		(Story) => (
			<CompanySourceProvider
				origins={{ origins: async () => appleShareOrigins() }}
			>
				<Story />
			</CompanySourceProvider>
		),
	],
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "1.6 Common Shares Outstanding",
		});

		const expectedResult = [
			"Shares as filed4,283,939,000",
			"Stock splits after the filing× times 4",
		];

		await userEvent.click(within(card).getByRole("button", { name: "Facts" }));
		const sheet = await screen.findByRole("dialog");
		await userEvent.click(
			within(sheet).getByRole("combobox", { name: "Period" }),
		);
		await userEvent.click(
			await screen.findByRole("option", { name: "Q3 FY2020" }),
		);
		const splits = await within(sheet).findByText(
			"Stock splits after the filing",
		);
		const [filed] = within(sheet).getAllByText("Shares as filed");
		const result = [filed, splits].map(
			(name) => name.parentElement?.textContent,
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Amazon at 390 px, in the dark theme. Card 1.8 gives returns below zero for FY2022, a year with a loss. */
export const AmazonReturnsOfALoss: Story = {
	args: { file: amazon },
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			["Return on equity", "−1.9%"],
			["Return on assets", "−0.6%"],
			["Return on tangible equity", "−2.3%"],
			["Net income", "−$2.7B"],
			["Equity", "$146.0B"],
			["Assets", "$462.7B"],
			["Goodwill", "$20.3B"],
			["Intangible assets", "$6.1B"],
		];

		const result = await returnsIn(canvasElement, "FY2022");

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: at 1280 px, the legend of card 1.8 names the bound when a return on equity is 5,000%. */
export const ReturnPastTheBound: Story = {
	args: { file: smallEquity },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "1.8 Return on Equity and Assets",
		});

		const expectedResult = "Above 200%";

		const result = (await within(card).findByText("Above 200%")).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** A company without goodwill and intangible assets at 1280 px. In card 1.8, the return on tangible equity covers the return on equity. */
export const ReturnsWithoutGoodwill: Story = {
	args: { file: withoutGoodwill },
	globals: { ...desktop, theme: "light" },
};

/**
 * Play test: Meta at 390 px, in the light theme. A press on "Return on
 * tangible equity" in the legend of card 1.8 focuses its line.
 */
export const PicksTheReturnOnTangibleEquity: Story = {
	args: { file: metaPlatforms },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(
			within(canvasElement).getByRole("region", {
				name: "1.8 Return on Equity and Assets",
			}),
		);
		const entry = card.getByRole("button", {
			name: "Return on tangible equity",
		});

		const expectedResult = "true";

		await userEvent.click(entry);
		const result = entry.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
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

/** Play test: a bank by fiscal year at 1280 px. Card 1.2 shows the pretax margin and no operating margin. */
export const BankAnnual: Story = {
	args: { file: bank },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "1.2 Margins",
		});
		await within(card).findAllByText("Pretax margin");

		const expectedResult = 0;

		const result = within(card).queryAllByText("Operating margin").length;

		await expect(result).toBe(expectedResult);
	},
};

/** A bank by fiscal year at 390 px, in the dark theme. */
export const BankAnnualOnPhone: Story = {
	args: { file: bank },
	globals: { ...phone, theme: "dark" },
};

/** A bank without an income before tax at 390 px. The caption of card 1.2 names its one margin. */
export const BankWithOneMarginOnPhone: Story = {
	args: { file: bankWithoutPretaxIncome },
	globals: { ...phone, theme: "light" },
};

/** Play test: a company that reports no operating income, at 1280 px. The note of card 1.2 says why the year of the latest report has no operating margin. */
export const NoOperatingIncome: Story = {
	args: { file: noOperatingIncome },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "1.2 Margins",
		});

		const expectedResult =
			"The latest annual report shows no operating income, so the year of that report has no operating margin.";

		const result = card.querySelector('[data-slot="chart-note"]')?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** A company that reports no operating income, at 390 px, in the dark theme. */
export const NoOperatingIncomeOnPhone: Story = {
	args: { file: noOperatingIncome },
	globals: { ...phone, theme: "dark" },
};

/** Play test: the image of a chart of quarters names the quarterly view, in the address and in the name of the file. */
export const SavedImageOfQuarters: Story = {
	args: { period: "quarterly" },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			name: "AAPL-margins-quarterly.png",
			namesQuarterlyView: true,
		};

		const { name, text } = await savedImage(canvasElement, /^1\.2/);
		const result = {
			name,
			namesQuarterlyView: text?.includes(
				"arkadic.com/companies/AAPL?period=quarterly",
			),
		};

		await expect(result).toEqual(expectedResult);
	},
};
