import type { Meta } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { CompanySourceProvider } from "../../../contexts/CompanySourceContext";
import type { CompanyFile } from "../../../lib/company/companyFile";
import type { StatementLayoutSource } from "../../../lib/company/source";
import { headerControls } from "../../../test/cardControls";
import {
	FINANCIALS_PANEL_META,
	type Story,
	WIDTHS,
	apple,
	bridgeRowsStory,
	costStructureStory,
	firstRowsStory,
	jpmorgan,
	statementStory,
	travelers,
} from "../../../test/financialsPanelStories";
import {
	alwaysFailingStatementLayoutSource,
	alwaysFailingValueOriginSource,
} from "../../../test/fixtures/company/always-failing";
import { oneFilingOriginSource } from "../../../test/fixtures/company/segment-origins";
import { savedImage } from "../../../test/savedImage";
import { ON_A_WIDE_TOUCH_SCREEN } from "../../../test/touchScreens";
import { FinancialsPanel } from "./FinancialsPanel";

/** Apple's file as a new company has it: quarters, and no fiscal year. */
const quartersOnly: CompanyFile = {
	...apple,
	financials: {
		...apple.financials,
		annual: { ...apple.financials.annual, periods: [], line: () => [] },
	},
};

/** Travelers without a value of each line of `lines` in its fiscal years. */
function travelersWithout(...lines: readonly string[]): CompanyFile {
	const { annual } = travelers.financials;
	return {
		...travelers,
		financials: {
			...travelers.financials,
			annual: {
				...annual,
				line: (concept) =>
					lines.includes(concept)
						? annual.periods.map(() => null)
						: annual.line(concept),
			},
		},
	};
}

/** The parts of the costs in the layout of an insurer. */
const INSURER_COST_PARTS = [
	"PolicyholderBenefitsAndClaims",
	"PolicyAcquisitionCostAmortization",
	"InterestCreditedToPolicyholders",
];

const failingLayouts = alwaysFailingStatementLayoutSource();

/** A source that never answers, so the panel stays in its loading state. */
const neverAnsweringLayouts: StatementLayoutSource = {
	layouts: () => new Promise(() => {}),
};

/**
 * The Financials panel on the gold company file of Apple: the statement
 * switch, the "Download all periods (CSV)" button, and the
 * cards of each statement. The cash flow adds the cash bridge and free cash
 * flow against another measure. Each statement shows annual and quarterly, in
 * both themes, at 1280 px and at 390 px.
 */
const meta: Meta<typeof FinancialsPanel> = {
	...FINANCIALS_PANEL_META,
	title: "Pages/CompanyPage/FinancialsPanel/Statements",
	component: FinancialsPanel,
	tags: ["autodocs"],
};

export default meta;

/**
 * Play test: pressing the statement that is already pressed keeps it
 * pressed, so one statement is always pressed.
 */
export const PressedStatementStays: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const income = canvas.getByRole("button", { name: "Income statement" });
		await userEvent.click(income);

		const expectedResult = "true";

		const result = income.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: in Apple's cash flow statement, the free cash flow row header
 * and figures of card 2.1 read in semibold, a step above the medium weight
 * of a subtotal.
 */
export const FreeCashFlowSemibold: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		const table = canvas.getByRole("region", { name: "2.1 Cash Flow" });
		const header = await within(table).findByRole("rowheader", {
			name: "Free cash flow",
		});
		const figure = header.closest("tr")?.querySelector("td") ?? header;

		const expectedResult = ["600", "600"];

		const result = [header, figure].map(
			(element) => getComputedStyle(element).fontWeight,
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple's income statement by fiscal year at 1280 px, in the light theme. */
export const IncomeAnnual = statementStory(
	"income",
	"annual",
	"light",
	"desktop",
);

/** Apple's income statement by fiscal year at 1280 px, in the dark theme. */
export const IncomeAnnualDark = statementStory(
	"income",
	"annual",
	"dark",
	"desktop",
);

/** Apple's income statement by fiscal year at 390 px, in the light theme. */
export const IncomeAnnualOnPhone = statementStory(
	"income",
	"annual",
	"light",
	"phone",
);

/** Apple's income statement by fiscal year at 390 px, in the dark theme. */
export const IncomeAnnualOnPhoneDark = statementStory(
	"income",
	"annual",
	"dark",
	"phone",
);

/** Apple's income statement by quarter at 1280 px, in the light theme. */
export const IncomeQuarterly = statementStory(
	"income",
	"quarterly",
	"light",
	"desktop",
);

/** Apple's income statement by quarter at 1280 px, in the dark theme. */
export const IncomeQuarterlyDark = statementStory(
	"income",
	"quarterly",
	"dark",
	"desktop",
);

/** Apple's income statement by quarter at 390 px, in the light theme. */
export const IncomeQuarterlyOnPhone = statementStory(
	"income",
	"quarterly",
	"light",
	"phone",
);

/** Apple's income statement by quarter at 390 px, in the dark theme. */
export const IncomeQuarterlyOnPhoneDark = statementStory(
	"income",
	"quarterly",
	"dark",
	"phone",
);

/** Apple's balance sheet by fiscal year at 1280 px, in the light theme. */
export const BalanceAnnual = statementStory(
	"balance",
	"annual",
	"light",
	"desktop",
);

/** Apple's balance sheet by fiscal year at 1280 px, in the dark theme. */
export const BalanceAnnualDark = statementStory(
	"balance",
	"annual",
	"dark",
	"desktop",
);

/** Apple's balance sheet by fiscal year at 390 px, in the light theme. */
export const BalanceAnnualOnPhone = statementStory(
	"balance",
	"annual",
	"light",
	"phone",
);

/** Apple's balance sheet by fiscal year at 390 px, in the dark theme. */
export const BalanceAnnualOnPhoneDark = statementStory(
	"balance",
	"annual",
	"dark",
	"phone",
);

/** Apple's balance sheet by quarter at 1280 px, in the light theme. */
export const BalanceQuarterly = statementStory(
	"balance",
	"quarterly",
	"light",
	"desktop",
);

/** Apple's balance sheet by quarter at 1280 px, in the dark theme. */
export const BalanceQuarterlyDark = statementStory(
	"balance",
	"quarterly",
	"dark",
	"desktop",
);

/** Apple's balance sheet by quarter at 390 px, in the light theme. */
export const BalanceQuarterlyOnPhone = statementStory(
	"balance",
	"quarterly",
	"light",
	"phone",
);

/** Apple's balance sheet by quarter at 390 px, in the dark theme. */
export const BalanceQuarterlyOnPhoneDark = statementStory(
	"balance",
	"quarterly",
	"dark",
	"phone",
);

/** Apple's cash flow by fiscal year at 1280 px, in the light theme. */
export const CashFlowAnnual = statementStory(
	"cashFlow",
	"annual",
	"light",
	"desktop",
);

/** Apple's cash flow by fiscal year at 1280 px, in the dark theme. */
export const CashFlowAnnualDark = statementStory(
	"cashFlow",
	"annual",
	"dark",
	"desktop",
);

/** Apple's cash flow by fiscal year at 390 px, in the light theme. */
export const CashFlowAnnualOnPhone = statementStory(
	"cashFlow",
	"annual",
	"light",
	"phone",
);

/** Apple's cash flow by fiscal year at 390 px, in the dark theme. */
export const CashFlowAnnualOnPhoneDark = statementStory(
	"cashFlow",
	"annual",
	"dark",
	"phone",
);

/** Apple's cash flow by quarter at 1280 px, in the light theme. */
export const CashFlowQuarterly = statementStory(
	"cashFlow",
	"quarterly",
	"light",
	"desktop",
);

/** Apple's cash flow by quarter at 1280 px, in the dark theme. */
export const CashFlowQuarterlyDark = statementStory(
	"cashFlow",
	"quarterly",
	"dark",
	"desktop",
);

/** Apple's cash flow by quarter at 390 px, in the light theme. */
export const CashFlowQuarterlyOnPhone = statementStory(
	"cashFlow",
	"quarterly",
	"light",
	"phone",
);

/** Apple's cash flow by quarter at 390 px, in the dark theme. */
export const CashFlowQuarterlyOnPhoneDark = statementStory(
	"cashFlow",
	"quarterly",
	"dark",
	"phone",
);

/** Play test: the income statement of JPMorgan starts with its interest income. */
export const BankIncomeAnnual = firstRowsStory(jpmorgan, [
	"Interest income",
	"Interest expense",
	"Net interest income",
	"Noninterest income",
	"Net revenue",
	"Provision for credit losses",
	"Noninterest expense",
	"Income before tax",
	"Income tax",
	"Net income",
]);

/** The income statement of JPMorgan at 390 px, in the dark theme. */
export const BankIncomeOnPhoneDark: Story = {
	args: { file: jpmorgan },
	globals: { ...WIDTHS.phone, theme: "dark" },
};

/**
 * Play test: the income statement of Travelers starts with its premiums and
 * its investment income, above the revenue.
 */
export const InsurerIncomeAnnual = firstRowsStory(travelers, [
	"Premiums earned",
	"Net investment income",
	"Other revenue",
	"Total revenue",
	"Benefits, losses and expenses",
	"Income before tax",
	"Income tax",
	"Net income",
]);

/** The income statement of Travelers at 390 px, in the dark theme. */
export const InsurerIncomeOnPhoneDark: Story = {
	args: { file: travelers },
	globals: { ...WIDTHS.phone, theme: "dark" },
};

/** Play test: the bridge of JPMorgan runs through its income before tax, with no cost of revenue. */
export const BankBridge = bridgeRowsStory(jpmorgan, [
	"Net revenue",
	"Provision for credit losses",
	"Noninterest expense",
	"Income before tax",
	"Income tax",
	"Net income",
]);

/** JPMorgan with an income before tax that leaves other expenses in one year and other income in the next. */
function jpmorganWithOtherItems(): CompanyFile {
	const { annual } = jpmorgan.financials;
	return {
		...jpmorgan,
		financials: {
			...jpmorgan.financials,
			annual: {
				...annual,
				line: (concept) =>
					concept === "PretaxIncome"
						? annual
								.line(concept)
								.map((value, at) => value && value + (at % 2 ? 1e9 : -1e9))
						: annual.line(concept),
			},
		},
	};
}

/**
 * Play test: a click on "Other expenses" of a bank's bridge opens its filed
 * facts. The row is "Other income" in the year before, so the select has a name
 * for both, and the title has the label of the year.
 */
export const BankBridgeRowOpensFacts: Story = {
	args: { file: jpmorganWithOtherItems() },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const card = within(
			within(canvasElement).getByRole("region", { name: /^2\.3 / }),
		);

		const expectedResult = "Other expenses, FY2025";

		await userEvent.click(
			card.getByRole("rowheader", { name: "Other expenses" }),
		);
		const view = within(await page.findByRole("dialog"));
		const result = view.getByRole("heading", { level: 2 }).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the bridge of Travelers runs from its revenue, minus its costs, to its income before tax. */
export const InsurerBridge = bridgeRowsStory(travelers, [
	"Total revenue",
	"Benefits, losses and expenses",
	"Income before tax",
	"Income tax",
	"Net income",
]);

/**
 * Play test: an insurer that files neither its income before tax nor the total
 * of its costs, at 390 px in the dark theme. A line says how the card computes
 * the income before tax.
 */
export const InsurerBridgeComputedOnPhoneDark: Story = {
	args: { file: travelersWithout("PretaxIncome", "BenefitsLossesAndExpenses") },
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = true;

		const result =
			within(canvasElement).queryByText(/holds no income before tax/) !== null;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: card 2.4 of JPMorgan draws its provision and the parts of its noninterest expense. */
export const BankCosts = costStructureStory(jpmorgan, {
	caption: "Each cost as a share of revenue · percent",
	legend: [
		"Provision for credit losses",
		"Salaries and benefits",
		"Occupancy",
		"Other noninterest expense",
	],
});

/** Play test: an insurer that files only the total of its costs draws one line, which the caption names. */
export const InsurerCostsOneLine = costStructureStory(
	travelersWithout(...INSURER_COST_PARTS),
	{
		caption: "Benefits, losses and expenses as a share of revenue · percent",
		legend: [],
	},
);

/** Play test: an insurer without a cost has no card 2.4, so card 2.3 takes the full width. */
export const InsurerWithoutCosts: Story = {
	args: {
		file: travelersWithout("BenefitsLossesAndExpenses", ...INSURER_COST_PARTS),
	},
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const bridge = canvas.getByRole("region", {
			name: "2.3 Revenue to Net Income",
		});
		const expectedResult = { costs: null, fullWidth: true };

		const result = {
			costs: canvas.queryByRole("region", { name: "2.4 Cost Structure" }),
			fullWidth: bridge.offsetWidth === bridge.parentElement?.clientWidth,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The panel at 1280 px, in the light theme, when the layouts do not load. */
export const LayoutsFailed: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	render: (args) => (
		<CompanySourceProvider layouts={failingLayouts}>
			<FinancialsPanel {...args} />
		</CompanySourceProvider>
	),
};

/** The panel at 390 px, in the dark theme, while the layouts load. */
export const LayoutsLoadingOnPhoneDark: Story = {
	globals: { ...WIDTHS.phone, theme: "dark" },
	render: (args) => (
		<CompanySourceProvider layouts={neverAnsweringLayouts}>
			<FinancialsPanel {...args} />
		</CompanySourceProvider>
	),
};

/**
 * Play test: the balance sheet of a company without a fiscal year disables
 * the download, since only the latest quarter has values.
 */
export const DownloadWithoutFiscalYear: Story = {
	args: { file: quartersOnly },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "Balance sheet" }),
		);
		const button = canvas.getByRole("button", { name: /^Download/ });

		const expectedResult = { disabled: true };

		const result = { disabled: button.hasAttribute("disabled") };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: on a wide touch screen, each control in the header of the income statement cards is at least 44 px tall. */
export const HeaderControlsOnTouchScreen: Story = {
	...ON_A_WIDE_TOUCH_SCREEN,
	play: async ({ canvasElement }) => {
		const expectedResult = [
			{ name: "Facts", isTall: true },
			{ name: "Data", isTall: true },
			{ name: "Save as image", isTall: true },
			{ name: "Facts", isTall: true },
			{ name: "Period of the bridge", isTall: true },
			{ name: "Save as image", isTall: true },
			{ name: "Data", isTall: true },
			{ name: "Save as image", isTall: true },
		];

		const result = headerControls(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a quarterly bridge saves an image that names its quarter and its filing, and whose address opens the quarterly cash flow. */
export const SavedImageOfAQuarterlyBridge: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.desktop, theme: "light" },
	decorators: [
		(Story, { args }) => (
			<CompanySourceProvider origins={oneFilingOriginSource(args.file)}>
				<Story />
			</CompanySourceProvider>
		),
	],
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));

		const expectedResult = {
			title: "Cash Bridge · Q4 FY2026 · USD",
			source: "Source: 1 quarterly report (10-Q) filed with the SEC in 2009",
			opensPage: true,
			name: "AAPL-cash-bridge-q4-fy2026-quarterly.png",
		};

		const { title, name, source, text } = await savedImage(
			canvasElement,
			/^2\.3/,
		);
		const result = {
			title,
			source,
			opensPage: text?.includes(
				"arkadic.com/companies/AAPL/cash-flow?period=quarterly",
			),
			name,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: if the facts do not load, the image of a fourth quarter says that we calculated each value of the bridge. */
export const SavedImageOfAFourthQuarterWithoutFacts: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.desktop, theme: "light" },
	decorators: [
		(Story) => (
			<CompanySourceProvider origins={alwaysFailingValueOriginSource()}>
				<Story />
			</CompanySourceProvider>
		),
	],
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));

		const expectedResult = {
			source: "Source: SEC filings",
			note: "Arkadic calculated the values from the filings.",
		};

		const { source, note } = await savedImage(canvasElement, /^2\.3/);
		const result = { source, note };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: without facts, the image of the income bridge of a fourth quarter says that we calculated each value. */
export const SavedImageOfAnIncomeBridgeWithoutFacts: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.desktop, theme: "light" },
	decorators: [
		(Story) => (
			<CompanySourceProvider origins={alwaysFailingValueOriginSource()}>
				<Story />
			</CompanySourceProvider>
		),
	],
	play: async ({ canvasElement }) => {
		const expectedResult = {
			title: "Revenue to Net Income · Q4 FY2026 · USD",
			note: "Arkadic calculated the values from the filings.",
		};

		const { title, note } = await savedImage(canvasElement, /^2\.3/);
		const result = { title, note };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: in a third quarter, Apple files its net income but not the cash flows of the three months. Without facts, the image says that we calculated some of the values. */
export const SavedImageOfAThirdQuarterWithoutFacts: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.desktop, theme: "light" },
	decorators: [
		(Story) => (
			<CompanySourceProvider origins={alwaysFailingValueOriginSource()}>
				<Story />
			</CompanySourceProvider>
		),
	],
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		await userEvent.click(
			canvas.getByRole("combobox", { name: "Period of the bridge" }),
		);
		await userEvent.click(
			await within(document.body).findByRole("option", { name: "Q3 FY2026" }),
		);

		const expectedResult = {
			title: "Cash Bridge · Q3 FY2026 · USD",
			note: "Arkadic calculated some of the values from the filings.",
		};

		const { title, note } = await savedImage(canvasElement, /^2\.3/);
		const result = { title, note };

		await expect(result).toEqual(expectedResult);
	},
};
