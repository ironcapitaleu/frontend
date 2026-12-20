/**
 * Reads the sign-in code that a visitor types or pastes. Spaces are dropped,
 * so a pasted `123 456` counts.
 *
 * @returns the six digits, or `null` when the input does not hold exactly six
 * digits.
 */
export function parseSignInCode(raw: string): string | null {
	const digits = raw.replace(/\s/g, "");
	return /^\d{6}$/.test(digits) ? digits : null;
}
