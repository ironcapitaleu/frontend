/** The hosts that name the computer of the visitor, in the form that `URL` gives them. */
const LOOPBACK_HOST = /^(?:localhost|127\.\d+\.\d+\.\d+|\[::1\])$/;

/** Why an address of an app was rejected. */
export type InvalidAppAddressReason = "malformed" | "unsupported-scheme";

/**
 * Error indicating that the browser must not open the address of an app. It carries
 * no address, because the address can hold the code that gives the access.
 */
export class InvalidAppAddress extends Error {
	readonly reason: InvalidAppAddressReason;

	constructor(reason: InvalidAppAddressReason) {
		super(
			`[InvalidAppAddress] Not an address that the site opens, Reason: '${reason}'`,
		);
		this.name = "InvalidAppAddress";
		this.reason = reason;
	}
}

/**
 * The address where an app gets the user back after an access request.
 *
 * The app chose the address, so the site opens only `https:`, and `http:` on the
 * computer of the user, where a tool such as Claude Code listens. A `javascript:`
 * address runs code on this site. Any program can claim a scheme such as `cursor:`, so
 * the user cannot tell which app gets the access.
 */
export class AppAddress {
	private readonly url: URL;

	private constructor(url: URL) {
		this.url = url;
	}

	/**
	 * Parses `raw`, the only way to get an `AppAddress`.
	 *
	 * @throws InvalidAppAddress with the reason `malformed` for text that is no full
	 * address, and `unsupported-scheme` for any address that the site does not open.
	 */
	static parse(raw: string): AppAddress {
		if (!URL.canParse(raw)) throw new InvalidAppAddress("malformed");
		const address = new AppAddress(new URL(raw));
		const { protocol } = address.url;
		if (protocol === "https:" || (protocol === "http:" && address.isLocal)) {
			return address;
		}
		throw new InvalidAppAddress("unsupported-scheme");
	}

	/** The full address. It can hold the code that gives the access, so never show or log it. */
	get value(): string {
		return this.url.href;
	}

	/** The host with its port. A host in another script has its ASCII form, so it cannot imitate a known name. */
	get host(): string {
		return this.url.host;
	}

	/** Whether the address is on the computer of the user. */
	get isLocal(): boolean {
		return LOOPBACK_HOST.test(this.url.hostname);
	}

	/** Whether `other` is the same address. */
	equals(other: AppAddress): boolean {
		return this.value === other.value;
	}

	toString(): string {
		return this.value;
	}

	toJSON(): string {
		return this.value;
	}
}
