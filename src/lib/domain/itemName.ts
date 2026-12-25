/** The most characters that the name of an item can have. */
export const ITEM_NAME_MAX_LENGTH = 100;

/** Why an item name was rejected, with one variant per invariant. */
export type InvalidItemNameReason = "empty" | "too-long";

/**
 * Domain error raised by {@link ItemName.parse}. It renders as
 * `[InvalidItemName] Not a valid item name, Reason: '<reason>', Input: '<input>'`.
 */
export class InvalidItemName extends Error {
	readonly reason: InvalidItemNameReason;
	readonly invalidInput: string;

	constructor(reason: InvalidItemNameReason, invalidInput: string) {
		super(
			`[InvalidItemName] Not a valid item name, Reason: '${reason}', Input: '${invalidInput}'`,
		);
		this.name = "InvalidItemName";
		this.reason = reason;
		this.invalidInput = invalidInput;
	}
}

/**
 * The name that an account holder gives an item, such as an API key or a saved
 * screen. It is trimmed and 1 to {@link ITEM_NAME_MAX_LENGTH} characters long.
 * Compare two names with {@link ItemName.equals}, never with `===`.
 */
export class ItemName {
	private readonly _value: string;

	private constructor(value: string) {
		this._value = value;
	}

	/**
	 * Trims and validates `raw`. The only way to construct a name.
	 *
	 * @throws InvalidItemName when the trimmed input is empty or too long.
	 */
	static parse(raw: string): ItemName {
		const value = raw.trim();
		if (value === "") throw new InvalidItemName("empty", raw);
		// The spread counts characters. `length` counts most emoji as two.
		if ([...value].length > ITEM_NAME_MAX_LENGTH) {
			throw new InvalidItemName("too-long", raw);
		}
		return new ItemName(value);
	}

	/** Parses `raw` like {@link ItemName.parse}, or returns `null` when it is not valid. */
	static tryParse(raw: string): ItemName | null {
		try {
			return ItemName.parse(raw);
		} catch {
			return null;
		}
	}

	/** The trimmed name. */
	get value(): string {
		return this._value;
	}

	/** Value equality: two names are equal when their trimmed values match. */
	equals(other: ItemName): boolean {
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
