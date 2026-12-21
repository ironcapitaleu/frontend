/**
 * The part of an address that names one visitor: an IPv4 address whole, or the first 64 bits of
 * an IPv6 address. A home line gets one IPv6 /64, so the whole address would let one visitor count
 * as many.
 *
 * @param address - The value of the `CF-Connecting-IP` header.
 */
export function visitorPrefix(address: string): string {
	if (!address.includes(":")) {
		return address;
	}
	return expandIpv6(address).slice(0, 4).join(":");
}

/**
 * The visitor ID: the HMAC-SHA-256, as hex, of the {@link visitorPrefix} of the address. The key
 * keeps the ID from being reversed to the address, because the space of IPv4 addresses is small
 * enough to hash in full.
 *
 * @param address - The value of the `CF-Connecting-IP` header.
 * @param hashKey - The secret `FEEDBACK_HASH_KEY`.
 */
export async function visitorId(
	address: string,
	hashKey: string,
): Promise<string> {
	const encoder = new TextEncoder();
	const key = await crypto.subtle.importKey(
		"raw",
		encoder.encode(hashKey),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"],
	);
	const signature = await crypto.subtle.sign(
		"HMAC",
		key,
		encoder.encode(visitorPrefix(address)),
	);
	return Array.from(new Uint8Array(signature), (byte) =>
		byte.toString(16).padStart(2, "0"),
	).join("");
}

/** The eight groups of an IPv6 address, with `::` expanded and each group in lower case. */
function expandIpv6(address: string): string[] {
	const [head, tail] = address.toLowerCase().split("::");
	const headGroups = head ? head.split(":") : [];
	const tailGroups = tail ? tail.split(":") : [];
	const missing =
		tail === undefined ? 0 : 8 - headGroups.length - tailGroups.length;
	return [...headGroups, ...Array<string>(missing).fill("0"), ...tailGroups];
}
