/** The most characters that the name of an API key can have. */
export const KEY_NAME_MAX_LENGTH = 100;

/** Why a key name was rejected, with one variant per invariant. */
export type InvalidKeyNameReason = "empty" | "too-long";

/**
 * Domain error raised by {@link KeyName.parse}. It renders as
 * `[InvalidKeyName] Not a valid key name, Reason: '<reason>', Input: '<input>'`.
 */
export class InvalidKeyName extends Error {
	readonly reason: InvalidKeyNameReason;
	readonly invalidInput: string;

	constructor(reason: InvalidKeyNameReason, invalidInput: string) {
		super(
			`[InvalidKeyName] Not a valid key name, Reason: '${reason}', Input: '${invalidInput}'`,
		);
		this.name = "InvalidKeyName";
		this.reason = reason;
		this.invalidInput = invalidInput;
	}
}

/**
 * The name that an account holder gives an API key, trimmed and 1 to
 * {@link KEY_NAME_MAX_LENGTH} characters long. Compare two names with
 * {@link KeyName.equals}, never with `===`.
 */
export class KeyName {
	private readonly _value: string;

	private constructor(value: string) {
		this._value = value;
	}

	/**
	 * Trims and validates `raw`. The only way to construct a name.
	 *
	 * @throws InvalidKeyName when the trimmed input is empty or too long.
	 */
	static parse(raw: string): KeyName {
		const value = raw.trim();
		if (value === "") throw new InvalidKeyName("empty", raw);
		// The spread counts characters. `length` counts most emoji as two.
		if ([...value].length > KEY_NAME_MAX_LENGTH) {
			throw new InvalidKeyName("too-long", raw);
		}
		return new KeyName(value);
	}

	/** Parses `raw` like {@link KeyName.parse}, or returns `null` when it is not valid. */
	static tryParse(raw: string): KeyName | null {
		try {
			return KeyName.parse(raw);
		} catch {
			return null;
		}
	}

	/** The trimmed name. */
	get value(): string {
		return this._value;
	}

	/** Value equality: two names are equal when their trimmed values match. */
	equals(other: KeyName): boolean {
		return this._value === other._value;
	}

	/** Renders as the plain name (template literals, `String(...)`). */
	toString(): string {
		return this._value;
	}

	/** Serialises to the plain name (`JSON.stringify`, storage, network). */
	toJSON(): string {
		return this._value;
	}
}
