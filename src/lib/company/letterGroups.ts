import type { CompanyListing } from "./source";

/** The companies whose names start with one letter from A to Z, or all those whose names do not. */
export interface LetterGroup {
	/** The letter in upper case, or `0–9`. */
	readonly label: string;
	/** The `id` of the section on the page, such as `a`, or `0-9`. */
	readonly id: string;
	/** The companies, sorted by name. */
	readonly listings: readonly CompanyListing[];
}

/** The group of each name that does not start with a letter from A to Z. */
const DIGITS = { label: "0–9", id: "0-9" };

const NAME_ORDER = new Intl.Collator("en");

/**
 * Groups `listings` by the first letter of the name, from A to Z. The names that start with any
 * other character come last. A letter without a company has no group.
 */
export function letterGroups(
	listings: readonly CompanyListing[],
): readonly LetterGroup[] {
	const byLetter = new Map<string, CompanyListing[]>();
	for (const listing of [...listings].sort((a, b) =>
		NAME_ORDER.compare(a.name, b.name),
	)) {
		const first = listing.name.charAt(0).toUpperCase();
		const label = /[A-Z]/.test(first) ? first : DIGITS.label;
		const group = byLetter.get(label);
		if (group === undefined) byLetter.set(label, [listing]);
		else group.push(listing);
	}
	const digits = byLetter.get(DIGITS.label);
	byLetter.delete(DIGITS.label);
	const letters = [...byLetter].map(([label, group]) => ({
		label,
		id: label.toLowerCase(),
		listings: group,
	}));
	return digits === undefined
		? letters
		: [...letters, { ...DIGITS, listings: digits }];
}
