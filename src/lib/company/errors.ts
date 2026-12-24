import type { Ticker } from "../domain/ticker";
import type { FigureRef } from "./metrics";
import type { MetricKey } from "./types";

/**
 * Base class for the errors of the company library, such as the errors that a
 * `CompanyGateway` method rejects with. Subclasses supply their bracketed name, a description and an optional tail,
 * such as `Reason: '<detail>'`.
 */
export abstract class CompanyFailure extends Error {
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
 * Error indicating that the adapter knows no company for a ticker. The page
 * shows its missing state when `getMasthead` rejects with this error.
 */
export class MissingCompany extends CompanyFailure {
	readonly ticker: Ticker;

	constructor(ticker: Ticker) {
		super(
			"MissingCompany",
			"No company has this ticker",
			`Input: '${ticker.value}'`,
		);
		this.ticker = ticker;
	}
}

/**
 * Error indicating that a request for company data did not complete, for
 * example on a network timeout. The page shows its failed state.
 */
export class FailedCompanyRequest extends CompanyFailure {
	/** The detail of the failure, or `null` when the caller gave none. */
	readonly reason: string | null;

	/**
	 * @param reason The detail of the failure, such as `HTTP status 404`.
	 * @param cause The error that the request threw, kept as `cause` for its stack.
	 */
	constructor(reason?: string, cause?: unknown) {
		super(
			"FailedCompanyRequest",
			"The company request did not complete",
			reason ? `Reason: '${reason}'` : null,
			cause,
		);
		this.reason = reason ? reason : null;
	}
}

/**
 * Error indicating that a guard of a metric names a figure that is not one of
 * the metric's inputs, so the guard has no input to test. It is a defect in
 * the metric data, not in the company data.
 */
export class MissingGuardInput extends CompanyFailure {
	readonly metric: MetricKey;
	readonly input: FigureRef;

	constructor(metric: MetricKey, input: FigureRef) {
		super(
			"MissingGuardInput",
			"A guard names a figure that is not an input of its metric",
			`Reason: '${metric} guards ${refName(input)}'`,
		);
		this.metric = metric;
		this.input = input;
	}
}

/**
 * Error indicating that a company file has a `schema_version` other than 2,
 * 3, or 4, the versions that `parseCompanyFile` reads. The page shows its failed state.
 */
export class UnexpectedSchemaVersion extends CompanyFailure {
	/** The version as the file holds it, written as text. */
	readonly version: string;

	constructor(version: string) {
		super(
			"UnexpectedSchemaVersion",
			"The company file has a schema version the app does not read",
			`Input: '${version}'`,
		);
		this.version = version;
	}
}

/**
 * Error indicating that two columns of one table of a company file differ in
 * length, so the entries of a row do not line up.
 */
export class UnequalColumnLengths extends CompanyFailure {
	/** The path of the column that differs, such as `shares.split_factor`. */
	readonly column: string;

	constructor(column: string, length: number, expectedLength: number) {
		super(
			"UnequalColumnLengths",
			"Two columns of one table differ in length",
			`Reason: '${column} has ${length} of ${expectedLength} entries'`,
		);
		this.column = column;
	}
}

/**
 * Error indicating that a field of a company file is missing or holds a value
 * of the wrong type, such as a text where a number belongs.
 */
export class InvalidCompanyFile extends CompanyFailure {
	/** The path of the field, such as `financials.annual.period_ends[3]`. */
	readonly field: string;

	constructor(field: string, expected: string) {
		super(
			"InvalidCompanyFile",
			"The company file does not match its schema",
			`Reason: '${field} is not ${expected}'`,
		);
		this.field = field;
	}
}

/**
 * Error indicating that `companies.json`, the list of the companies with a
 * company file, does not match its schema. The page shows its failed
 * state.
 */
export class InvalidCompanyList extends CompanyFailure {
	/** What is wrong, such as `columns.cik[2] is not a CIK of ten digits`. */
	readonly reason: string;

	constructor(reason: string) {
		super(
			"InvalidCompanyList",
			"The company list does not match its schema",
			`Reason: '${reason}'`,
		);
		this.reason = reason;
	}
}

/**
 * Error indicating that `layouts.json`, the statement rows of each industry
 * template, does not match its schema, or has a schema version that the app
 * does not read.
 */
export class InvalidStatementLayouts extends CompanyFailure {
	/** What is wrong, such as `layouts.bank.income_statement[2].weight is not 1 or -1`. */
	readonly reason: string;

	constructor(reason: string) {
		super(
			"InvalidStatementLayouts",
			"The statement layouts do not match their schema",
			`Reason: '${reason}'`,
		);
		this.reason = reason;
	}
}

/** Names `ref` as the tables of the data model write it, such as `line revenue @ fiscalYear(1)`. */
function refName(ref: FigureRef): string {
	const figure = `${ref.from} ${ref.key}`;
	if (ref.at === null) {
		return figure;
	}
	switch (ref.at.kind) {
		case "fiscalYear":
			return `${figure} @ fiscalYear(${ref.at.yearsBack})`;
		case "lastFiscalYears":
			return `${figure} @ lastFiscalYears(${ref.at.count})`;
		default:
			return `${figure} @ ${ref.at.kind}`;
	}
}
