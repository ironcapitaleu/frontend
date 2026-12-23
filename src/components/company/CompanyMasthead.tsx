import type * as React from "react";

import type {
	CompanyProfile,
	IndustryTemplate,
} from "@/lib/company/companyFile";
import { cn } from "@/lib/utils";

/** Props for {@link CompanyMasthead}. */
interface CompanyMastheadProps extends React.ComponentProps<"header"> {
	company: CompanyProfile;
}

const MONTHS = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
] as const;

/**
 * The label of each industry template. `industrial` has none, because it covers
 * most companies, from Apple to UnitedHealth, and so names no industry.
 */
const INDUSTRY_LABELS: Readonly<Record<IndustryTemplate, string | null>> = {
	industrial: null,
	bank: "Bank",
	insurer: "Insurer",
	broker_dealer: "Broker-dealer",
	real_estate: "Real estate",
};

/**
 * The look of the two mono lines. They are data, not running prose, so they
 * take neither the `65ch` limit nor the justified text of a `<p>`.
 */
const MONO_LINE =
	"max-w-none text-left font-monospace text-sm text-muted-foreground tabular-nums";

/**
 * The phone sizes of the company name, each with the most letters a word can
 * hold and still fit on one line of a 320 px phone, such as 15 letters for
 * `PHARMACEUTICALS` at `text-3xl`.
 */
const PHONE_NAME_SIZES = [
	{ maxLetters: 12, className: "text-4xl" },
	{ maxLetters: 15, className: "text-3xl" },
] as const;

/** The phone size of a name whose longest word has more than 15 letters. */
const SMALLEST_PHONE_NAME_SIZE = "text-2xl";

/**
 * The masthead of the company page, the first region of every tab
 * (DESIGN.md §8 "Shared Layout"). A mono line names the tickers, the industry,
 * the CIK, the SIC code, the currency and the month in which the fiscal year
 * ends. Only a bank, an insurer, a broker-dealer or a real estate company has an
 * industry label. The company name sits under it in `font-classic`. At the
 * right, a mono line names the date of the data and says that it comes from SEC
 * filings.
 *
 * On a phone the first line shows the first ticker, the industry and the
 * currency only, and the name gets smaller when its longest word is long, so no
 * word breaks.
 */
function CompanyMasthead({
	company,
	className,
	...props
}: CompanyMastheadProps) {
	return (
		<header
			data-slot="company-masthead"
			className={cn(
				"flex flex-col gap-3 pb-6 md:flex-row md:flex-wrap md:items-end md:gap-4",
				className,
			)}
			{...props}
		>
			<div className="flex min-w-0 flex-col gap-1.5">
				<p className={MONO_LINE}>
					<span className="hidden md:inline">{identityLine(company)}</span>
					<span className="md:hidden">{phoneIdentityLine(company)}</span>
				</p>
				<h1
					className={cn(
						"font-classic font-medium leading-tight break-words md:text-48",
						phoneNameSize(company.name),
					)}
				>
					{company.name}
				</h1>
			</div>
			<p className={cn(MONO_LINE, "md:ml-auto")}>{asOfLine(company)}</p>
		</header>
	);
}

/**
 * The size of the company name on a phone, from its longest word, so that the
 * word fits on one line. A name of short words keeps the largest size.
 */
function phoneNameSize(name: string): string {
	const longestWord = Math.max(...name.split(/\s+/).map((word) => word.length));
	const size = PHONE_NAME_SIZES.find(
		({ maxLetters }) => longestWord <= maxLetters,
	);
	return size?.className ?? SMALLEST_PHONE_NAME_SIZE;
}

/**
 * The first line of the masthead on a desktop, such as
 * `AAPL · CIK 0000320193 · SIC 3571 · USD · Fiscal year ends in September`.
 * A company with more than one ticker lists them all, the main ticker first.
 * The industry follows the tickers, such as `JPM · Bank`. A missing industry,
 * SIC code or year end month, or an empty list of tickers, leaves its part out.
 */
function identityLine(company: CompanyProfile): string {
	const month = company.fiscalYearEndMonth;
	return [
		company.tickers.join(", "),
		industryLabel(company),
		`CIK ${company.cik}`,
		company.sic === null ? null : `SIC ${company.sic}`,
		company.currency,
		month === null ? null : `Fiscal year ends in ${MONTHS[month - 1]}`,
	]
		.filter((part) => part !== null && part !== "")
		.join(" · ");
}

/** The first line of the masthead on a phone, such as `AAPL · USD` or `JPM · Bank · USD`. */
function phoneIdentityLine(company: CompanyProfile): string {
	return [company.tickers[0], industryLabel(company), company.currency]
		.filter((part) => part !== undefined && part !== null)
		.join(" · ");
}

/** The industry of the company, such as `Bank`, or `null` when its template names none. */
function industryLabel({ template }: CompanyProfile): string | null {
	return template === null ? null : INDUSTRY_LABELS[template];
}

/** The line that dates the data, such as `Data as of 2026-12-04 · from SEC filings`. */
function asOfLine(company: CompanyProfile): string {
	return `Data as of ${company.asOf} · from SEC filings`;
}

export {
	asOfLine,
	CompanyMasthead,
	type CompanyMastheadProps,
	identityLine,
	phoneIdentityLine,
	phoneNameSize,
};
