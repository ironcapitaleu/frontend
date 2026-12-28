/**
 * Whether two names count as the same name of an API key. Upper and lower case
 * and spaces at the ends make no difference.
 */
export function isSameKeyName(name: string, other: string): boolean {
	return comparable(name) === comparable(other);
}

function comparable(name: string): string {
	return name.trim().toLowerCase();
}
