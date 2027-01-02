import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import { annualOnlyCompanyFile } from "@/test/fixtures/company/annual-only-company-file";
import { appleWithProducts } from "@/test/fixtures/company/apple-with-products";
import { goldCompanyFiles } from "@/test/fixtures/company/gold-company-files";
import { minimalCompanyFile } from "@/test/fixtures/company/minimal-company-file";
import { CompanySummary } from "./CompanySummary";

const desktop = { viewport: { value: "desktop", isRotated: false } };
const phone = { viewport: { value: "mobile1", isRotated: false } };

/** The company page for a reader without JavaScript, on the gold fixtures. */
const meta: Meta<typeof CompanySummary> = {
	title: "Company/CompanySummary",
	component: CompanySummary,
	tags: ["autodocs"],
	args: { file: parseCompanyFile(goldCompanyFiles.AAPL), tab: "overview" },
};

export default meta;
type Story = StoryObj<typeof CompanySummary>;

/** Apple at 1280 px, in the light theme. The key figures sit in one row. */
export const Light: Story = { globals: { ...desktop, theme: "light" } };

/** Apple at 1280 px, in the dark theme. */
export const Dark: Story = { globals: { ...desktop, theme: "dark" } };

/** Alphabet on a phone. The key figures sit in two columns, and each link is at least 44 px high. */
export const Phone: Story = {
	args: { file: parseCompanyFile(goldCompanyFiles.GOOGL) },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const links = within(canvasElement).getAllByRole("link");

		const expectedResult: string[] = [];

		const result = links
			.filter((link) => link.getBoundingClientRect().height < 44)
			.map((link) => link.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** A company without a revenue in its last year. The summary leaves the figure out. */
export const FewFigures: Story = {
	args: { file: parseCompanyFile(minimalCompanyFile()) },
	globals: { ...desktop, theme: "light" },
};

/** A company whose last fiscal year is old, on a phone. A line above the figures says so. */
export const OldFigures: Story = {
	args: {
		file: parseCompanyFile({
			...annualOnlyCompanyFile("JPY"),
			as_of: "2032-12-28",
		}),
	},
	globals: { ...phone, theme: "light" },
};

/** The Financials tab of Apple: the main figures of the last five fiscal years. */
export const Financials: Story = {
	args: { tab: "financials" },
	globals: { ...desktop, theme: "light" },
};

/** The balance sheet page of Apple: the main lines of that statement alone. */
export const BalanceSheet: Story = {
	args: { tab: "financials", statement: "balance" },
	globals: { ...desktop, theme: "light" },
};

/** The cash flow page of Apple, in the dark theme. */
export const CashFlow: Story = {
	args: { tab: "financials", statement: "cashFlow" },
	globals: { ...desktop, theme: "dark" },
};

/** The Segments tab of Apple with its products, in the dark theme. It shows every split. */
export const Segments: Story = {
	args: { file: appleWithProducts(), tab: "segments" },
	globals: { ...desktop, theme: "dark" },
};

/** The Segments tab of Meta on a phone. Each loss of Reality Labs keeps its minus sign on its line. */
export const LossOnPhone: Story = {
	args: { file: parseCompanyFile(goldCompanyFiles.META), tab: "segments" },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const lineCount = (cell: HTMLElement) => {
			const range = document.createRange();
			range.selectNodeContents(cell);
			return new Set([...range.getClientRects()].map(({ top }) => top)).size;
		};

		const expectedResult: (string | null)[] = [];

		const result = within(canvasElement)
			.getAllByRole("cell")
			.filter((cell) => lineCount(cell) > 1)
			.map((cell) => cell.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** The Shareholder returns tab of Alphabet. It paid no dividend in some years, so a cell reads `—`. */
export const MissingValue: Story = {
	args: {
		file: parseCompanyFile(goldCompanyFiles.GOOGL),
		tab: "shareholderReturns",
	},
	globals: { ...desktop, theme: "light" },
};

/** The Capital structure tab of Apple, in the light theme. */
export const CapitalStructure: Story = {
	args: { tab: "capitalStructure" },
	globals: { ...desktop, theme: "light" },
};

/** The Financials tab on a phone. The table scrolls, and the page keeps its width. */
export const FinancialsOnPhone: Story = {
	args: { tab: "financials" },
	globals: { ...phone, theme: "light" },
	play: async () => {
		const page = document.documentElement;

		const expectedResult = page.clientWidth;

		const result = page.scrollWidth;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * A document with the class `js`, as a browser with JavaScript has it. The summary is hidden. The
 * test removes the class at its end, so the catalog leaves this story out.
 */
export const HiddenWithJavaScript: Story = {
	tags: ["!dev", "!autodocs"],
	play: async ({ canvasElement }) => {
		const summary = canvasElement.querySelector("main") as HTMLElement;

		const expectedResult = "none";

		document.documentElement.classList.add("js");
		const result = getComputedStyle(summary).display;
		document.documentElement.classList.remove("js");

		await expect(result).toBe(expectedResult);
	},
};
