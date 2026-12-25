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
	return untaggedName(filedName).toUpperCase();
}

/**
 * The name of a company as search engines get it: the name as filed with the SEC, without the state
 * tag at its end, such as `Apple Inc.` or `NVIDIA CORP`.
 *
 * The case stays as the company filed it. Capitals do not show how a company writes its name, so a
 * rule that changes their case turns `3M CO` or `PNC` into a wrong name.
 */
export function untaggedName(filedName: string): string {
	return filedName.replace(/\s*[/\\][A-Za-z]{2,3}[/\\]?\s*$/, "").trim();
}
