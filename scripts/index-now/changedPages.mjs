/**
 * Lists the addresses of a sitemap that are new, or have another `lastmod` than
 * in the sitemap of the last comparison. An address that left the sitemap is not in
 * the list.
 *
 * @param {string} previousXml The sitemap of the last comparison, or an empty text before the first one.
 * @param {string} currentXml The sitemap that the site serves now.
 * @returns {string[]} The addresses, in the order of the sitemap.
 */
export function changedPages(previousXml, currentXml) {
	const previous = lastChanges(previousXml);
	return [...lastChanges(currentXml)]
		.filter(([address, date]) => previous.get(address) !== date)
		.map(([address]) => address);
}

/**
 * Reads the `lastmod` of each address. An address without one has an empty text.
 *
 * @param {string} xml
 * @returns {Map<string, string>}
 */
function lastChanges(xml) {
	return new Map(
		[...xml.matchAll(/<url>(.*?)<\/url>/gs)].map(([, entry]) => [
			entry.match(/<loc>(.*?)<\/loc>/)?.[1] ?? "",
			entry.match(/<lastmod>(.*?)<\/lastmod>/)?.[1] ?? "",
		]),
	);
}
