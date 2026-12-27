/**
 * Whether two API keys with these names look the same in the list. Upper and
 * lower case and spaces at the ends make no difference.
 */
export function isSameKeyName(name: string, other: string): boolean {
	return comparable(name) === comparable(other);
}

function comparable(name: string): string {
	return name.trim().toLowerCase();
}
