/**
 * Short words that read as words, not as acronyms, in a name filed in capitals.
 * {@link readableName} writes them in title case. Every other word of three
 * letters or fewer stays in capitals, such as `AES` or `CSX`.
 */
const SHORT_WORDS = new Set([
	"AIR",
	"ART",
	"BAY",
	"BIG",
	"BIO",
	"CAR",
	"CO",
	"COM",
	"ELI",
	"GAS",
	"INC",
	"LAB",
	"LTD",
	"NET",
	"NEW",
	"OIL",
	"ONE",
	"RED",
	"SUN",
	"TOP",
	"TWO",
	"WAY",
]);

/** Words that {@link readableName} writes in lower case, unless a name starts with one. */
const LINKING_WORDS = new Set([
	"A",
	"AN",
	"AND",
	"AT",
	"FOR",
	"IN",
	"OF",
	"ON",
	"THE",
	"TO",
]);

/**
 * The name of a company as a search row shows it, from the name as filed with
 * the SEC.
 *
 * The name loses a state tag at its end, such as ` /DE/`, `/NJ`, or ` \DE\`. Each word in
 * capitals turns to title case, by these rules:
 * - A word with a lower case letter keeps its case as filed, such as
 *   `AppLovin`.
 * - A word with a digit or `&`, such as `AT&T` or `3M`, keeps its capitals.
 * - A linking word, such as `OF` or `AND`, turns to lower case after the first
 *   word, and to title case as the first word.
 * - A word of three letters or fewer keeps its capitals, such as `AES`, unless
 *   it is a common short word, such as `INC` or `OIL`.
 * - A word without a vowel keeps its capitals, such as `NCR`.
 * - A word that starts with `MC` reads `Mc` and a capital, such as `McKesson`.
 * - A word that starts with one letter and an apostrophe takes a capital after
 *   it, such as `O'Donnell`. After a longer start, the letter stays lower
 *   case, such as `Macy's`.
 *
 * The rules guess, so an acronym of four letters or more turns to title case,
 * such as `Nvidia` for `NVIDIA`.
 *
 * @example
 * readableName("BANK OF AMERICA CORP /DE/"); // "Bank of America Corp"
 * readableName("CVS HEALTH Corp"); // "CVS Health Corp"
 */
export function readableName(filedName: string): string {
	return filedName
		.replace(/\s*[/\\][A-Z]{2,3}[/\\]?\s*$/, "")
		.trim()
		.split(" ")
		.map((word, index) => readableWord(word, index === 0))
		.join(" ");
}

function readableWord(word: string, first: boolean): string {
	if (/[a-z0-9&]/.test(word)) {
		return word;
	}
	const bare = word.replace(/[^A-Z]/g, "");
	if (LINKING_WORDS.has(bare) && !first) {
		return word.toLowerCase();
	}
	if (
		!SHORT_WORDS.has(bare) &&
		!LINKING_WORDS.has(bare) &&
		(bare.length <= 3 || !/[AEIOUY]/.test(bare))
	) {
		return word;
	}
	// Capitalises each part of the word, so COCA-COLA reads Coca-Cola and
	// MACY'S reads Macy's: the letter after an apostrophe stays lower case.
	return word
		.toLowerCase()
		.replace(
			/(^|[-/.])([a-z])/g,
			(_, mark: string, letter: string) => `${mark}${letter.toUpperCase()}`,
		)
		.replace(
			/^Mc([a-z])(?=[a-z]{2})/,
			(_, letter: string) => `Mc${letter.toUpperCase()}`,
		)
		.replace(
			/^([A-Z])'([a-z])/,
			(_, first: string, letter: string) => `${first}'${letter.toUpperCase()}`,
		);
}
