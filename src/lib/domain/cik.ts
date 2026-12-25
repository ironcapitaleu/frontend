/** Returns `true` if `value` is a CIK with ten digits, such as `0000320193`. */
export function isCik(value: unknown): value is string {
	return typeof value === "string" && /^[0-9]{10}$/.test(value);
}
