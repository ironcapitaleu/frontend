import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import {
	expect,
	fireEvent,
	screen,
	userEvent,
	waitFor,
	within,
} from "storybook/test";

import { CompanySourceProvider } from "../../../contexts/CompanySourceContext";
import type { ValueOriginSource } from "../../../lib/company/source";
import type { PeriodView } from "../../../lib/company/tabs";
import {
	NO_ORIGINS,
	parseCompanyFile,
} from "../../../lib/company/parseCompanyFile";
import { headerControls } from "../../../test/cardControls";
import { failingOnceValueOriginSource } from "../../../test/fixtures/company/failing-once";
import { provenanceCompanyFile } from "../../../test/fixtures/company/provenance-company-file";
import { ON_A_WIDE_TOUCH_SCREEN } from "../../../test/touchScreens";
import { FactsCard } from "./FactsCard";
import { OverviewChart } from "./OverviewChart";
import { overviewCards } from "./overviewCards";

const snowflake = parseCompanyFile(provenanceCompanyFile());

function cardOf(view: PeriodView, file = snowflake, wanted = "1.4") {
	const card = overviewCards(file, view).find(
		({ number }) => number === wanted,
	);
	if (card === undefined) throw new Error(`Overview has no card ${wanted}`);
	const chart: React.ComponentProps<typeof FactsCard>["chart"] = (
		onBarClick,
	) => <OverviewChart card={card} onBarClick={onBarClick} />;
	return { file, tab: "overview" as const, view, card, chart };
}

/** The file of Snowflake without a free cash flow, and with `returns` as its shareholder returns. */
function withoutFreeCashFlow(returns: readonly (number | null)[]) {
	const { financials } = snowflake;
	const freeCashFlow = [null, null];
	return {
		...snowflake,
		financials: {
			...financials,
			annual: {
				...financials.annual,
				metrics: {
					...financials.annual.metrics,
					freeCashFlow,
					shareholderReturns: returns,
				},
			},
		},
	};
}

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
 * A card of a chart whose values open their filed facts. The stories use cards of
 * Overview. Most of them show card 1.4 on the cash flow of Snowflake. FY2026 and its fourth
 * quarter name their filed facts. FY2025 and the third quarter do not.
 */
const meta: Meta<typeof FactsCard> = {
	title: "Pages/CompanyPage/FactsCard",
	component: FactsCard,
	tags: ["autodocs"],
	args: cardOf("annual"),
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
type Story = StoryObj<typeof FactsCard>;

/** Opens the view with a click on the bar of a series in a period, both counted from 0. */
async function clickBar(
	canvasElement: HTMLElement,
	series: number,
	period: number,
) {
	const bar = await waitFor(() => {
		const mark = canvasElement.querySelector(
			`[data-mark][data-series="${series}"][data-period="${period}"]`,
		);
		if (!mark) throw new Error("The bar has not drawn yet");
		return mark;
	});
	const { left, top, width, height } = bar.getBoundingClientRect();
	fireEvent.click(bar, {
		clientX: left + width / 2,
		clientY: top + height / 2,
	});
	return screen.findByRole("dialog");
}

/** Waits until the option `name` of an open select has the focus. */
function focusOf(name: string) {
	return waitFor(() => {
		if (screen.getByRole("option", { name }) !== document.activeElement) {
			throw new Error(`The option ${name} has no focus`);
		}
	});
}

/** Play test: a click on the bar of FY2025 opens the view of that year, not of the latest one. */
export const OpenedByABar: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			title: "Free cash flow, FY2025",
			amount: "$884,052,000",
		};

		const dialog = await clickBar(canvasElement, 0, 0);
		const result = {
			title: within(dialog).getByRole("heading", { level: 2 }).textContent,
			amount: dialog.querySelector('[aria-live="polite"]')?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: at 390 px in the dark theme, the keyboard opens the view and picks another period. */
export const OpenedByKeyboardOnPhoneDark: Story = {
	args: cardOf("quarterly"),
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = "Free cash flow, Q3 FY2026";

		within(canvasElement).getByRole("button", { name: "Facts" }).focus();
		await userEvent.keyboard("{Enter}");
		const dialog = await screen.findByRole("dialog");
		within(dialog).getByRole("combobox", { name: "Period" }).focus();
		await userEvent.keyboard("{Enter}");
		await focusOf("Q4 FY2026");
		await userEvent.keyboard("{ArrowDown}");
		await focusOf("Q3 FY2026");
		await userEvent.keyboard("{Enter}");
		const result = await waitFor(() => {
			const title = within(dialog).getByRole("heading", { level: 2 });
			if (!title.textContent?.includes("Q3")) throw new Error("Not yet");
			return title.textContent;
		});

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: "Facts" shows the amount of the latest quarter, not of the fiscal year that ends on the same day. */
export const KnownFactsOfAQuarter: Story = {
	args: cardOf("quarterly"),
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = "$765,085,000";

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Facts" }),
		);
		const dialog = await screen.findByRole("dialog");
		const result = dialog.querySelector('[aria-live="polite"]')?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a value without known facts says so. */
export const WithoutKnownFacts: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = 1;

		const dialog = await clickBar(canvasElement, 1, 1);
		const result = (
			await within(dialog).findAllByText(
				"The filed facts behind this value are not in our data.",
			)
		).length;

		await expect(result).toBe(expectedResult);
	},
};

/** The CIKs that the page asked facts for. */
const requested: string[] = [];
const recordingOrigins: ValueOriginSource = {
	origins: async ({ company }) => {
		requested.push(company.cik);
		return NO_ORIGINS;
	},
};

/** Play test: the card asks for the facts on the first click, not before, and not again on a second click. */
export const LoadsOnTheFirstClick: Story = {
	globals: { ...desktop, theme: "light" },
	decorators: [
		(Story) => (
			<CompanySourceProvider origins={recordingOrigins}>
				<Story />
			</CompanySourceProvider>
		),
	],
	beforeEach: () => {
		requested.length = 0;
	},
	play: async ({ canvasElement }) => {
		const expectedResult = { before: 0, after: 1 };

		const before = requested.length;
		await clickBar(canvasElement, 0, 0);
		await userEvent.keyboard("{Escape}");
		await waitFor(() => {
			if (screen.queryByRole("dialog")) throw new Error("Still open");
		});
		await clickBar(canvasElement, 0, 0);
		const result = { before, after: requested.length };

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: after a failed load, "Try again" shows the filed facts. The focus
 * moves to the part that loads, because the button goes away.
 */
export const LoadsAfterARetry: Story = {
	globals: { ...desktop, theme: "light" },
	decorators: [
		(Story) => {
			const [origins] = React.useState(failingOnceValueOriginSource);
			return (
				<CompanySourceProvider origins={origins}>
					<Story />
				</CompanySourceProvider>
			);
		},
	],
	play: async ({ canvasElement }) => {
		const expectedResult = "Facts and calculation";

		const dialog = await clickBar(canvasElement, 0, 1);
		await userEvent.click(
			await within(dialog).findByRole("button", { name: "Try again" }),
		);
		// Only the origins of the value give this text.
		await within(dialog).findByText("Operating cash flow as filed");
		const result = document.activeElement?.getAttribute("aria-label");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: "Facts" opens the shareholder returns of a company without a free cash flow, such as a bank. */
export const WithoutFreeCashFlow: Story = {
	args: cardOf("annual", withoutFreeCashFlow([1932333000, null])),
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = "Repurchases and dividends, FY2025";

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Facts" }),
		);
		const result = within(await screen.findByRole("dialog")).getByRole(
			"heading",
			{ level: 2 },
		).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** The file of Snowflake with lines that hold no filed facts. */
function withLines(lines: Readonly<Record<string, readonly number[]>>) {
	const { financials } = snowflake;
	return {
		...snowflake,
		financials: {
			...financials,
			annual: {
				...financials.annual,
				line: (concept: string) => lines[concept] ?? [null, null],
			},
		},
	};
}

/** Play test: a click on a bar of card 1.1 opens the net income of its year. */
export const NetIncomeOfCard11: Story = {
	args: cardOf(
		"annual",
		withLines({
			Revenue: [3626396000, 4684000000],
			NetIncome: [-1289202000, -1332000000],
		}),
		"1.1",
	),
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			title: "Net income, FY2025",
			amount: "−$1,289,202,000",
		};

		const dialog = await clickBar(canvasElement, 1, 0);
		const result = {
			title: within(dialog).getByRole("heading", { level: 2 }).textContent,
			amount: dialog.querySelector('[aria-live="polite"]')?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: on a phone, "Facts" of card 1.5 opens the debt of a company without cash and investments. */
export const TotalDebtOfCard15OnPhoneDark: Story = {
	args: cardOf(
		"annual",
		withLines({ LongTermDebtIncludingCurrentMaturities: [100, 200] }),
		"1.5",
	),
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = "Total long-term debt, FY2026";

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Facts" }),
		);
		const result = within(await screen.findByRole("dialog")).getByRole(
			"heading",
			{ level: 2 },
		).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** The file of Snowflake with a net income, a revenue, and the two ratios of card 1.2 and card 1.3. */
const withRatios = (() => {
	const file = withLines({
		Revenue: [3626396000, 4683946000],
		NetIncome: [-1289202000, -1331000000],
	});
	const { annual } = file.financials;
	const metrics = {
		...annual.metrics,
		netMargin: [-0.355505, -0.284162],
		revenueGrowth: [null, 0.291625],
	};
	return {
		...file,
		financials: { ...file.financials, annual: { ...annual, metrics } },
	};
})();

/** Play test: "Facts" of the lines of card 1.2 opens the latest margin, over its revenue. */
export const NetMarginOfCard12: Story = {
	args: cardOf("annual", withRatios, "1.2"),
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			title: "Net margin, FY2026",
			amount: "−28.4%",
			divisor: "÷ divided by $4,683,946,000",
		};

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Facts" }),
		);
		const dialog = await screen.findByRole("dialog");
		const divisor = await within(dialog).findByText("divided by");
		const result = {
			title: within(dialog).getByRole("heading", { level: 2 }).textContent,
			amount: dialog.querySelector('[aria-live="polite"]')?.textContent,
			divisor: divisor.parentElement?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a click on the bar of card 1.3 compares the revenue with the year before. */
export const GrowthOfCard13OnPhoneDark: Story = {
	args: cardOf("annual", withRatios, "1.3"),
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			title: "Revenue growth, FY2026",
			divisor: "÷ divided by $3,626,396,000",
		};

		const dialog = await clickBar(canvasElement, 0, 1);
		const divisor = await within(dialog).findByText("divided by");
		const result = {
			title: within(dialog).getByRole("heading", { level: 2 }).textContent,
			divisor: divisor.parentElement?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: "Facts" of card 1.8 shows the average equity that divides the net income. */
export const ReturnOnEquityOfCard18: Story = {
	args: cardOf(
		"annual",
		withLines({
			NetIncome: [-1289202000, -1331000000],
			Equity: [3000000000, 2000000000],
			Assets: [9000000000, 9200000000],
		}),
		"1.8",
	),
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			title: "Return on equity, FY2026",
			amount: "−53.2%",
			average:
				"Average equity, ($3,000,000,000 + $2,000,000,000) ÷ 2÷ divided by $2,500,000,000",
		};

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Facts" }),
		);
		const dialog = await screen.findByRole("dialog");
		const average = await within(dialog).findByText(/^Average equity/);
		const result = {
			title: within(dialog).getByRole("heading", { level: 2 }).textContent,
			amount: dialog.querySelector('[aria-live="polite"]')?.textContent,
			average: average.parentElement?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a chart without a value has no "Facts" button. */
export const WithoutValues: Story = {
	args: cardOf("annual", withoutFreeCashFlow([null, null])),
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = null;

		const result = within(canvasElement).queryByRole("button", {
			name: "Facts",
		});

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: on a phone, each button in the header of the card is at least 44 px tall. */
export const HeaderButtonsOnPhone: Story = {
	args: cardOf("annual"),
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			{ name: "Save as image", isTall: true },
			{ name: "Data", isTall: true },
			{ name: "Facts", isTall: true },
		];

		const result = headerControls(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: on a wide touch screen, each button in the header of the card is at least 44 px tall. */
export const HeaderButtonsOnTouchScreen: Story = {
	...ON_A_WIDE_TOUCH_SCREEN,
	args: cardOf("annual"),
	play: HeaderButtonsOnPhone.play,
};
