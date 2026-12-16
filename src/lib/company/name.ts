/**
 * The name of a company as every page shows it, from the name as filed with
 * the SEC.
 *
 * The name loses a state tag at its end in either case, such as ` /DE/`,
 * `/NJ`, or ` \de\`, and reads in capitals, such as `JPMORGAN CHASE & CO` or
 * `APPLOVIN CORP`. Most names are filed in capitals, so a name in mixed case
 * turns to capitals too, and every list reads in one case.
 */
export function readableName(filedName: string): string {
	return filedName
		.toUpperCase()
		.replace(/\s*[/\\][A-Z]{2,3}[/\\]?\s*$/, "")
		.trim();
}
