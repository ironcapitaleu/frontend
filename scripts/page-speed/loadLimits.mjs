/**
 * The pages of the load test. `limitMs` is the longest time until the largest part of the page shows, on
 * the machine of CI. Google calls 2500 ms or less good. `shows` is a text that only the finished page
 * has, so a page that shows an error does not count as fast.
 */
export const LOAD_LIMITS = [
	{ path: "/", shows: "Research businesses.", limitMs: 3500 },
	{
		path: "/companies/AAPL",
		shows: "1.1 Revenue and Net Income",
		limitMs: 5500,
	},
	{
		path: "/companies/AAPL/financials",
		shows: "2.1 Income Statement",
		limitMs: 5500,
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
 * Returns one line for each page that shows too late, or an empty list.
 *
 * @param {Record<string, number>} times The time of each page, by its path.
 * @param {typeof LOAD_LIMITS} limits
 * @returns {string[]}
 */
export function loadFailures(times, limits) {
	return limits
		.filter(({ path, limitMs }) => times[path] > limitMs)
		.map(
			({ path, limitMs }) =>
				`The largest part of ${path} shows after ${times[path]} ms. The limit is ${limitMs} ms.`,
		);
}
