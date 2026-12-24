// SPIKE STA-1037. A prototype, never merged.
import { formatAmount } from "../../components/sideBySide/comparisonChart";
import { formatPercent } from "../../pages/company/tabs/chartSeries";
import { edgarFilingIndexUrl } from "../../pages/company/tabs/filingsTable";
import type { CompanyFile } from "../company/companyFile";
import { formatDate } from "../company/dates";
import type { PageHead } from "./pageHead";

const ESCAPES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
};
export const escapeHtml = (text: string) =>
	text.replace(/[&<>"]/g, (char) => ESCAPES[char]);

/** The tags of the head, without the title. */
export function headTags(head: PageHead): string {
	const e = escapeHtml;
	return [
		head.description && `<meta name="description" content="${e(head.description)}">`,
		head.canonical && `<link rel="canonical" href="${e(head.canonical)}">`,
		!head.indexable && `<meta name="robots" content="noindex">`,
		`<meta property="og:site_name" content="Arkadic">`,
		`<meta property="og:type" content="website">`,
		`<meta property="og:title" content="${e(head.title)}">`,
		head.description && `<meta property="og:description" content="${e(head.description)}">`,
		head.canonical && `<meta property="og:url" content="${e(head.canonical)}">`,
		`<meta name="twitter:card" content="summary">`,
	]
		.filter(Boolean)
		.join("");
}

/** The facts of the company, from the same parsed file as the page. */
export function companyBody({ company, financials, filings }: CompanyFile): string {
	const { annual } = financials;
	const last = annual.periods.length - 1;
	const period = annual.periods[last];
	const amount = (value: number | null | undefined) =>
		value == null ? null : formatAmount(value, company.currency);
	const percent = (value: number | null | undefined) =>
		value == null ? null : formatPercent(value);
	const figures: [string, string | null][] =
		period === undefined
			? []
			: [
					["Revenue", amount(annual.line("Revenue")[last])],
					["Net income", amount(annual.line("NetIncome")[last])],
					["Net margin", percent(annual.metrics.netMargin[last])],
					["Free cash flow", amount(annual.metrics.freeCashFlow[last])],
				];
	const rows = figures
		.filter(([, value]) => value !== null)
		.map(([name, value]) => `<tr><th scope="row">${name}</th><td>${value}</td></tr>`)
		.join("");
	const links = filings
		.toSorted((a, b) => b.filedOn.localeCompare(a.filedOn))
		.slice(0, 5)
		.map((filing) => {
			const url = edgarFilingIndexUrl(company.cik, filing.accessionNumber);
			return url === null
				? ""
				: `<li><a href="${url}">${filing.form}, filed on ${formatDate(filing.filedOn)}</a></li>`;
		})
		.join("");
	return `<main><h1>${escapeHtml(company.name)}</h1><p>${escapeHtml(
		[company.tickers.join(", "), `CIK ${company.cik}`].filter(Boolean).join(" · "),
	)}</p>${
		rows &&
		`<table><caption>${period.label}, the year to ${formatDate(period.endsOn)}, in ${company.currency}</caption>${rows}</table>`
	}<h2>SEC filings</h2><ul>${links}</ul></main>`;
}
