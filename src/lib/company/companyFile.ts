import type { PeriodView } from "./tabs";
import type { IsoDate, Nullable } from "./types";

/**
 * The sections of a company file, `companies/{cik}.json` of schema
 * version 2, 3, or 4, in the app's own types. `parseCompanyFile` builds it. DESIGN.md
 * §8 "Data" names the tabs that read each section. The shares section fills
 * `shares` and `shareClasses`, and the section `share_counts` fills
 * `filedShareCounts` and `shareSplits`.
 */
export interface CompanyFile {
	readonly company: CompanyProfile;
	readonly financials: FinancialsHistory;
	/**
	 * The standard concepts that the latest annual report provably does not
	 * report. Empty when the file names none, which gives no reason for a missing value.
	 */
	readonly notReported: readonly NotReportedConcept[];
	readonly shares: readonly ShareCount[];
	/** The classes of the common shares, by `member`. Empty when the file holds no class. */
	readonly shareClasses: readonly ShareClass[];
	/**
	 * Every share count as the company files it, by concept, place, and member.
	 * Empty when the file holds none.
	 */
	readonly filedShareCounts: readonly FiledShareCount[];
	/** The stock splits, oldest filing first. Empty when the file holds none. */
	readonly shareSplits: readonly ShareSplit[];
	readonly segments: SegmentsHistory;
	/** The large customers as the company files them, by fiscal year. Empty when the file holds none. */
	readonly largeCustomers: readonly LargeCustomer[];
	/** The companies that name this company as a large customer. */
	readonly dependentCompanies: DependentCompanies;
	readonly filings: readonly FiledReport[];
	readonly facts: CompanyFacts;
}

/**
 * Where the filed facts behind the values of the company file are. A value without an
 * origin has no known facts.
 */
export type CompanyFacts =
	/** The company file holds the origins. Each list is empty when it names no facts. */
	| { readonly kind: "included"; readonly origins: CompanyOrigins }
	/** A facts file holds the origins of several companies, at `path` under the folder of the gold files. */
	| { readonly kind: "separate"; readonly path: string };

/**
 * The industry template of a company. It says which layout its statements
 * follow. `industrial` covers most companies, so it names no industry.
 * `gold/DESIGN.md` in `arkad` defines it.
 */
export type IndustryTemplate =
	"industrial" | "bank" | "insurer" | "broker_dealer" | "real_estate";

/** Who the company is, and the date of the data. The masthead reads it. */
export interface CompanyProfile {
	/** The CIK with ten digits, such as `0000320193`. */
	readonly cik: string;
	/** The name in the form of `readableName`, such as `APPLOVIN CORP` for the filed `AppLovin Corp`. */
	readonly name: string;
	/** The name in the form of `untaggedName`, such as `AppLovin Corp`. */
	readonly filedName: string;
	/** The tickers of the company, the main ticker first. */
	readonly tickers: readonly string[];
	/** The currency of every amount, such as `USD`. */
	readonly currency: string;
	/** The month in which the fiscal year ends, `1` to `12`. */
	readonly fiscalYearEndMonth: Nullable<number>;
	/** The SIC code with four digits. */
	readonly sic: Nullable<string>;
	/** The industry template, or `null` when the file names none that the app knows. */
	readonly template: Nullable<IndustryTemplate>;
	/** The date of the data that the file comes from. */
	readonly asOf: IsoDate;
}

/** A fiscal year or a fiscal quarter, with the label that the page prints. */
export interface FiscalPeriod {
	readonly endsOn: IsoDate;
	/** Such as `FY2026` or `Q3 FY2026`. `periodLabels.ts` holds the rule. */
	readonly label: string;
}

/** A standard concept that a filing provably does not report. */
export interface NotReportedConcept {
	/** Such as `OperatingIncome`. */
	readonly concept: string;
	/** The annual report that proves it. */
	readonly accessionNumber: string;
}

/** The statements and the metrics of a company, by fiscal year and by quarter. */
export interface FinancialsHistory {
	readonly annual: FinancialsBlock;
	readonly quarterly: FinancialsBlock;
}

/**
 * The lines and the metrics of one block of periods, oldest period first.
 * Every array has one entry per period, in the order of `periods`.
 */
export interface FinancialsBlock {
	readonly periods: readonly FiscalPeriod[];
	/**
	 * The standard concepts that the company reports, such as `Revenue`, by the
	 * keys of `lines`. A derived flag of a concept without a line is left out.
	 */
	readonly concepts: readonly string[];
	/**
	 * Returns the values of the line of `concept`. A missing value is `null`.
	 * A line that the company does not report is all `null`.
	 */
	line(concept: string): readonly Nullable<number>[];
	/**
	 * Returns `true` for each period whose value of `concept` is a derived
	 * quarter. A line without derived quarters is all `false`.
	 */
	derived(concept: string): readonly boolean[];
	readonly metrics: FinancialMetrics;
}

/**
 * The metrics of each period. A ratio is a fraction, so `0.25` is 25%. The
 * parser computes `pretaxMargin`. Gold computes every other metric, and
 * `gold/DESIGN.md` in `arkad` defines them. For a bank, gold leaves
 * `grossMargin` and `operatingMargin` all `null`. A ratio over revenue is `null`
 * where the revenue is not above zero. `revenueGrowth` is `null` where the
 * revenue a year before is missing or not above zero.
 */
export interface FinancialMetrics {
	readonly grossMargin: readonly Nullable<number>[];
	readonly operatingMargin: readonly Nullable<number>[];
	readonly netMargin: readonly Nullable<number>[];
	/** `PretaxIncome` over `Revenue`. */
	readonly pretaxMargin: readonly Nullable<number>[];
	readonly researchDevelopmentShare: readonly Nullable<number>[];
	readonly freeCashFlow: readonly Nullable<number>[];
	readonly freeCashFlowMargin: readonly Nullable<number>[];
	readonly shareholderReturns: readonly Nullable<number>[];
	readonly cashAndInvestments: readonly Nullable<number>[];
	readonly revenueGrowth: readonly Nullable<number>[];
}

/** The common shares outstanding at one balance sheet date, adjusted for splits. */
export interface ShareCount {
	/** The balance sheet date, labeled as a quarter. */
	readonly period: FiscalPeriod;
	readonly sharesOutstanding: number;
	/** The product of the splits after the first filing for the date. `1` if none. */
	readonly splitFactor: number;
}

/**
 * One class of the common shares, such as Class A. `sharesOutstanding` has
 * one entry per entry of `CompanyFile.shares`, adjusted for splits. An entry
 * is `null` where the file holds no count of the class on that date.
 */
export interface ShareClass {
	/** The member as filed, such as `CommonClassA`. */
	readonly member: string;
	/** The name that the page prints, such as `Class A`. */
	readonly name: string;
	readonly sharesOutstanding: readonly Nullable<number>[];
}

/** The stock that a share count covers. */
export type ShareKind = "common" | "preferred" | "redeemable" | "treasury";

/**
 * What a share count measures: a balance (`outstanding`, `issued`,
 * `authorized`, `held`), or the shares bought back over a period.
 */
export type ShareMeasure =
	| "outstanding"
	| "issued"
	| "authorized"
	| "held"
	| "bought_into_treasury"
	| "bought_back"
	| "bought_and_retired";

/**
 * Where the filing puts a share count: on the whole company, on a class of
 * stock, or on a component of equity.
 */
export type SharePlace = "company" | "class" | "component";

/**
 * One share count of the company as filed, over its periods. Two counts can
 * hold the same share, such as Class A and "Class A and Class B", so a sum of
 * counts can be wrong.
 */
export interface FiledShareCount {
	/** The standard concept, such as `CommonTreasurySharesHeld`. */
	readonly concept: string;
	/** `null` when the filed element does not name the stock. */
	readonly kind: Nullable<ShareKind>;
	readonly measure: ShareMeasure;
	readonly place: SharePlace;
	/** The member as filed, such as `CommonClassA`. `null` for the place `company`. */
	readonly member: Nullable<string>;
	/** The name that the page prints, such as `Class A`. `null` for the place `company`. */
	readonly name: Nullable<string>;
	/** The values, sorted by `endsOn` and then by `startsOn`. */
	readonly values: readonly FiledShareValue[];
}

/** One value of a {@link FiledShareCount}, not adjusted for splits. */
export interface FiledShareValue {
	/** The first day of the period. `null` for a balance, and where the filing gives none. */
	readonly startsOn: Nullable<IsoDate>;
	/** The date of the balance, or the last day of the period. */
	readonly endsOn: IsoDate;
	readonly value: number;
	readonly filedOn: IsoDate;
}

/** One stock split. */
export interface ShareSplit {
	/** The date of the first filing that shows the split. */
	readonly filedOn: IsoDate;
	/** The number of new shares per old share, such as `10`. */
	readonly ratio: number;
}

/** The revenue and the operating income of each segment, by fiscal year. */
export interface SegmentsHistory {
	readonly fiscalYears: readonly FiscalPeriod[];
	readonly segments: readonly Segment[];
}

/**
 * How a segment splits the company: by line of business, by region, by
 * product, or as a part of one business segment. Schema version 2 holds only
 * the first two.
 */
export type SegmentAxis = "business" | "geographic" | "product" | "subsegment";

/** One segment of the company. Each array has one entry per fiscal year. */
export interface Segment {
	readonly axis: SegmentAxis;
	/** The member as filed, such as `aapl:AmericasSegmentMember`. */
	readonly member: string;
	/**
	 * The name that the page prints, such as `Americas`: the full name of the
	 * file. A file without one gives its short name, which ends with `…` when
	 * gold cut it at 24 characters.
	 */
	readonly name: string;
	/**
	 * The business segment that holds this entry, when the filing names one,
	 * such as the segment of a `subsegment` or of a `product`. `null` when the
	 * filing names none, and in each file of schema version 2.
	 */
	readonly parentMember: Nullable<string>;
	readonly revenue: readonly Nullable<number>[];
	readonly operatingIncome: readonly Nullable<number>[];
}

/** The share of one large customer in the total revenue of one fiscal year, from the annual report of that year. */
export interface LargeCustomer {
	readonly fiscalYear: FiscalPeriod;
	/** The member as filed, such as `WalmartInc` or `CustomerA`. */
	readonly member: string;
	/** The name that the page prints, such as `Walmart Inc.` or `Customer A`. */
	readonly name: string;
	/** A fraction of the total revenue, such as `0.29`. */
	readonly share: number;
	/** The CIK of the listed company that the name stands for, or `null` when gold does not know one. */
	readonly customerCik: Nullable<string>;
	/** Whether the member is several customers together, such as `Ten Largest Customers`. */
	readonly isGroup: boolean;
	/** The annual report that holds the share. */
	readonly accessionNumber: string;
}

/** The companies that name this company as a large customer in their latest annual report. */
export interface DependentCompanies {
	/** The number of all companies that gold finds. The file holds only some of them, and the real number can be higher. */
	readonly count: number;
	/** The companies with the largest shares, largest first. */
	readonly companies: readonly DependentCompany[];
}

/** A company that names another one as a large customer. */
export interface DependentCompany {
	readonly cik: string;
	/** The name in the form of `readableName`, such as `APPLOVIN CORP`. */
	readonly name: string;
	/** The name in the form of `untaggedName`, such as `AppLovin Corp`. */
	readonly filedName: string;
	/** The fiscal year of the share. */
	readonly fiscalYear: FiscalPeriod;
	/** The share of the customer in the total revenue of this company, a fraction such as `0.29`. */
	readonly share: number;
	/** The annual report that holds the share. */
	readonly accessionNumber: string;
}

/**
 * The form of a periodic report: a 10-K, a 10-Q, a transition report, the annual
 * report of a foreign company (20-F, or 40-F for a Canadian one), or an amendment.
 */
export type ReportForm =
	| "10-K"
	| "10-Q"
	| "10-KT"
	| "10-QT"
	| "10-K/A"
	| "10-Q/A"
	| "10-KT/A"
	| "10-QT/A"
	| "20-F"
	| "20-F/A"
	| "40-F"
	| "40-F/A";

/** The fiscal period that a report names: the year, or a quarter. */
export type ReportPeriod = "FY" | "Q1" | "Q2" | "Q3" | "Q4";

/** One periodic report of the company, on one of the forms of {@link ReportForm}. */
export interface FiledReport {
	/** Such as `0000320193-26-000026`. */
	readonly accessionNumber: string;
	readonly form: ReportForm;
	readonly filedOn: IsoDate;
	/**
	 * The end of the period that the report covers, as filed. It can differ
	 * from the period end by a few days.
	 */
	readonly periodOfReport: Nullable<IsoDate>;
	readonly fiscalYear: Nullable<number>;
	readonly fiscalPeriod: Nullable<ReportPeriod>;
}

/**
 * The filed facts behind the values of one company, one list per section of the
 * company file. A list is empty when the facts of its section are not known.
 */
export interface CompanyOrigins {
	readonly values: readonly ValueOrigin[];
	readonly segments: readonly SegmentOrigin[];
	readonly shares: readonly SharesOrigin[];
	readonly shareCounts: readonly FiledShareCountOrigin[];
}

/** The filed fact that a value of a segment copies. */
export interface SegmentOrigin {
	readonly axis: SegmentAxis;
	/** The business segment that holds the entry, as in {@link Segment}. */
	readonly parentMember: Nullable<string>;
	readonly member: string;
	readonly measure: "revenue" | "operatingIncome";
	/** The end of the fiscal year of the value. */
	readonly yearEnd: IsoDate;
	readonly rule: ValueRule;
	readonly fact: DimensionalFact;
}

/** The filed fact behind a count of `CompanyFile.shares`. */
export interface SharesOrigin {
	/** The date of the count. */
	readonly endsOn: IsoDate;
	/** The class of the count, or `null` for the total of the date. */
	readonly member: Nullable<string>;
	readonly rule: ValueRule;
	readonly fact: DimensionalFact;
	/** The ratio of the splits after the filing. The fact times this ratio, rounded to a whole share, gives the count. */
	readonly laterSplits: number;
}

/** The filed fact that a count of `CompanyFile.filedShareCounts` copies. */
export interface FiledShareCountOrigin {
	/** The standard concept, such as `CommonTreasurySharesHeld`. */
	readonly concept: string;
	readonly place: SharePlace;
	/** `null` for the place `company`. */
	readonly member: Nullable<string>;
	/** The fact without its value, which the count holds. */
	readonly fact: Omit<DimensionalFact, "value">;
}

/** A filed fact that can cover a part of the company. */
export interface DimensionalFact extends FiledFact {
	/** Each axis and member of the fact. Empty for a fact of the whole company. */
	readonly dimensions: readonly FactDimension[];
}

/** One axis of a fact and its member, such as `BusinessSegments` and `Cloud`. */
export interface FactDimension {
	readonly axis: string;
	readonly member: string;
}

/**
 * The origin of one value of a line in `financials`: the filed facts and the
 * rules behind it. The facts of `add` minus the facts of `subtract` give the
 * value. `gold/DESIGN.md` in `arkad`, "`provenance`", defines it.
 */
export interface ValueOrigin {
	/** The standard concept of the line, such as `OperatingCashFlow`. */
	readonly concept: string;
	/** The block of `financials` that holds the value. */
	readonly view: PeriodView;
	/** The end of the period of the value. */
	readonly endsOn: IsoDate;
	readonly rules: readonly ValueRule[];
	readonly add: readonly FiledFact[];
	readonly subtract: readonly FiledFact[];
	/** The facts of the same filings and periods that do not count. */
	readonly leftOut: readonly LeftOutFact[];
}

/** One rule of a calculation, in words. */
export interface ValueRule {
	/** Such as `Full year - first nine months`. */
	readonly formula: string;
	/** One sentence that says why the rule holds. */
	readonly reason: string;
}

/**
 * One amount as the company filed it: money in the currency of the company, or
 * a number of shares.
 */
export interface FiledFact {
	/** The element, of US GAAP or of the company, such as `NetCashProvidedByUsedInOperatingActivities`. */
	readonly element: string;
	readonly value: number;
	/** The first day of the period. `null` for a balance at `endsOn`, and where the filing gives none. */
	readonly startsOn: Nullable<IsoDate>;
	readonly endsOn: IsoDate;
	/** The filing that holds the fact. */
	readonly accessionNumber: string;
}

/** A filed fact that does not count, with the reason. */
export interface LeftOutFact {
	readonly fact: FiledFact;
	/** `null` when the app does not know the reason of the file. */
	readonly reason: Nullable<LeftOutReason>;
}

/** Why a filed fact does not count. */
export type LeftOutReason =
	/** Its amount is zero. */
	| "zero"
	/** A counted fact already holds its amount. */
	| "part_of_counted_fact"
	/** It buys intangible or crypto assets. */
	| "not_capital_expenditure"
	/** It covers only a part of the operating cash flow. */
	| "part_of_operating_cash_flow"
	/** It also covers investing and financing cash flows. */
	| "covers_other_flows"
	/** Another element counts for the line. */
	| "other_element_counts";
