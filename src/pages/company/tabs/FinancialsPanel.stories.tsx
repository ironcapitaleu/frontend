import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { PeriodSwitch } from "../../../components/company/PeriodSwitch";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { COMPANY_TABS, type PeriodView } from "../../../lib/company/tabs";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { FinancialsPanel } from "./FinancialsPanel";
import { STATEMENTS, type StatementKey } from "./statementTable";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);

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

const WIDTHS = {
	desktop: { viewport: { value: "desktop", isRotated: false } },
	phone: { viewport: { value: "phone", isRotated: false } },
} as const;

/**
 * The Financials panel on the gold company file of Apple: the statement
 * switch, the Annual / Quarterly switch, the "Download CSV" button, and cards
 * 2.1 and 2.2. Each statement shows annual and quarterly, in both themes, at 1280 px
 * and at 390 px.
 */
const meta: Meta<typeof FinancialsPanel> = {
	title: "Pages/CompanyPage/FinancialsPanel",
	component: FinancialsPanel,
	tags: ["autodocs"],
	args: { tab: COMPANY_TABS[1], file: apple, period: "annual" },
	parameters: { viewport: { options: VIEWPORTS } },
	render: (args) => (
		<FinancialsPanel
			{...args}
			periodSwitch={<PeriodSwitch value={args.period} onChange={() => {}} />}
		/>
	),
	decorators: [
		(Story) => (
			<div className="p-4">
				<Story />
			</div>
		),
	],
};

export default meta;
type Story = StoryObj<typeof FinancialsPanel>;

/** The caption of card 2.2 for Apple in each view. */
const TABLE_CAPTIONS: Record<PeriodView, string> = {
	annual: "FY2014 to FY2026 · newest first",
	quarterly: "Q2 FY2014 to Q4 FY2026 · newest first",
};

/**
 * A story of `statement` in `view`, in `theme` at `width`. Its play test
 * first presses another statement, then this one. It checks that this
 * statement is pressed, the titles of cards 2.1 and 2.2, and the caption of
 * card 2.2, which names the periods of the view.
 */
function statementStory(
	statement: StatementKey,
	view: PeriodView,
	theme: "light" | "dark",
	width: keyof typeof WIDTHS,
): Story {
	const { label, title } =
		STATEMENTS.find(({ key }) => key === statement) ?? STATEMENTS[0];
	const other =
		STATEMENTS.find(({ key }) => key !== statement) ?? STATEMENTS[0];
	return {
		args: { period: view },
		globals: { ...WIDTHS[width], theme },
		play: async ({ canvasElement }) => {
			const canvas = within(canvasElement);
			await userEvent.click(canvas.getByRole("button", { name: other.label }));
			await userEvent.click(canvas.getByRole("button", { name: label }));
			const card = canvas.getByRole("region", { name: `2.2 ${title} Table` });

			const expectedResult = {
				pressed: "true",
				titles: [`2.1 ${title}`, `2.2 ${title} Table`],
				caption: TABLE_CAPTIONS[view],
			};

			const result = {
				pressed: canvas
					.getByRole("button", { name: label })
					.getAttribute("aria-pressed"),
				titles: canvas
					.getAllByRole("heading", { level: 2 })
					.map((heading) => heading.textContent),
				caption: card.querySelector('[data-slot="card-description"]')
					?.textContent,
			};

			await expect(result).toEqual(expectedResult);
		},
	};
}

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

/**
 * Play test: Apple's quarterly income statement at 1280 px. Q4 FY2026 is a
 * derived quarter, so its revenue takes a dotted underline and reads as
 * derived, and its diluted EPS is a dimmed `—`.
 */
export const DerivedQuarter: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const cellsOf = (name: string) =>
			within(
				canvas.getByRole("rowheader", { name }).closest("tr") as HTMLElement,
			).getAllByRole("cell")[0].textContent;

		const underline = getComputedStyle(
			canvas.getByText("$114.5B", { selector: "span" }),
		).textDecorationStyle;

		const expectedResult = {
			revenue: "$114.5B, derived",
			underline: "dotted",
			eps: "—no value",
			note: true,
		};

		const result = {
			revenue: cellsOf("Revenue"),
			underline,
			eps: cellsOf("Diluted EPS, split-adjusted"),
			note:
				canvas.queryByText(/A dotted underline marks a derived quarter/) !==
				null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's quarterly income statement at 390 px. The table scrolls
 * to its oldest quarter, and the column of the line names stays in place.
 */
export const ScrollsWithFixedLines: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const container = canvasElement.querySelector(
			'[data-slot="table-container"]',
		) as HTMLElement;
		const name = canvas.getByRole("rowheader", { name: "Revenue" });
		const before = name.getBoundingClientRect().left;
		container.scrollLeft = container.scrollWidth;

		const expectedResult = { scrolled: true, nameLeft: before };

		const result = await waitFor(() => {
			if (container.scrollLeft === 0) throw new Error("No scroll yet");
			return {
				scrolled: container.scrollLeft > 0,
				nameLeft: name.getBoundingClientRect().left,
			};
		});

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's quarterly income statement at 1280 px. Card 2.1 draws
 * the latest 20 quarters, and its legend names "Derived quarter".
 */
export const ChartOfLatestQuarters: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(
			within(canvasElement).getByRole("region", {
				name: "2.1 Income Statement",
			}),
		);

		const expectedResult = {
			caption: "Q1 FY2022 to Q4 FY2026 · USD",
			legend: true,
		};

		const result = {
			caption: card.getByText(/· USD$/).textContent,
			legend: (await card.findAllByText("Derived quarter")).length > 0,
		};

		await expect(result).toEqual(expectedResult);
	},
};
