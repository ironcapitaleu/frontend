import { TOTAL_DEBT } from "../../pages/company/tabs/debtLine";
import { AXIS_NOUNS } from "../company/axisNouns";
import type { CompanyFile } from "../company/companyFile";
import type { TabPart } from "../company/tabs";
import type { Nullable, TabKey } from "../company/types";

/** The texts of one tab in the head of the page, without the name of the site. */
export interface TabTexts {
	/** What the title says after the company, such as `Dividend and Buyback History`. */
	readonly title: string;
	readonly description: string;
}

/** The maximum number of splits in the title. The description names all of them. */
const TITLE_SPLITS = 2;

const LIST = new Intl.ListFormat("en-US", { type: "conjunction" });

/**
 * Returns the texts of `tab` for `company`, which is its name with its ticker.
 *
 * The title names only the figures that `file` holds, so a company without a
 * dividend gets no "Dividend" there. The description of Segments follows the same
 * rule, and every other description is fixed. If the file is `null`, or holds none
 * of the figures of the tab, the title names the tab in general words. With `part`, the texts name
 * that statement or that breakdown alone.
 */
export function tabTexts(
	tab: TabKey,
	company: string,
	file: CompanyFile | null,
	part?: TabPart,
): TabTexts {
	switch (tab) {
		case "overview":
			return {
				title: overviewTitle(file),
				description: fromFilings(
					"Revenue, margins, free cash flow, and debt",
					company,
				),
			};
		case "financials":
			if (part === "balance") {
				return {
					title: "Balance Sheet",
					description: fromFilings(
						"Balance sheet with assets, liabilities, and equity",
						company,
					),
				};
			}
			if (part === "cashFlow") {
				return {
					title: "Cash Flow Statement",
					description: fromFilings(
						"Cash flow statement with operating, investing, and financing cash flow",
						company,
					),
				};
			}
			return {
				title: "Income Statement, Balance Sheet, and Cash Flow",
				description: fromFilings(
					"Income statement, balance sheet, and cash flow statement",
					company,
				),
			};
		case "segments":
			if (part === "geographic" || part === "product") {
				return breakdownTexts(company, file, part);
			}
			return segmentTexts(company, file);
		case "shareholderReturns":
			return {
				title: returnsTitle(file),
				description: fromFilings(
					"Dividends, share buybacks, and share count",
					company,
				),
			};
		case "capitalStructure":
			return {
				title: capitalTitle(file),
				description: fromFilings("Debt, equity, and shares", company),
			};
		case "filings":
			return {
				title: filingsTitle(file),
				description: `The SEC filings of ${company} that Arkadic reads.`,
			};
	}
}

/** A company without revenue gets the general title, because its other figures alone say little about it. */
function overviewTitle(file: CompanyFile | null): string {
	if (!hasLine(file, "Revenue")) {
		return "Financials and SEC Filings";
	}
	const figures = [
		"Revenue",
		hasProfit(file) && "Profit",
		hasFigure(file?.financials.annual.metrics.freeCashFlow) && "Free Cash Flow",
	].filter((name) => name !== false);
	return `Financials: ${LIST.format(figures)}`;
}

/** Whether a year ends with a profit. */
function hasProfit(file: CompanyFile | null): boolean {
	const income = file?.financials.annual.line("NetIncome") ?? [];
	return income.some((value) => value !== null && value > 0);
}

/**
 * The title names the operating income if the business segments hold one. It then
 * leaves out the other splits, because most companies report no operating income
 * for them. A company without these figures gets a title that names its large customers, or the
 * companies that name it as one.
 */
function segmentTexts(company: string, file: CompanyFile | null): TabTexts {
	const revenue = splitsWith(file, "revenue");
	const income = splitsWith(file, "operatingIncome");
	const parts = [
		revenue.length > 0 && `revenue by ${LIST.format(revenue).toLowerCase()}`,
		income.length > 0 &&
			`operating income by ${LIST.format(income).toLowerCase()}`,
	].filter((part) => part !== false);
	if (parts.length === 0 && file !== null && file.largeCustomers.length > 0) {
		return {
			title: "Large Customers",
			description: fromFilings(
				"Large customers and their share of the revenue",
				company,
			),
		};
	}
	if (
		parts.length === 0 &&
		file !== null &&
		file.dependentCompanies.companies.length > 0
	) {
		return {
			title: "Companies That Rely on It",
			description: `The companies that name ${company} as a large customer in their filings with the SEC.`,
		};
	}
	return {
		title: segmentTitle(revenue, income),
		description:
			parts.length === 0
				? fromFilings("Business segments, products, and regions", company)
				: `Segment financials of ${company} from its filings with the SEC: ${parts.join(", and ")}.`,
	};
}

/** The texts of the page of one breakdown, such as `Revenue by Product`. */
function breakdownTexts(
	company: string,
	file: CompanyFile | null,
	breakdown: "geographic" | "product",
): TabTexts {
	const noun = AXIS_NOUNS[breakdown];
	const figures = [
		splitsWith(file, "revenue").includes(noun) && "Revenue",
		splitsWith(file, "operatingIncome").includes(noun) && "Operating Income",
	].filter((name) => name !== false);
	const names = figures.length === 0 ? "Figures" : LIST.format(figures);
	return {
		title: `${names} by ${noun}`,
		description: `${sentenceCase(names)} by ${noun.toLowerCase()} of ${company}, from its filings with the SEC.`,
	};
}

function sentenceCase(text: string): string {
	return text.charAt(0) + text.slice(1).toLowerCase();
}

function segmentTitle(
	revenue: readonly string[],
	income: readonly string[],
): string {
	if (income.includes("Segment")) {
		return revenue.includes("Segment")
			? "Revenue and Operating Income by Segment"
			: "Operating Income by Segment";
	}
	return revenue.length === 0
		? "Segments"
		: `Revenue by ${LIST.format(revenue.slice(0, TITLE_SPLITS))}`;
}

function returnsTitle(file: CompanyFile | null): string {
	const returns = [
		hasLine(file, "DividendsPaid") && "Dividend",
		hasLine(file, "ShareRepurchases") && "Buyback",
	].filter((name) => name !== false);
	return returns.length === 0
		? "Shareholder Returns"
		: `${LIST.format(returns)} History`;
}

/**
 * The title says "Long-Term Debt" and not "Total Debt", because both lines leave
 * out the short-term borrowings. The second line also leaves out the part of the
 * long-term debt that is due within a year, so it is no total.
 */
function capitalTitle(file: CompanyFile | null): string {
	if (hasLine(file, TOTAL_DEBT.line)) {
		return "Total Long-Term Debt and Capital Structure";
	}
	return hasLine(file, "LongTermDebt")
		? "Long-Term Debt and Capital Structure"
		: "Capital Structure";
}

function filingsTitle(file: CompanyFile | null): string {
	const forms = ["10-K", "10-Q", "20-F", "40-F"].filter((form) =>
		file?.filings.some((report) => report.form === form),
	);
	return forms.length === 0
		? "SEC Filings"
		: `SEC Filings: ${LIST.format(forms)}`;
}

/** Returns the words of the splits in which an entry holds a value of `field`. */
function splitsWith(
	file: CompanyFile | null,
	field: "revenue" | "operatingIncome",
): string[] {
	return Object.entries(AXIS_NOUNS)
		.filter(([axis]) =>
			file?.segments.segments.some(
				(segment) => segment.axis === axis && hasFigure(segment[field]),
			),
		)
		.map(([, noun]) => noun);
}

function hasLine(file: CompanyFile | null, line: string): boolean {
	return hasFigure(file?.financials.annual.line(line));
}

/** Whether a year holds a value other than zero. A company that files a dividend of zero pays none. */
function hasFigure(values: readonly Nullable<number>[] = []): boolean {
	return values.some((value) => value !== null && value !== 0);
}

/** Returns a description that names what a tab shows and where the figures come from. */
function fromFilings(shows: string, company: string): string {
	return `${shows} of ${company}, from its filings with the SEC.`;
}
