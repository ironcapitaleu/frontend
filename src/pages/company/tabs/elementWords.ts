/**
 * Writes the name of an element as words, such as `Payments to develop
 * software` for `PaymentsToDevelopSoftware`.
 */
export function elementWords(element: string): string {
	const words = element
		.replace(/([a-z0-9])(?=[A-Z])/g, "$1 ")
		.toLowerCase()
		.replace("provided by used in", "provided by (used in)");
	return words.charAt(0).toUpperCase() + words.slice(1);
}
