import type { Meta } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { bankCompanyFile } from "../../../test/fixtures/company/bank-company-file";
import {
	FINANCIALS_PANEL_META,
	type Story,
	WIDTHS,
	statementStory,
} from "../../../test/financialsPanelStories";
import { FinancialsPanel } from "./FinancialsPanel";

/**
 * The Financials panel on the gold company file of Apple: the statement
 * switch, the Annual / Quarterly switch, the "Download all periods (CSV)" button, and the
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

/** The income statement of a bank at 390 px, in the dark theme. */
export const BankIncomeOnPhoneDark: Story = {
	args: { file: parseCompanyFile(bankCompanyFile()) },
	globals: { ...WIDTHS.phone, theme: "dark" },
};

/** Play test: the income statement of a bank at 1280 px. The income before tax opens to its margin. */
export const BankIncomeAnnual: Story = {
	args: { file: parseCompanyFile(bankCompanyFile()) },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const table = within(canvasElement).getByRole("region", {
			name: "2.1 Income Statement",
		});
		await userEvent.click(
			within(table).getByRole("button", { name: "Expand all" }),
		);

		const expectedResult = ["Pretax margin", "Net margin"];

		const result = within(table)
			.getAllByRole("rowheader")
			.map(({ textContent }) => textContent)
			.filter((name) => name?.includes("margin"));

		await expect(result).toEqual(expectedResult);
	},
};
