import type { ChartSeriesProps } from "../../../components/company/ChartCard";
import { formatSignedRatio } from "../../../components/screener/format";
import type {
	CompanyFile,
	FiledShareCount,
	FiledShareValue,
	FiscalPeriod,
	ShareSplit,
} from "../../../lib/company/companyFile";
import { formatDate } from "../../../lib/company/dates";
import { daysBetween } from "../../../lib/company/periodLabels";
import type { Nullable } from "../../../lib/company/types";
import { FULL_COUNT, toChartPeriod, YEAR_DAYS } from "./chartSeries";
import { splitRatio } from "./overviewCards";

/** The fiscal years that card 5.6 draws, the latest ones. */
const SHOWN_YEARS = 6;

/** The rows of a group that show before the reader opens the rest. */
const SHOWN_ROWS = 5;

/** The concepts that a group reads, each with the words for its shares. */
type Concepts = Readonly<Record<string, string>>;

/** A group of card 5.6 before it reads a file. */
interface GroupKind {
	readonly key: string;
	readonly title: string;
	/** The chart color of the group. It follows the kind, never the order. */
	readonly color: string;
	/** What the group counts, best first. The first one with a count at the latest year shows, or else the first one with any count. */
	readonly choices: readonly {
		readonly detail: string;
		readonly concepts: Concepts;
	}[];
	/** `true` when each value covers a fiscal year, and not a balance at its end. */
	readonly overYear?: boolean;
}

const GROUPS: readonly GroupKind[] = [
	{
		key: "common",
		title: "Common shares",
		color: "var(--chart-1)",
		choices: [
			{
				detail: "outstanding",
				concepts: { SharesOutstanding: "common shares" },
			},
			{ detail: "issued", concepts: { CommonSharesIssued: "common shares" } },
		],
	},
	{
		key: "preferred",
		title: "Preferred shares",
		color: "var(--chart-2)",
		choices: [
			{
				detail: "outstanding",
				concepts: { PreferredSharesOutstanding: "preferred shares" },
			},
			{
				detail: "issued",
				concepts: { PreferredSharesIssued: "preferred shares" },
			},
		],
	},
	{
		key: "redeemable",
		title: "Redeemable shares",
		color: "var(--chart-5)",
		choices: [
			{
				detail: "outstanding",
				concepts: { RedeemableSharesOutstanding: "redeemable shares" },
			},
			{
				detail: "issued",
				concepts: { RedeemableSharesIssued: "redeemable shares" },
			},
		],
	},
	{
		key: "treasury",
		title: "Held by the company",
		color: "var(--chart-3)",
		choices: [
			{
				detail: "treasury shares",
				concepts: {
					TreasurySharesHeld: "treasury shares",
					CommonTreasurySharesHeld: "common treasury shares",
					PreferredTreasurySharesHeld: "preferred treasury shares",
				},
			},
		],
	},
	{
		key: "bought",
		title: "Bought back in the year",
		color: "var(--chart-4)",
		overYear: true,
		choices: [
			{
				detail: "",
				concepts: {
					SharesBoughtBack: "shares bought back",
					SharesBoughtIntoTreasury: "shares bought into treasury",
					SharesBoughtAndRetired: "shares bought and retired",
				},
			},
		],
	},
];

/** One row of card 5.6: one share count of the filings over the fiscal years. */
export interface FiledShareRow {
	readonly key: string;
	readonly name: string;
	/** The count that the row draws. */
	readonly count: FiledShareCount;
	/** The filed value behind each of `values`. */
	readonly found: readonly Nullable<FiledShareValue>[];
	/** One value per year of the card, as filed. */
	readonly values: readonly Nullable<number>[];
	/** The value at the chosen fiscal year. */
	readonly value: Nullable<number>;
	/**
	 * The change on the year before, such as `−3.0% on FY2025`, or why there is
	 * none, such as `none left` or `last filed for FY2024`. `""` for a count of
	 * shares bought back, and when the year before has no count above zero.
	 */
	readonly note: string;
}

/** The rows of one kind of shares. */
export interface FiledShareGroup {
	readonly key: string;
	readonly title: string;
	readonly detail: string;
	readonly color: string;
	/** The rows that always show. */
	readonly rows: readonly FiledShareRow[];
	/** The rows behind "Show N more". Never exactly one. */
	readonly rest: readonly FiledShareRow[];
}

/** Card 5.6, ready to draw. */
export interface FiledSharesCardData {
	readonly periods: readonly FiscalPeriod[];
	/** The position of the chosen fiscal year in `periods`, or `-1` when the card does not draw it. */
	readonly chosen: number;
	readonly chosenLabel: string;
	readonly groups: readonly FiledShareGroup[];
	/** Every row, for the "Data" table. */
	readonly data: ChartSeriesProps;
	/** Names the splits between the counts, or `null` when there are none. */
	readonly note: string | null;
}

/** A row before the card knows its years: the values with their filing dates. */
interface Counted {
	readonly count: FiledShareCount;
	readonly name: string;
	readonly found: readonly Nullable<FiledShareValue>[];
}

/**
 * Returns card 5.6: the share counts of the filings at the latest six fiscal
 * year ends, by kind, and the shares bought back in each year. A kind shows
 * its shares outstanding, or its shares issued when it has none outstanding
 * for the latest year.
 * `year` is the index of the chosen fiscal year in the annual periods. A row
 * holds one filed count, and the card calculates no sum, because two counts
 * can hold the same share. The card starts at the first year with a count. A
 * group with no count above or below zero stays out. Returns `null` when no
 * group is left.
 */
export function filedSharesCard(
	file: CompanyFile,
	year: number,
): FiledSharesCardData | null {
	const years = file.financials.annual.periods.slice(-SHOWN_YEARS);
	const all = GROUPS.map((group) => ({
		group,
		...countsOf(file, group, years),
	}));
	const rows = all.flatMap(({ counted }) => counted);
	const start = years.findIndex((_, index) =>
		rows.some(({ found }) => found[index] !== null),
	);
	if (rows.length === 0) return null;
	const periods = years.slice(start);
	const chosenPeriod = file.financials.annual.periods[year];
	const chosen = periods.indexOf(chosenPeriod);
	const groups = all
		.filter(({ counted }) => counted.length > 0)
		.map(({ group, detail, counted }) => ({
			key: group.key,
			title: group.title,
			color: group.color,
			detail,
			...foldRows(
				counted.map((one) =>
					toRow(
						{ ...one, found: one.found.slice(start) },
						periods,
						chosen,
						file.shareSplits,
						group.overYear === true,
					),
				),
			),
		}));
	return {
		periods,
		chosen,
		chosenLabel: chosenPeriod?.label ?? "",
		groups,
		data: {
			periods: periods.map(toChartPeriod),
			series: groups.flatMap(({ key, title, rows: shown, rest }) =>
				[...shown, ...rest].map((row) => ({
					key: `${key}-${row.key}`,
					name: `${title}: ${row.name}`,
					points: row.values.map((value) => ({ value })),
					format: (value: number) => FULL_COUNT.format(value),
				})),
			),
		},
		note: splitsNote(rows, file.shareSplits),
	};
}

/**
 * Returns the counts of `group` from the first choice with a count at the
 * latest year, or else from the first choice with any count.
 */
function countsOf(
	file: CompanyFile,
	group: GroupKind,
	years: readonly FiscalPeriod[],
): { readonly detail: string; readonly counted: readonly Counted[] } {
	const options = group.choices
		.map(({ detail, concepts }) => ({
			detail,
			concepts,
			counted: Object.entries(concepts).flatMap(([concept, words]) =>
				rowsOfConcept(file.filedShareCounts, concept, words, years, group),
			),
		}))
		.filter(({ counted }) => counted.length > 0);
	const best =
		options.find(({ counted }) => reachesLatest(counted)) ?? options[0];
	if (best === undefined) return { detail: "", counted: [] };
	return {
		detail: best.detail,
		counted: nameByConcept(best.counted, best.concepts),
	};
}

/** Returns `true` when any of `counted` has a value at the latest year. */
function reachesLatest(counted: readonly Counted[]): boolean {
	return counted.some(({ found }) => found[found.length - 1] !== null);
}

/**
 * Returns the counts of one concept that are not zero in every year. A count
 * on a component of equity repeats the counts on the company and the classes.
 * So it shows only when the concept has no count on those, or when it reaches
 * the latest year and none of those does. Those counts then stay. A component
 * stays out when another component holds all its values.
 */
function rowsOfConcept(
	counts: readonly FiledShareCount[],
	concept: string,
	words: string,
	years: readonly FiscalPeriod[],
	group: GroupKind,
): readonly Counted[] {
	const counted = counts
		.filter((count) => count.concept === concept)
		.map((count) => ({
			count,
			name: count.place === "company" ? `All ${words}` : (count.name ?? ""),
			found: years.map((period) =>
				valueOfYear(count, period, group.overYear === true),
			),
		}))
		.filter(({ found }) =>
			found.some((one) => one !== null && one.value !== 0),
		);
	const direct = counted.filter(({ count }) => count.place !== "component");
	const components = counted.filter(
		(one) =>
			one.count.place === "component" &&
			(direct.length === 0 || reachesLatest([one])),
	);
	if (reachesLatest(direct)) return direct;
	const longestFirst = [...components].sort((a, b) => known(b) - known(a));
	const shown = longestFirst
		.filter(
			(one, index) =>
				!longestFirst.slice(0, index).some((longer) => covers(longer, one)),
		)
		.map((one) => ({ ...one, name: `${one.name}, from the equity statement` }));
	return [...direct, ...shown];
}

/** Counts the years with a value. */
function known({ found }: Counted): number {
	return found.filter((one) => one !== null).length;
}

/** Returns `true` when `longer` holds every value of `shorter` in the same year. */
function covers(longer: Counted, shorter: Counted): boolean {
	return shorter.found.every(
		(one, index) => one === null || one.value === longer.found[index]?.value,
	);
}

/** Adds the words of the concept to the name of a class when the rows come from several concepts. */
function nameByConcept(
	counted: readonly Counted[],
	concepts: Concepts,
): readonly Counted[] {
	if (new Set(counted.map(({ count }) => count.concept)).size < 2) {
		return counted;
	}
	return counted.map((one) =>
		one.count.place === "company"
			? one
			: { ...one, name: `${one.name}, ${concepts[one.count.concept]}` },
	);
}

/** Returns the balance at the end of `period`, or the value over its whole year. */
function valueOfYear(
	count: FiledShareCount,
	{ endsOn }: FiscalPeriod,
	overYear: boolean,
): Nullable<FiledShareValue> {
	return (
		count.values.find((value) => {
			if (value.endsOn !== endsOn) return false;
			if (!overYear) return true;
			if (value.startsOn === null) return false;
			const days = daysBetween(value.startsOn, endsOn);
			return days >= YEAR_DAYS.least && days <= YEAR_DAYS.most;
		}) ?? null
	);
}

function toRow(
	{ count, name, found }: Counted,
	periods: readonly FiscalPeriod[],
	chosen: number,
	splits: readonly ShareSplit[],
	overYear: boolean,
): FiledShareRow & { readonly ofCompany: boolean } {
	const values = found.map((one) => one?.value ?? null);
	return {
		key: [count.concept, count.place, count.member ?? ""].join("/"),
		name,
		count,
		found,
		ofCompany: count.place === "company",
		values,
		value: values[chosen] ?? null,
		note: rowNote(found, periods, chosen, splits, overYear),
	};
}

/** Returns the line under the value of a row at the chosen year. */
function rowNote(
	found: readonly Nullable<FiledShareValue>[],
	periods: readonly FiscalPeriod[],
	chosen: number,
	splits: readonly ShareSplit[],
	overYear: boolean,
): string {
	const now = found[chosen] ?? null;
	if (now === null) {
		const last = found.reduce(
			(latest, one, index) => (one !== null && index < chosen ? index : latest),
			-1,
		);
		return last === -1 ? "not filed" : `last filed for ${periods[last].label}`;
	}
	if (overYear) return "";
	if (now.value === 0) {
		const held = found
			.slice(0, chosen)
			.some((one) => one !== null && one.value > 0);
		return held ? "none left" : "none";
	}
	const before = found[chosen - 1] ?? null;
	if (before === null || before.value <= 0 || now.value < 0) return "";
	const label = periods[chosen - 1].label;
	if (splitsBetween(before, now, splits).length > 0) {
		return `split since ${label}`;
	}
	return now.value === before.value
		? "no change"
		: `${formatSignedRatio(now.value / before.value - 1)} on ${label}`;
}

/** Returns the splits that the filing of `after` shows and the filing of `before` does not. */
function splitsBetween(
	before: FiledShareValue,
	after: FiledShareValue,
	splits: readonly ShareSplit[],
): readonly ShareSplit[] {
	return splits.filter(
		({ filedOn }) => filedOn > before.filedOn && filedOn <= after.filedOn,
	);
}

/**
 * Names the splits between the first and the last value of any row, each by
 * the date of the first filing that shows it. The file holds no date of the
 * split itself.
 */
function splitsNote(
	rows: readonly Counted[],
	splits: readonly ShareSplit[],
): string | null {
	const crossed = splits.filter((split) =>
		rows.some(({ found }) => {
			const filed = found.filter((one) => one !== null);
			return (
				splitsBetween(filed[0], filed[filed.length - 1], [split]).length > 0
			);
		}),
	);
	if (crossed.length === 0) return null;
	return crossed
		.map(
			({ filedOn, ratio }) =>
				`Counts filed before ${formatDate(filedOn)} are on the basis before the ${splitRatio(ratio)} split.`,
		)
		.join(" ");
}

/**
 * Sorts the rows of a group and folds the tail. The counts of the company come
 * first, then the larger value at the chosen year. A row with no value there,
 * or a zero, folds when another row has one. A single leftover row shows.
 */
function foldRows(
	rows: readonly (FiledShareRow & { readonly ofCompany: boolean })[],
): Pick<FiledShareGroup, "rows" | "rest"> {
	const sorted = [...rows].sort(
		(a, b) =>
			Number(b.ofCompany) - Number(a.ofCompany) ||
			(b.value ?? 0) - (a.value ?? 0) ||
			largest(b) - largest(a),
	);
	const live = sorted.filter(({ value }) => value !== null && value !== 0);
	const shown = (live.length > 0 ? live : sorted).slice(0, SHOWN_ROWS);
	const rest = sorted.filter((row) => !shown.includes(row));
	return rest.length === 1 ? { rows: sorted, rest: [] } : { rows: shown, rest };
}

function largest({ values }: FiledShareRow): number {
	return Math.max(...values.map((value) => value ?? 0));
}
