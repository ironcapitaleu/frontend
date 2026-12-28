import { isCik } from "../domain/cik";
import { isAnnualOnly } from "./annualOnly";
import { readableName, untaggedName } from "./name";
import type {
	CompanyFacts,
	CompanyFile,
	CompanyOrigins,
	CompanyProfile,
	DependentCompanies,
	FactDimension,
	FiledFact,
	FiledReport,
	FiledShareCount,
	FiledShareCountOrigin,
	FinancialMetrics,
	FinancialsBlock,
	FiscalPeriod,
	IndustryTemplate,
	LargeCustomer,
	LeftOutReason,
	NotReportedConcept,
	ReportForm,
	ReportPeriod,
	SegmentAxis,
	SegmentOrigin,
	SegmentsHistory,
	ShareClass,
	ShareKind,
	ShareMeasure,
	SharePlace,
	SharesOrigin,
	ValueOrigin,
	ValueRule,
} from "./companyFile";
import {
	InvalidCompanyFile,
	UnequalColumnLengths,
	UnexpectedSchemaVersion,
} from "./errors";
import {
	daysBetween,
	fiscalQuarterLabel,
	fiscalYearLabel,
	labelYearEndMonth,
} from "./periodLabels";
import type { PeriodView } from "./tabs";
import type { IsoDate, Nullable } from "./types";

/** The schema versions of the company file that this parser reads. */
const SCHEMA_VERSIONS = [2, 3, 4] as const;

type SchemaVersion = (typeof SCHEMA_VERSIONS)[number];

/**
 * The year end month of a company with no annual period and no
 * `fiscal_year_end_month`. Its quarters follow the calendar year.
 */
const CALENDAR_YEAR_END_MONTH = 12;

const REPORT_FORMS: readonly ReportForm[] = [
	"10-K",
	"10-Q",
	"10-KT",
	"10-QT",
	"10-K/A",
	"10-Q/A",
	"10-KT/A",
	"10-QT/A",
	"20-F",
	"20-F/A",
	"40-F",
	"40-F/A",
];

const REPORT_PERIODS: readonly ReportPeriod[] = ["FY", "Q1", "Q2", "Q3", "Q4"];

const INDUSTRY_TEMPLATES: readonly IndustryTemplate[] = [
	"industrial",
	"bank",
	"insurer",
	"broker_dealer",
	"real_estate",
];

/** The segment axes of version 3 and later. */
const ALL_SEGMENT_AXES: readonly SegmentAxis[] = [
	"business",
	"geographic",
	"product",
	"subsegment",
];

/** The segment axes of each schema version. */
const SEGMENT_AXES: Readonly<Record<SchemaVersion, readonly SegmentAxis[]>> = {
	2: ["business", "geographic"],
	3: ALL_SEGMENT_AXES,
	4: ALL_SEGMENT_AXES,
};

/** The measures of a segment, as `provenance.segments` names them. */
const SEGMENT_MEASURES = ["revenue", "operating_income"] as const;

const SHARE_KINDS: readonly ShareKind[] = [
	"common",
	"preferred",
	"redeemable",
	"treasury",
];

const SHARE_MEASURES: readonly ShareMeasure[] = [
	"outstanding",
	"issued",
	"authorized",
	"held",
	"bought_into_treasury",
	"bought_back",
	"bought_and_retired",
];

const SHARE_PLACES: readonly SharePlace[] = ["company", "class", "component"];

const PERIOD_VIEWS: readonly PeriodView[] = ["annual", "quarterly"];

const LEFT_OUT_REASONS: readonly LeftOutReason[] = [
	"zero",
	"part_of_counted_fact",
	"not_capital_expenditure",
	"part_of_operating_cash_flow",
	"covers_other_flows",
	"other_element_counts",
];

/**
 * The days by which the period of report of an annual report can differ from
 * the end of its annual period. `gold/DESIGN.md` in `arkad` sets it.
 */
const ANNUAL_REPORT_WINDOW_DAYS = 7;

/** The origins of a company whose facts are not known. */
export const NO_ORIGINS: CompanyOrigins = {
	values: [],
	segments: [],
	shares: [],
	shareCounts: [],
};

/** A metric that the file holds. */
type FiledMetric = Exclude<keyof FinancialMetrics, "pretaxMargin">;

/** The gold name of each metric of the file, by its key in {@link FinancialMetrics}. */
const METRIC_FIELDS: Readonly<Record<FiledMetric, string>> = {
	grossMargin: "gross_margin",
	operatingMargin: "operating_margin",
	netMargin: "net_margin",
	researchDevelopmentShare: "research_development_share",
	freeCashFlow: "free_cash_flow",
	freeCashFlowMargin: "free_cash_flow_margin",
	shareholderReturns: "shareholder_returns",
	cashAndInvestments: "cash_and_investments",
	revenueGrowth: "revenue_growth",
};

type Labeler = (endsOn: IsoDate) => string;

/**
 * Parses a company file, `companies/{cik}.json` of schema version 2, 3, or 4, into
 * its sections. It keeps every `null` as `null`. A file without `shares.classes`
 * holds no share class, and a file without `share_counts` holds no filed share
 * count and no split. A file of version 3 or 4 can also hold the segment axes
 * `product` and `subsegment`, and each of its segments holds a `parent_member`. A
 * file of version 4 also holds the industry template of the company, which can be
 * `null`. The parser ignores the template of a segment. A file without
 * `large_customers` holds no large customer. A file without `dependent_companies`
 * names no dependent company. A file without `not_reported` gives no reason for a
 * missing value. The filed facts are in `provenance`, or in the file
 * that `provenance_path` names. A file with neither key holds no facts.
 *
 * @throws UnexpectedSchemaVersion when `schema_version` is not 2, 3, or 4.
 * @throws UnequalColumnLengths when two columns of one table differ in length.
 * @throws InvalidCompanyFile when a field is missing or has the wrong type, or
 * when an origin names a rule or a fact that the file does not hold.
 */
export function parseCompanyFile(json: unknown): CompanyFile {
	const file = readObject(json, "file");
	const version = file.schema_version;
	if (!isSchemaVersion(version)) {
		throw new UnexpectedSchemaVersion(String(version));
	}
	const company = readCompany(file, version);
	const financials = readObject(file.financials, "financials");
	const annual = readBlock(
		financials.annual,
		"financials.annual",
		fiscalYearLabel,
	);
	const filings = readFilings(file.filings);
	const quarterLabel = quarterLabeler(
		annual.periods,
		latestAnnualReport(filings),
		company.fiscalYearEndMonth ?? CALENDAR_YEAR_END_MONTH,
	);
	const quarterly = readBlock(
		financials.quarterly,
		"financials.quarterly",
		quarterLabel,
	);
	const countLabel = isAnnualOnly({ annual, quarterly })
		? yearEndLabeler(annual.periods, quarterLabel)
		: quarterLabel;
	return {
		company,
		financials: { annual, quarterly },
		notReported: readNotReported(file.not_reported),
		...readShares(file.shares, countLabel),
		...readShareCounts(file.share_counts),
		segments: readSegments(file.segments, version),
		largeCustomers: readLargeCustomers(file.large_customers),
		dependentCompanies: readDependentCompanies(file.dependent_companies),
		filings,
		facts: readFactsPlace(file),
	};
}

/**
 * Labels each quarter by the year end month of the first annual period that
 * ends with the quarter or after it. A quarter after the latest annual period
 * takes the month of the latest annual report, such as a 10-KT, when that
 * report ends a later year. Otherwise it takes the month of the latest annual
 * period. With neither, every quarter takes `fallbackMonth`. DESIGN.md §8
 * "Period labels" holds the rule.
 */
function quarterLabeler(
	annualPeriods: readonly FiscalPeriod[],
	latestReport: Nullable<IsoDate>,
	fallbackMonth: number,
): Labeler {
	const trailingYearEnd = laterYearEnd(
		annualPeriods.at(-1)?.endsOn ?? null,
		latestReport,
	);
	return (endsOn) => {
		const yearEnd =
			annualPeriods.find((period) => period.endsOn >= endsOn)?.endsOn ??
			trailingYearEnd;
		const yearEndMonth =
			yearEnd === null ? fallbackMonth : labelYearEndMonth(yearEnd);
		return fiscalQuarterLabel(endsOn, yearEndMonth);
	};
}

/**
 * Labels a date that ends one of `annualPeriods` by its fiscal year, and any
 * other date by `otherLabel`. A share count of a company without quarters then
 * reads `FY2025` and not `Q4 FY2025`.
 */
function yearEndLabeler(
	annualPeriods: readonly FiscalPeriod[],
	otherLabel: Labeler,
): Labeler {
	return (endsOn) =>
		annualPeriods.find((period) => period.endsOn === endsOn)?.label ??
		otherLabel(endsOn);
}

/**
 * Returns the period of report of the latest filing for a fiscal year
 * (`fiscal_period` `FY`), or `null` if no filing names one.
 */
function latestAnnualReport(
	filings: readonly FiledReport[],
): Nullable<IsoDate> {
	return (
		filings
			.filter((filing) => filing.fiscalPeriod === "FY")
			.map((filing) => filing.periodOfReport)
			.filter((date): date is IsoDate => date !== null)
			.sort()
			.at(-1) ?? null
	);
}

/**
 * Returns the end of the latest year: `report` when it ends a year after
 * `annualEnd`, and `annualEnd` otherwise. A report within
 * {@link ANNUAL_REPORT_WINDOW_DAYS} of `annualEnd` is the report of that year.
 */
function laterYearEnd(
	annualEnd: Nullable<IsoDate>,
	report: Nullable<IsoDate>,
): Nullable<IsoDate> {
	if (report === null) {
		return annualEnd;
	}
	if (annualEnd === null) {
		return report;
	}
	return daysBetween(annualEnd, report) > ANNUAL_REPORT_WINDOW_DAYS
		? report
		: annualEnd;
}

function readCompany(
	file: Record<string, unknown>,
	version: SchemaVersion,
): CompanyProfile {
	const company = readObject(file.company, "company");
	const name = readString(company.name, "company.name");
	return {
		cik: readString(company.cik, "company.cik"),
		name: readableName(name),
		filedName: untaggedName(name),
		tickers: readArray(company.tickers, "company.tickers", readString),
		currency: readCurrencyCode(company.currency, "company.currency"),
		fiscalYearEndMonth: nullable(readMonth)(
			company.fiscal_year_end_month,
			"company.fiscal_year_end_month",
		),
		sic: nullable(readString)(company.sic, "company.sic"),
		template: readTemplate(company.template, version),
		asOf: readDate(file.as_of, "as_of"),
	};
}

/**
 * Reads the industry template. A file of an earlier version than 4 gives
 * `null`. A template that the app does not know also gives `null`, so it hides
 * the label and not the page.
 */
function readTemplate(
	value: unknown,
	version: SchemaVersion,
): Nullable<IndustryTemplate> {
	if (version < 4) return null;
	const name = nullable(readString)(value, "company.template");
	return INDUSTRY_TEMPLATES.find((template) => template === name) ?? null;
}

function readBlock(
	value: unknown,
	path: string,
	label: Labeler,
): FinancialsBlock {
	const block = readObject(value, path);
	const periods = readPeriods(block.period_ends, `${path}.period_ends`, label);
	const count = periods.length;
	const lines = readColumns(
		block.lines,
		`${path}.lines`,
		count,
		readNullableNumber,
	);
	const derived = readColumns(
		block.derived,
		`${path}.derived`,
		count,
		readBoolean,
	);
	const metricsObject = readObject(block.metrics, `${path}.metrics`);
	const metric = (key: FiledMetric) =>
		readColumn(
			metricsObject[METRIC_FIELDS[key]],
			`${path}.metrics.${METRIC_FIELDS[key]}`,
			count,
			readNullableNumber,
		);
	const noValues: readonly null[] = periods.map(() => null);
	const noDerived: readonly boolean[] = periods.map(() => false);
	const revenue = lines.get("Revenue") ?? noValues;
	/** A ratio of gold over revenue, or `null` where the revenue is not above zero. */
	const shareOfRevenue = (key: FiledMetric) =>
		metric(key).map((value, index) => {
			const base = revenue[index] ?? null;
			return base !== null && base <= 0 ? null : value;
		});
	/**
	 * The growth of gold, or `null` where the revenue a year before is below
	 * zero. Gold finds that revenue by date, and a missing period shifts its
	 * index. So the sign comes from `revenue * (1 + growth)`, which has the sign
	 * of the revenue a year before. A revenue of zero shows no sign, and its
	 * growth stays.
	 */
	const revenueGrowth = metric("revenueGrowth").map((growth, index) => {
		const now = revenue[index] ?? null;
		const overNegative =
			growth !== null && now !== null && now * (1 + growth) < 0;
		return overNegative ? null : growth;
	});
	return {
		periods,
		concepts: [...lines.keys()],
		line: (concept) => lines.get(concept) ?? noValues,
		derived: (concept) => derived.get(concept) ?? noDerived,
		metrics: {
			grossMargin: shareOfRevenue("grossMargin"),
			operatingMargin: shareOfRevenue("operatingMargin"),
			netMargin: shareOfRevenue("netMargin"),
			pretaxMargin: ratios(lines.get("PretaxIncome") ?? noValues, revenue),
			researchDevelopmentShare: shareOfRevenue("researchDevelopmentShare"),
			freeCashFlow: metric("freeCashFlow"),
			freeCashFlowMargin: shareOfRevenue("freeCashFlowMargin"),
			shareholderReturns: metric("shareholderReturns"),
			cashAndInvestments: metric("cashAndInvestments"),
			revenueGrowth,
		},
	};
}

/**
 * Divides each entry of `numerators` by the entry of `denominators` at the same
 * index. A missing value, or a denominator that is not above zero, gives
 * `null`, because a loss over a negative revenue reads as a profit.
 */
function ratios(
	numerators: readonly Nullable<number>[],
	denominators: readonly Nullable<number>[],
): readonly Nullable<number>[] {
	return numerators.map((numerator, index) => {
		const denominator = denominators[index] ?? null;
		return numerator === null || denominator === null || denominator <= 0
			? null
			: numerator / denominator;
	});
}

/** Reads the share counts and the share classes. */
function readShares(
	value: unknown,
	label: Labeler,
): Pick<CompanyFile, "shares" | "shareClasses"> {
	const shares = readObject(value, "shares");
	const periods = readPeriods(shares.period_ends, "shares.period_ends", label);
	const count = periods.length;
	const outstanding = readColumn(
		shares.shares_outstanding,
		"shares.shares_outstanding",
		count,
		readNumber,
	);
	const splitFactor = readColumn(
		shares.split_factor,
		"shares.split_factor",
		count,
		readNumber,
	);
	return {
		shares: periods.map((period, index) => ({
			period,
			sharesOutstanding: outstanding[index],
			splitFactor: splitFactor[index],
		})),
		shareClasses:
			shares.classes === undefined
				? []
				: readShareClasses(shares.classes, count),
	};
}

/** Reads `shares.classes`, each with one count per entry of `shares.period_ends`. */
function readShareClasses(
	value: unknown,
	count: number,
): readonly ShareClass[] {
	return readArray(value, "shares.classes", (entry, path) => {
		const shareClass = readObject(entry, path);
		return {
			member: readString(shareClass.member, `${path}.member`),
			name: readString(shareClass.name, `${path}.name`),
			sharesOutstanding: readColumn(
				shareClass.shares_outstanding,
				`${path}.shares_outstanding`,
				count,
				readNullableNumber,
			),
		};
	});
}

/** Reads the share counts as filed and the splits. A file can leave the section out. */
function readShareCounts(
	value: unknown,
): Pick<CompanyFile, "filedShareCounts" | "shareSplits"> {
	if (value === undefined) return { filedShareCounts: [], shareSplits: [] };
	const section = readObject(value, "share_counts");
	return {
		filedShareCounts: readArray(
			section.counts,
			"share_counts.counts",
			readFiledShareCount,
		),
		shareSplits: readArray(
			section.splits,
			"share_counts.splits",
			(entry, path) => {
				const split = readObject(entry, path);
				return {
					filedOn: readDate(split.filed, `${path}.filed`),
					ratio: readNumber(split.ratio, `${path}.ratio`),
				};
			},
		),
	};
}

/** Reads one entry of `share_counts.counts`. Its `period_starts` is `null` for a balance. */
function readFiledShareCount(value: unknown, path: string): FiledShareCount {
	const entry = readObject(value, path);
	const ends = readArray(entry.period_ends, `${path}.period_ends`, readDate);
	const column = <T>(
		key: string,
		read: (entry: unknown, path: string) => T,
	): readonly T[] =>
		readColumn(entry[key], `${path}.${key}`, ends.length, read);
	const starts =
		entry.period_starts === null
			? null
			: column("period_starts", nullable(readDate));
	const values = column("values", readNumber);
	const filed = column("filed", readDate);
	return {
		concept: readString(entry.concept, `${path}.concept`),
		kind: nullable(readOneOf(SHARE_KINDS))(entry.kind, `${path}.kind`),
		measure: readOneOf(SHARE_MEASURES)(entry.measure, `${path}.measure`),
		place: readOneOf(SHARE_PLACES)(entry.place, `${path}.place`),
		member: nullable(readString)(entry.member, `${path}.member`),
		name: nullable(readString)(entry.name, `${path}.name`),
		values: ends.map((endsOn, index) => ({
			startsOn: starts?.[index] ?? null,
			endsOn,
			value: values[index],
			filedOn: filed[index],
		})),
	};
}

/** Returns `true` when `value` is a schema version that this parser reads. */
function isSchemaVersion(value: unknown): value is SchemaVersion {
	return SCHEMA_VERSIONS.some((version) => version === value);
}

/**
 * Reads the segments. Version 2 has no `parent_member`, so each entry gets
 * `null`. Versions 3 and 4 require the field on each entry.
 */
function readSegments(value: unknown, version: SchemaVersion): SegmentsHistory {
	const segments = readObject(value, "segments");
	const fiscalYears = readPeriods(
		segments.fiscal_year_ends,
		"segments.fiscal_year_ends",
		fiscalYearLabel,
	);
	const count = fiscalYears.length;
	return {
		fiscalYears,
		segments: readArray(
			segments.segments,
			"segments.segments",
			(entry, path) => {
				const segment = readObject(entry, path);
				return {
					axis: readOneOf(SEGMENT_AXES[version])(segment.axis, `${path}.axis`),
					member: readString(segment.member, `${path}.member`),
					name:
						segment.full_name === undefined
							? readString(segment.name, `${path}.name`)
							: readString(segment.full_name, `${path}.full_name`),
					parentMember:
						version === 2
							? null
							: nullable(readString)(
									segment.parent_member,
									`${path}.parent_member`,
								),
					revenue: readColumn(
						segment.revenue,
						`${path}.revenue`,
						count,
						readNullableNumber,
					),
					operatingIncome: readColumn(
						segment.operating_income,
						`${path}.operating_income`,
						count,
						readNullableNumber,
					),
				};
			},
		),
	};
}

function readCik(value: unknown, path: string): string {
	if (!isCik(value)) {
		throw new InvalidCompanyFile(path, "a CIK of ten digits");
	}
	return value;
}

/** Reads the concepts that the company does not report. The key is optional, so a missing value gives an empty list. */
function readNotReported(value: unknown): readonly NotReportedConcept[] {
	if (value === undefined) return [];
	return readArray(value, "not_reported", (entry, path) => {
		const { concept, accession_number } = readObject(entry, path);
		return {
			concept: readString(concept, `${path}.concept`),
			accessionNumber: readString(accession_number, `${path}.accession_number`),
		};
	});
}

/** Reads the large customers. The key is optional, so a missing value gives an empty list. */
function readLargeCustomers(value: unknown): readonly LargeCustomer[] {
	if (value === undefined) return [];
	return readArray(value, "large_customers", (entry, path) => {
		const customer = readObject(entry, path);
		return {
			member: readString(customer.member, `${path}.member`),
			name: readString(customer.name, `${path}.name`),
			customerCik: nullable(readCik)(
				customer.customer_cik,
				`${path}.customer_cik`,
			),
			// A customer without the key is a single customer.
			isGroup:
				customer.is_group !== undefined &&
				readBoolean(customer.is_group, `${path}.is_group`),
			...readYearShare(customer, path),
		};
	});
}

/** Reads the companies that name this one. The key is optional, so a missing value gives an empty list. */
function readDependentCompanies(value: unknown): DependentCompanies {
	if (value === undefined) return { count: 0, companies: [] };
	const section = readObject(value, "dependent_companies");
	return {
		count: readNumber(section.count, "dependent_companies.count"),
		companies: readArray(
			section.companies,
			"dependent_companies.companies",
			(entry, path) => {
				const company = readObject(entry, path);
				const name = readString(company.name, `${path}.name`);
				return {
					cik: readCik(company.cik, `${path}.cik`),
					name: readableName(name),
					filedName: untaggedName(name),
					...readYearShare(company, path),
				};
			},
		),
	};
}

/** Reads the share of a customer in one fiscal year, and the annual report that holds it. */
function readYearShare(entry: Record<string, unknown>, path: string) {
	const endsOn = readDate(entry.fiscal_year_end, `${path}.fiscal_year_end`);
	return {
		fiscalYear: { endsOn, label: fiscalYearLabel(endsOn) },
		share: readNumber(entry.share, `${path}.share`),
		accessionNumber: readString(
			entry.accession_number,
			`${path}.accession_number`,
		),
	};
}

function readFilings(value: unknown): readonly FiledReport[] {
	const filings = readObject(value, "filings");
	const accessionNumbers = readArray(
		filings.accession_number,
		"filings.accession_number",
		readString,
	);
	const count = accessionNumbers.length;
	const column = <T>(
		key: string,
		read: (entry: unknown, path: string) => T,
	): readonly T[] => readColumn(filings[key], `filings.${key}`, count, read);
	const forms = column("form", readOneOf(REPORT_FORMS));
	const filed = column("filed", readDate);
	const periodsOfReport = column("period_of_report", nullable(readDate));
	const fiscalYears = column("fiscal_year", nullable(readNumber));
	const fiscalPeriods = column(
		"fiscal_period",
		nullable(readOneOf(REPORT_PERIODS)),
	);
	return accessionNumbers.map((accessionNumber, index) => ({
		accessionNumber,
		form: forms[index],
		filedOn: filed[index],
		periodOfReport: periodsOfReport[index],
		fiscalYear: fiscalYears[index],
		fiscalPeriod: fiscalPeriods[index],
	}));
}

/** Reads where the filed facts are. `provenance_path` wins over `provenance`. */
function readFactsPlace(file: Record<string, unknown>): CompanyFacts {
	if (file.provenance_path !== undefined) {
		const path = readString(file.provenance_path, "provenance_path");
		return { kind: "separate", path };
	}
	return {
		kind: "included",
		origins:
			file.provenance === undefined
				? NO_ORIGINS
				: parseCompanyOrigins(file.provenance),
	};
}

/**
 * Parses a facts file into the origins of the company `cik`. The file holds the
 * section `provenance` of several companies, each under its CIK.
 *
 * @throws InvalidCompanyFile when the file does not hold the company, or when
 * {@link parseCompanyOrigins} rejects its section.
 * @throws UnequalColumnLengths when two columns of a table differ in length.
 */
export function parseFactsFile(json: unknown, cik: string): CompanyOrigins {
	return parseCompanyOrigins(readObject(json, "facts file")[cik]);
}

/**
 * Parses the section `provenance` of a company, as gold writes it, into the
 * origins of its values. The section always holds `values`. Each other
 * list is empty if the section does not hold it.
 *
 * @throws InvalidCompanyFile when a field is missing or has the wrong type,
 * when an origin names a rule or a fact that the section does not hold, or when
 * a filed share count has only one of an axis and a member.
 * @throws UnequalColumnLengths when two columns of a table differ in length.
 */
export function parseCompanyOrigins(json: unknown): CompanyOrigins {
	const section = readObject(json, "provenance");
	const readRule = ruleReader(section);
	return {
		values: readValueOrigins(section, readRule),
		segments:
			section.segments === undefined
				? []
				: readSegmentOrigins(section.segments, readRule),
		shares:
			section.shares === undefined
				? []
				: readSharesOrigins(section.shares, readRule),
		shareCounts:
			section.share_counts === undefined
				? []
				: readShareCountOrigins(section.share_counts),
	};
}

/**
 * Reads the list `values` of `section` into the origin of each value of a line. It
 * puts the rules and the facts that an entry names in place of their keys and
 * positions.
 */
function readValueOrigins(
	section: Record<string, unknown>,
	readRule: RuleReader,
): readonly ValueOrigin[] {
	const facts = readFacts(section.facts);
	const readFact = (entry: unknown, path: string): FiledFact =>
		found(facts[readNumber(entry, path)], path, "the position of a fact");
	return readArray(section.values, "provenance.values", (entry, path) => {
		const origin = readObject(entry, path);
		return {
			concept: readString(origin.concept, `${path}.concept`),
			view: readOneOf(PERIOD_VIEWS)(origin.block, `${path}.block`),
			endsOn: readDate(origin.period_end, `${path}.period_end`),
			rules: readArray(origin.rules, `${path}.rules`, readRule),
			add: readArray(origin.add, `${path}.add`, readFact),
			subtract: readArray(origin.subtract, `${path}.subtract`, readFact),
			leftOut: readArray(
				origin.left_out,
				`${path}.left_out`,
				(item, itemPath) => {
					const leftOut = readObject(item, itemPath);
					const reason = readString(leftOut.reason, `${itemPath}.reason`);
					return {
						fact: readFact(leftOut.fact, `${itemPath}.fact`),
						reason: LEFT_OUT_REASONS.find((known) => known === reason) ?? null,
					};
				},
			),
		};
	});
}

/** Reads the entry of a table or a list that names a rule by its key. */
type RuleReader = (entry: unknown, path: string) => ValueRule;

/** Reads `provenance.rules`, and returns the reader that puts a rule in place of its key. */
function ruleReader(section: Record<string, unknown>): RuleReader {
	const rules = new Map(
		readArray(section.rules, "provenance.rules", (entry, path) => {
			const rule = readObject(entry, path);
			return [
				readString(rule.rule, `${path}.rule`),
				{
					formula: readString(rule.formula, `${path}.formula`),
					reason: readString(rule.reason, `${path}.reason`),
				},
			] as const;
		}),
	);
	return (entry, path) =>
		found(rules.get(readString(entry, path)), path, "a rule of the file");
}

/** Reads `provenance.segments`, a table with one row per value of a segment. */
function readSegmentOrigins(
	value: unknown,
	readRule: RuleReader,
): readonly SegmentOrigin[] {
	const { count, column } = readTable(value, "provenance.segments", "axis");
	const axes = column("axis", readOneOf(ALL_SEGMENT_AXES));
	const parentMembers = column("parent_member", nullable(readString));
	const members = column("member", readString);
	const measures = column("measure", readOneOf(SEGMENT_MEASURES));
	const yearEnds = column("fiscal_year_end", readDate);
	const rules = column("rule", readRule);
	const elements = column("element", readString);
	const values = column("value", readNumber);
	const starts = column("period_start", nullable(readDate));
	const ends = column("period_end", readDate);
	const accessionNumbers = column("accession_number", readString);
	const dimensions = column("dimensions", readDimensions);
	return Array.from({ length: count }, (_, row) => ({
		axis: axes[row],
		parentMember: parentMembers[row],
		member: members[row],
		measure: measures[row] === "revenue" ? "revenue" : "operatingIncome",
		yearEnd: yearEnds[row],
		rule: rules[row],
		fact: {
			element: elements[row],
			value: values[row],
			startsOn: starts[row],
			endsOn: ends[row],
			accessionNumber: accessionNumbers[row],
			dimensions: dimensions[row],
		},
	}));
}

/** Reads `provenance.shares`, a table with one row per count of shares. */
function readSharesOrigins(
	value: unknown,
	readRule: RuleReader,
): readonly SharesOrigin[] {
	const { count, column } = readTable(value, "provenance.shares", "period_end");
	const ends = column("period_end", readDate);
	const members = column("member", nullable(readString));
	const rules = column("rule", readRule);
	const elements = column("element", readString);
	const values = column("value", readNumber);
	const laterSplits = column("later_splits", readNumber);
	const accessionNumbers = column("accession_number", readString);
	const dimensions = column("dimensions", readDimensions);
	return Array.from({ length: count }, (_, row) => ({
		endsOn: ends[row],
		member: members[row],
		rule: rules[row],
		laterSplits: laterSplits[row],
		fact: {
			element: elements[row],
			value: values[row],
			startsOn: null,
			endsOn: ends[row],
			accessionNumber: accessionNumbers[row],
			dimensions: dimensions[row],
		},
	}));
}

/**
 * Reads `provenance.share_counts`. Each entry names one element and holds one
 * filing per period.
 */
function readShareCountOrigins(
	value: unknown,
): readonly FiledShareCountOrigin[] {
	return readArray(value, "provenance.share_counts", (entry, path) => {
		const { count, column, table } = readTable(entry, path, "period_ends");
		const member = nullable(readString)(table.member, `${path}.member`);
		const axis = nullable(readString)(table.axis, `${path}.axis`);
		if ((axis === null) !== (member === null)) {
			throw new InvalidCompanyFile(
				`${path}.axis`,
				"consistent with the member",
			);
		}
		const key = {
			concept: readString(table.concept, `${path}.concept`),
			place: readOneOf(SHARE_PLACES)(table.place, `${path}.place`),
			member,
		};
		const element = readString(table.element, `${path}.element`);
		const starts = column("period_starts", nullable(readDate));
		const ends = column("period_ends", readDate);
		const accessionNumbers = column("accession_numbers", readString);
		return Array.from({ length: count }, (_, row) => ({
			...key,
			fact: {
				element,
				startsOn: starts[row],
				endsOn: ends[row],
				accessionNumber: accessionNumbers[row],
				dimensions: axis === null || member === null ? [] : [{ axis, member }],
			},
		}));
	}).flat();
}

/** Reads the axes and the members of one fact. */
function readDimensions(
	value: unknown,
	path: string,
): readonly FactDimension[] {
	return readArray(value, path, (entry, entryPath) => {
		const dimension = readObject(entry, entryPath);
		return {
			axis: readString(dimension.axis, `${entryPath}.axis`),
			member: readString(dimension.member, `${entryPath}.member`),
		};
	});
}

/**
 * Reads the object `value` as a table. `column` reads one column, and checks
 * that it is as long as the column `first`.
 */
function readTable(value: unknown, path: string, first: string) {
	const table = readObject(value, path);
	const count = readArray(table[first], `${path}.${first}`, () => null).length;
	return {
		table,
		count,
		column: <T>(
			key: string,
			read: (entry: unknown, path: string) => T,
		): readonly T[] => readColumn(table[key], `${path}.${key}`, count, read),
	};
}

/** Reads `provenance.facts`, a table with one row per filed fact. */
function readFacts(value: unknown): readonly FiledFact[] {
	const { column } = readTable(value, "provenance.facts", "element");
	const elements = column("element", readString);
	const values = column("value", readNumber);
	const starts = column("period_start", nullable(readDate));
	const ends = column("period_end", readDate);
	const accessionNumbers = column("accession_number", readString);
	return elements.map((element, index) => ({
		element,
		value: values[index],
		startsOn: starts[index],
		endsOn: ends[index],
		accessionNumber: accessionNumbers[index],
	}));
}

/** Returns `entry`, or throws when the file names an entry that it does not hold. */
function found<T>(entry: T | undefined, path: string, expected: string): T {
	if (entry === undefined) throw new InvalidCompanyFile(path, expected);
	return entry;
}

function readPeriods(
	value: unknown,
	path: string,
	label: Labeler,
): readonly FiscalPeriod[] {
	return readArray(value, path, readDate).map((endsOn) => ({
		endsOn,
		label: label(endsOn),
	}));
}

/** Reads an object of columns, such as `lines`, each with `count` entries. */
function readColumns<T>(
	value: unknown,
	path: string,
	count: number,
	read: (entry: unknown, path: string) => T,
): ReadonlyMap<string, readonly T[]> {
	return new Map(
		Object.entries(readObject(value, path)).map(([key, column]) => [
			key,
			readColumn(column, `${path}.${key}`, count, read),
		]),
	);
}

/** Reads one column of a table and checks that it has `count` entries. */
function readColumn<T>(
	value: unknown,
	path: string,
	count: number,
	read: (entry: unknown, path: string) => T,
): readonly T[] {
	const column = readArray(value, path, read);
	if (column.length !== count) {
		throw new UnequalColumnLengths(path, column.length, count);
	}
	return column;
}

function readArray<T>(
	value: unknown,
	path: string,
	read: (entry: unknown, path: string) => T,
): readonly T[] {
	if (!Array.isArray(value)) {
		throw new InvalidCompanyFile(path, "an array");
	}
	return value.map((entry, index) => read(entry, `${path}[${index}]`));
}

function readObject(value: unknown, path: string): Record<string, unknown> {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		throw new InvalidCompanyFile(path, "an object");
	}
	return value as Record<string, unknown>;
}

function readString(value: unknown, path: string): string {
	if (typeof value !== "string") {
		throw new InvalidCompanyFile(path, "text");
	}
	return value;
}

/**
 * Reads an ISO 4217 code, such as `USD`. `Intl.NumberFormat` throws on a code
 * of another shape, so the file fails here and not in a chart.
 */
function readCurrencyCode(value: unknown, path: string): string {
	const code = readString(value, path);
	if (!/^[A-Z]{3}$/.test(code)) {
		throw new InvalidCompanyFile(path, "a three-letter currency code");
	}
	return code;
}

function readNumber(value: unknown, path: string): number {
	if (typeof value !== "number" || !Number.isFinite(value)) {
		throw new InvalidCompanyFile(path, "a number");
	}
	return value;
}

function readNullableNumber(value: unknown, path: string): Nullable<number> {
	return nullable(readNumber)(value, path);
}

function readBoolean(value: unknown, path: string): boolean {
	if (typeof value !== "boolean") {
		throw new InvalidCompanyFile(path, "a boolean");
	}
	return value;
}

function readMonth(value: unknown, path: string): number {
	const month = readNumber(value, path);
	if (!Number.isInteger(month) || month < 1 || month > 12) {
		throw new InvalidCompanyFile(path, "a month from 1 to 12");
	}
	return month;
}

function readDate(value: unknown, path: string): IsoDate {
	const text = readString(value, path);
	const parsed = Date.parse(`${text}T00:00:00Z`);
	if (
		!/^\d{4}-\d{2}-\d{2}$/.test(text) ||
		Number.isNaN(parsed) ||
		!new Date(parsed).toISOString().startsWith(text)
	) {
		throw new InvalidCompanyFile(path, "a date");
	}
	return text as IsoDate;
}

function readOneOf<T extends string>(
	options: readonly T[],
): (value: unknown, path: string) => T {
	return (value, path) => {
		const match = options.find((option) => option === value);
		if (match === undefined) {
			throw new InvalidCompanyFile(path, `one of ${options.join(", ")}`);
		}
		return match;
	};
}

function nullable<T>(
	read: (value: unknown, path: string) => T,
): (value: unknown, path: string) => Nullable<T> {
	return (value, path) => (value === null ? null : read(value, path));
}
