/**
 * Base class for the errors that a `ScreenerSource` rejects with. Subclasses
 * supply their bracketed name, a description and an optional tail, such as
 * `Reason: '<detail>'`.
 */
export abstract class ScreenerFailure extends Error {
	protected constructor(
		name: string,
		description: string,
		tail: string | null,
		cause?: unknown,
	) {
		super(
			tail === null
				? `[${name}] ${description}`
				: `[${name}] ${description}, ${tail}`,
			cause === undefined ? undefined : { cause },
		);
		this.name = name;
	}
}

/**
 * Error indicating that the screener file did not load, for example on a
 * network failure or an HTTP error status.
 */
export class FailedScreenerRequest extends ScreenerFailure {
	/** The detail of the failure, or `null` when the caller gave none. */
	readonly reason: string | null;

	/**
	 * @param reason The detail of the failure, such as `HTTP status 404`.
	 * @param cause The error that the request threw, kept as `cause` for its stack.
	 */
	constructor(reason: string | null = null, cause?: unknown) {
		super(
			"FailedScreenerRequest",
			"The screener file did not load",
			reason ? `Reason: '${reason}'` : null,
			cause,
		);
		this.reason = reason ? reason : null;
	}
}

/**
 * Error indicating that the screener file has a schema version the app does
 * not read.
 */
export class UnexpectedSchemaVersion extends ScreenerFailure {
	/** The `schema_version` of the file, as text. */
	readonly version: string;

	constructor(version: unknown) {
		const text = describeValue(version);
		super(
			"UnexpectedSchemaVersion",
			"The screener file has a schema version the app does not read",
			`Input: '${text}'`,
		);
		this.version = text;
	}
}

/**
 * Error indicating that two columns of the screener file differ in length, so
 * the entries of one company do not line up.
 */
export class UnequalColumnLengths extends ScreenerFailure {
	/** The name of the column whose length differs from the length of `cik`. */
	readonly column: string;

	constructor(column: string, length: number, cikLength: number) {
		super(
			"UnequalColumnLengths",
			"Two columns of the screener file differ in length",
			`Reason: '${column} has ${length} entries, cik has ${cikLength}'`,
		);
		this.column = column;
	}
}

/**
 * Error indicating that the screener file does not match its schema, for
 * example a missing column or a text where a number belongs.
 */
export class InvalidScreenerFile extends ScreenerFailure {
	/** What in the file breaks the schema, such as `column name is missing`. */
	readonly reason: string;

	constructor(reason: string) {
		super(
			"InvalidScreenerFile",
			"The screener file does not match its schema",
			`Reason: '${reason}'`,
		);
		this.reason = reason;
	}
}

/** Writes a value of unknown type as short, stable text, such as `2`, `the text "2"`, or `an object`. */
function describeValue(value: unknown): string {
	if (typeof value === "string") {
		return `the text ${JSON.stringify(value)}`;
	}
	if (value === null || ["number", "boolean"].includes(typeof value)) {
		return String(value);
	}
	if (Array.isArray(value)) {
		return "an array";
	}
	return typeof value === "object" ? "an object" : typeof value;
}
