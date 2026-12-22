import type { ShareCountEntry } from "./share-counts-company-file";
import { minimalCompanyFile, minimalMetrics } from "./minimal-company-file";

// The counts come from the 10-K reports of each company, as filed. They were
// read on 2026-12-22 from the silver facts of `ironcapitaleu/arkad`.

/** One filed count: its concept, the name of its class or `null` for the company, and one value per year. */
type Counted = readonly [
	concept: string,
	name: string | null,
	values: readonly (number | null)[],
];

/** The share counts of Berkshire Hathaway at the ends of FY2020 to FY2025. It files Class A, Class B, and "Equivalent Class A", which counts both again. It files no total. */
export const berkshireShares: readonly Counted[] = [
	[
		"SharesOutstanding",
		"Class B",
		[1350043471, 1290474503, 1302254076, 1310561508, 1335992139, 1383582639],
	],
	[
		"SharesOutstanding",
		"Equivalent Class A",
		[1543960, 1477429, 1459733, 1441483, 1438223, 1438223],
	],
	[
		"SharesOutstanding",
		"Class A",
		[643931, 617113, 591564, 567775, 547562, 515835],
	],
	[
		"TreasurySharesHeld",
		"Class B",
		[119316381, 197818349, 207715276, 217590844, 215299213, 215299213],
	],
	["TreasurySharesHeld", "Class A", [34592, 48788, 59886, 71553, 76340, 76340]],
	[
		"SharesBoughtBack",
		"Class B",
		[95614062, 78501968, 9896927, 9875568, null, null],
	],
	["SharesBoughtBack", "Class A", [17255, 14196, 11098, 11667, 4787, null]],
];

/** The share counts of JPMorgan Chase at the ends of FY2020 to FY2025. It files one total of common shares and 23 series of preferred shares. */
export const jpmorganShares: readonly Counted[] = [
	[
		"SharesOutstanding",
		null,
		[3049400000, 2944100000, 2934200000, 2876600000, 2797600000, 2696200000],
	],
	[
		"PreferredSharesIssued",
		null,
		[3006250, 3483750, 2740375, 2740375, 2005375, 2005375],
	],
	[
		"PreferredSharesIssued",
		"Series OO",
		[null, null, null, null, null, 300000],
	],
	[
		"PreferredSharesIssued",
		"Series NN",
		[null, null, null, null, 250000, 250000],
	],
	[
		"PreferredSharesIssued",
		"Series KK",
		[0, 200000, 200000, 200000, 200000, 200000],
	],
	[
		"PreferredSharesIssued",
		"Series MM",
		[0, 200000, 200000, 200000, 200000, 200000],
	],
	[
		"PreferredSharesIssued",
		"Series EE",
		[185000, 185000, 185000, 185000, 185000, 185000],
	],
	[
		"PreferredSharesIssued",
		"Series LL",
		[0, 185000, 185000, 185000, 185000, 185000],
	],
	[
		"PreferredSharesIssued",
		"Series DD",
		[169625, 169625, 169625, 169625, 169625, 169625],
	],
	[
		"PreferredSharesIssued",
		"Series II",
		[150000, 150000, 150000, 150000, 150000, 150000],
	],
	[
		"PreferredSharesIssued",
		"Series JJ",
		[0, 150000, 150000, 150000, 150000, 150000],
	],
	[
		"PreferredSharesIssued",
		"Series CC",
		[125750, 125750, 125750, 125750, 125750, 125750],
	],
	[
		"PreferredSharesIssued",
		"Series GG",
		[90000, 90000, 90000, 90000, 90000, 90000],
	],
	[
		"PreferredSharesIssued",
		"Series HH",
		[300000, 300000, 300000, 300000, 300000, 0],
	],
	["PreferredSharesIssued", "Series I", [293375, 293375, 0, 0, null, null]],
	["PreferredSharesIssued", "Series V", [250000, 250000, 0, 0, null, null]],
	[
		"PreferredSharesIssued",
		"Series FF",
		[225000, 225000, 225000, 225000, 0, 0],
	],
	["PreferredSharesIssued", "Series S", [200000, 200000, 200000, 200000, 0, 0]],
	["PreferredSharesIssued", "Series Z", [200000, 200000, 0, 0, null, null]],
	["PreferredSharesIssued", "Series X", [160000, 160000, 160000, 160000, 0, 0]],
	["PreferredSharesIssued", "Series Q", [150000, 150000, 150000, 150000, 0, 0]],
	["PreferredSharesIssued", "Series R", [150000, 150000, 150000, 150000, 0, 0]],
	["PreferredSharesIssued", "Series AA", [142500, 0, 0, 0, null, null]],
	["PreferredSharesIssued", "Series BB", [115000, 0, 0, 0, null, null]],
	["PreferredSharesIssued", "Series U", [100000, 100000, 100000, 100000, 0, 0]],
	[
		"TreasurySharesHeld",
		null,
		[1055499435, 1160784750, null, null, null, null],
	],
	[
		"CommonTreasurySharesHeld",
		null,
		[null, 1160784750, 1170676094, 1228275301, 1307313494, 1408661319],
	],
	[
		"SharesBoughtBack",
		"component:Common Stock",
		[50000000, 119700000, 23100000, 69500000, 91700000, 114400000],
	],
	[
		"SharesBoughtBack",
		"component:Treasury Stock",
		[50000000, 119700000, null, null, null, null],
	],
];

/** The kind and the measure of each concept in the data above. */
const KINDS: Readonly<Record<string, readonly [string | null, string]>> = {
	SharesOutstanding: ["common", "outstanding"],
	CommonSharesIssued: ["common", "issued"],
	PreferredSharesOutstanding: ["preferred", "outstanding"],
	PreferredSharesIssued: ["preferred", "issued"],
	RedeemableSharesOutstanding: ["redeemable", "outstanding"],
	TreasurySharesHeld: ["treasury", "held"],
	CommonTreasurySharesHeld: ["treasury", "held"],
	SharesBoughtBack: [null, "bought_back"],
};

/** The start of the name of a count on a component of equity. */
const COMPONENT = "component:";

/**
 * A company file with the fiscal years 2020 to 2025, each a calendar year, and
 * with `counted` in `share_counts`. Each value is filed in the February after
 * its year. A count bought back covers the whole year.
 */
export function filedSharesCompanyFile(
	counted: readonly Counted[],
	splits: { filed: string; ratio: number }[] = [],
) {
	const file = minimalCompanyFile();
	const ends = [2020, 2021, 2022, 2023, 2024, 2025].map(
		(year) => `${year}-12-31`,
	);
	file.company.fiscal_year_end_month = 12;
	file.financials.annual = {
		period_ends: ends,
		lines: { Revenue: ends.map(() => null) } as never,
		derived: {},
		metrics: minimalMetrics(ends.length),
	};
	const counts = counted.map(([concept, given, values]): ShareCountEntry => {
		const component = given?.startsWith(COMPONENT) === true;
		const name = component ? given.slice(COMPONENT.length) : given;
		const [kind, measure] = KINDS[concept];
		const known = ends.filter((_, index) => values[index] != null);
		return {
			concept,
			kind,
			measure,
			place: component ? "component" : name === null ? "company" : "class",
			member: name,
			name,
			period_starts:
				measure === "bought_back"
					? known.map((end) => end.replace("12-31", "01-01"))
					: null,
			period_ends: known,
			values: values.filter((value) => value !== null),
			filed: known.map((end) => `${Number(end.slice(0, 4)) + 1}-02-20`),
		};
	});
	return { ...file, share_counts: { counts, splits } };
}
