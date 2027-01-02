/**
 * The pages of the load test, with their limits on the machine of CI. `largestMs` is the longest time
 * until the largest part of the page shows. Google calls 2500 ms or less good. On the Financials
 * tab, the largest part is the name of the company, so it also has `contentMs`, the longest time until
 * the text `shows` is there. An error page never has the text, so it does not count as fast.
 */
export const LOAD_LIMITS = [
	{
		path: "/",
		shows: "Research businesses.",
		limits: { largestMs: 2500 },
	},
	{
		path: "/companies/AAPL",
		shows: "1.1 Revenue and Net Income",
		limits: { largestMs: 2500 },
	},
	{
		path: "/companies/AAPL/financials",
		shows: "2.1 Income Statement",
		limits: { largestMs: 2500, contentMs: 3700 },
	},
];

/**
 * Returns the middle value of an odd number of values.
 *
 * @param {number[]} values
 * @returns {number}
 */
export function median(values) {
	return values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];
}

/**
 * Returns one line for each time over its limit, or an empty list.
 *
 * @param {Record<string, {largestMs: number, contentMs: number}>} times The times of each page, by its path.
 * @param {Pick<(typeof LOAD_LIMITS)[number], "path" | "limits">[]} pages
 * @returns {string[]}
 */
export function loadFailures(times, pages) {
	return pages.flatMap(({ path, limits }) =>
		[
			["largest part", times[path].largestMs, limits.largestMs],
			["content", times[path].contentMs, limits.contentMs ?? Infinity],
		]
			.filter(([, ms, limitMs]) => ms > limitMs)
			.map(
				([part, ms, limitMs]) =>
					`The ${part} of ${path} shows after ${ms} ms. The limit is ${limitMs} ms.`,
			),
	);
}
