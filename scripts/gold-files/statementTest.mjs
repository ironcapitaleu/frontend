/**
 * The CIKs of the companies whose balance sheet and cash flow the sitemap lists.
 * They are a random sample for a test: the sitemap leads search engines to the two
 * pages of these companies alone. Both pages work for every company. Keep the list
 * as it is while the test runs, because a change makes its result worthless.
 */
export const STATEMENT_TEST_CIKS = new Set([
	"0000002186",
	"0000018926",
	"0000029534",
	"0000034782",
	"0000034903",
	"0000049826",
	"0000058361",
	"0000067347",
	"0000069422",
	"0000076282",
	"0000100493",
	"0000110621",
	"0000320121",
	"0000357173",
	"0000705432",
	"0000718413",
	"0000731012",
	"0000745732",
	"0000805676",
	"0000860731",
	"0000865752",
	"0000868857",
	"0000880631",
	"0000887733",
	"0000897322",
	"0000898174",
	"0000913353",
	"0000916793",
	"0000917251",
	"0000940944",
	"0000946644",
	"0000947484",
	"0001001316",
	"0001013488",
	"0001041514",
	"0001043186",
	"0001096275",
	"0001116463",
	"0001136869",
	"0001140102",
	"0001141240",
	"0001171155",
	"0001283699",
	"0001297989",
	"0001347178",
	"0001367993",
	"0001431567",
	"0001448705",
	"0001455863",
	"0001467761",
	"0001478320",
	"0001530721",
	"0001530979",
	"0001534708",
	"0001538716",
	"0001539680",
	"0001561550",
	"0001562463",
	"0001579091",
	"0001590955",
	"0001597672",
	"0001599117",
	"0001599617",
	"0001603145",
	"0001610853",
	"0001638833",
	"0001641601",
	"0001651308",
	"0001662991",
	"0001680139",
	"0001702924",
	"0001716338",
	"0001720446",
	"0001720635",
	"0001722556",
	"0001730463",
	"0001734750",
	"0001780785",
	"0001794783",
	"0001799290",
	"0001818201",
	"0001823239",
	"0001828318",
	"0001828962",
	"0001833769",
	"0001835268",
	"0001836833",
	"0001856084",
	"0001895618",
	"0001910139",
	"0001920294",
	"0001953988",
	"0001957489",
	"0001982444",
	"0001984060",
	"0001986247",
	"0002016337",
	"0002018529",
	"0002025410",
	"0002033535",
]);

/**
 * Returns the pages of a company that the sitemap lists after Overview: its tabs, and
 * for a company of the test its statements too.
 *
 * @template T
 * @param {string} cik
 * @param {readonly T[]} tabs The tabs with figures of their own.
 * @param {readonly T[]} statements The statement pages with figures of their own.
 * @returns {T[]}
 */
export function pagesInSitemap(cik, tabs, statements) {
	return STATEMENT_TEST_CIKS.has(cik) ? [...tabs, ...statements] : [...tabs];
}

/**
 * Counts the companies of the test that have at least one statement page.
 *
 * @param {ReadonlyMap<string, readonly { statement?: string }[]>} pages The pages by CIK.
 * @returns {number}
 */
export function countTestCompanies(pages) {
	return [...pages].filter(
		([cik, ownPages]) =>
			STATEMENT_TEST_CIKS.has(cik) &&
			ownPages.some(({ statement }) => statement !== undefined),
	).length;
}

/**
 * Counts the statement pages of the companies of the test. So the log shows when a company loses
 * one of its two pages.
 *
 * @param {ReadonlyMap<string, readonly { statement?: string }[]>} pages The pages by CIK.
 * @returns {number}
 */
export function countTestPages(pages) {
	return [...pages]
		.filter(([cik]) => STATEMENT_TEST_CIKS.has(cik))
		.flatMap(([, ownPages]) => ownPages)
		.filter(({ statement }) => statement !== undefined).length;
}
