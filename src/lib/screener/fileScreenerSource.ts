import { readableName } from "../company/name";
import { GOLD_FILES_URL } from "../company/fileCompanySource";
import {
	FailedScreenerRequest,
	InvalidScreenerFile,
	UnequalColumnLengths,
	UnexpectedSchemaVersion,
} from "./errors";
import type { ScreenerRow, ScreenerSnapshot, ScreenerSource } from "./source";

/** The path where the site serves `screener.json` of the gold files. */
export const SCREENER_FILE_URL = `${GOLD_FILES_URL}/screener.json`;

/** The schema versions of `screener.json` that the adapter reads. */
const SCHEMA_VERSIONS: readonly unknown[] = [2, 3, 4];

/** The part of an HTTP response that the adapter reads. A `Response` of `fetch` is one. */
export interface FileResponse {
	readonly ok: boolean;
	readonly status: number;
	json(): Promise<unknown>;
}

/** Requests the file at `url`. */
export type FetchFile = (url: string) => Promise<FileResponse>;

/** Where {@link fileScreenerSource} reads the file, and how. */
export interface FileScreenerSourceOptions {
	/** The URL of the file. {@link SCREENER_FILE_URL} is the default. */
	readonly url?: string;
	/**
	 * The function that requests the file. Its promise resolves when the whole
	 * file arrived, so `beforeRead` delays no download. The default uses the
	 * browser's `fetch`.
	 */
	readonly fetchFile?: FetchFile;
}

/**
 * The {@link ScreenerSource} that reads `screener.json` of the gold files. It
 * is the only module that knows the layout of the file.
 */
export function fileScreenerSource({
	url = SCREENER_FILE_URL,
	fetchFile = fetchWholeFile,
}: FileScreenerSourceOptions = {}): ScreenerSource {
	return {
		load: async ({ beforeRead } = {}) =>
			parseScreenerFile(await requestJson(url, fetchFile, beforeRead)),
	};
}

/**
 * Turns the columns of a parsed `screener.json`, schema version 2, 3, or 4, into
 * one {@link ScreenerRow} per company. A `null` entry stays `null`. A file of
 * version 2 has no `active` and no `latest_filed`, so each of its rows is
 * active and has no `latestFiled`. The adapter ignores the columns `template`
 * and `pretax_margin_ttm` of version 4.
 *
 * @throws UnexpectedSchemaVersion when `schema_version` is not 2, 3, or 4.
 * @throws UnequalColumnLengths when a column differs in length from `cik`.
 * @throws InvalidScreenerFile when the file does not match its schema.
 */
export function parseScreenerFile(json: unknown): ScreenerSnapshot {
	const file = readObject(json, "the file");
	if (!SCHEMA_VERSIONS.includes(file.schema_version)) {
		throw new UnexpectedSchemaVersion(file.schema_version);
	}
	if (!isDate(file.as_of)) {
		throw new InvalidScreenerFile("as_of is not a date");
	}
	const columns = readColumns(
		readObject(file.columns, "columns"),
		file.schema_version === 2,
	);
	return { asOf: file.as_of, rows: toRows(columns) };
}

/**
 * Requests the file at `url` and downloads its whole body, without a parse. The
 * browser pauses the download of a body that nothing reads.
 */
async function fetchWholeFile(url: string): Promise<FileResponse> {
	const response = await fetch(url);
	return new Response(await response.arrayBuffer(), response);
}

async function requestJson(
	url: string,
	fetchFile: FetchFile,
	beforeRead?: () => Promise<void>,
): Promise<unknown> {
	const response = await asRequestFailure(() => fetchFile(url));
	if (!response.ok) {
		throw new FailedScreenerRequest(`HTTP status ${response.status}`);
	}
	await beforeRead?.();
	return asRequestFailure(() => response.json());
}

/** Runs `step`, and turns an error it throws into a {@link FailedScreenerRequest}. */
async function asRequestFailure<T>(step: () => Promise<T>): Promise<T> {
	try {
		return await step();
	} catch (error) {
		throw new FailedScreenerRequest(
			error instanceof Error ? error.message : null,
			error,
		);
	}
}

/** A column of the file: its name, and the test that each of its entries passes. */
interface Column<T> {
	readonly name: string;
	readonly accepts: (entry: unknown) => entry is T;
	/** What an entry must be, for the reason of an {@link InvalidScreenerFile}. */
	readonly expected: string;
}

type ColumnsOf<R> = { readonly [K in keyof R]: Column<R[K]> };

type Columns = ColumnsOf<ScreenerRow>;

/** The fields of {@link ScreenerRow} that a file of version 2 does not hold. */
type FilingStatus = Pick<ScreenerRow, "active" | "latestFiled">;

type ColumnValues = {
	readonly [K in keyof ScreenerRow]: readonly ScreenerRow[K][];
};

const AMOUNT = { accepts: isNumberOrNull, expected: "a number or null" };

/**
 * The columns that every version of `screener.json` holds, by field of {@link ScreenerRow}. `cik`
 * leads.
 */
const SHARED_COLUMNS: ColumnsOf<Omit<ScreenerRow, keyof FilingStatus>> = {
	cik: { name: "cik", accepts: isCik, expected: "a CIK of ten digits" },
	ticker: { name: "ticker", accepts: isTextOrNull, expected: "a text or null" },
	name: { name: "name", accepts: isText, expected: "a text" },
	currency: {
		name: "currency",
		accepts: isCurrency,
		expected: "a currency code",
	},
	latestQuarterEnd: {
		name: "latest_quarter_end",
		accepts: isDateOrNull,
		expected: "a date or null",
	},
	revenueTtm: { name: "revenue_ttm", ...AMOUNT },
	revenueGrowthTtm: { name: "revenue_growth_ttm", ...AMOUNT },
	grossMarginTtm: { name: "gross_margin_ttm", ...AMOUNT },
	operatingMarginTtm: { name: "operating_margin_ttm", ...AMOUNT },
	netIncomeTtm: { name: "net_income_ttm", ...AMOUNT },
	netMarginTtm: { name: "net_margin_ttm", ...AMOUNT },
	researchDevelopmentShareTtm: {
		name: "research_development_share_ttm",
		...AMOUNT,
	},
	freeCashFlowTtm: { name: "free_cash_flow_ttm", ...AMOUNT },
	freeCashFlowMarginTtm: { name: "free_cash_flow_margin_ttm", ...AMOUNT },
	cashAndInvestments: { name: "cash_and_investments", ...AMOUNT },
	longTermDebt: { name: "long_term_debt", ...AMOUNT },
	netDebt: { name: "net_debt", ...AMOUNT },
	equity: { name: "equity", ...AMOUNT },
	sharesOutstanding: {
		name: "shares_outstanding",
		accepts: isCountOrNull,
		expected: "a whole number of at least 0, or null",
	},
	sharesChange1y: { name: "shares_change_1y", ...AMOUNT },
};

/** The columns that `screener.json` of version 2 does not hold. */
const FILING_STATUS_COLUMNS: ColumnsOf<FilingStatus> = {
	active: { name: "active", accepts: isBoolean, expected: "true or false" },
	latestFiled: { name: "latest_filed", accepts: isDate, expected: "a date" },
};

const COLUMNS: Columns = { ...SHARED_COLUMNS, ...FILING_STATUS_COLUMNS };

const FIELDS = Object.keys(COLUMNS) as (keyof ScreenerRow)[];

/**
 * Reads every column of {@link COLUMNS}. A file of version 2 has no filing
 * status, so each of its rows is active and has no `latestFiled`.
 */
function readColumns(
	columns: Record<string, unknown>,
	isVersion2: boolean,
): ColumnValues {
	const fields = isVersion2
		? (Object.keys(SHARED_COLUMNS) as (keyof ScreenerRow)[])
		: FIELDS;
	const values: Record<string, readonly unknown[]> = {};
	for (const field of fields) {
		values[field] = readArray(columns, COLUMNS[field] as Column<unknown>);
	}
	const cikLength = values.cik.length;
	for (const field of fields) {
		if (values[field].length !== cikLength) {
			throw new UnequalColumnLengths(
				COLUMNS[field].name,
				values[field].length,
				cikLength,
			);
		}
	}
	if (isVersion2) {
		values.active = values.cik.map(() => true);
		values.latestFiled = values.cik.map(() => null);
	}
	// Each column passed the test of its field in readArray, or holds the
	// filing status of version 2, so the values have the types of ColumnValues.
	return values as unknown as ColumnValues;
}

function toRows(columns: ColumnValues): ScreenerRow[] {
	return columns.cik.map((_, index) => {
		// Built from every field of FIELDS, so the object is a full ScreenerRow.
		const row = Object.fromEntries(
			FIELDS.map((field) => [field, columns[field][index]]),
		) as unknown as ScreenerRow;
		return { ...row, name: readableName(row.name) };
	});
}

function readArray<T>(
	columns: Record<string, unknown>,
	column: Column<T>,
): readonly T[] {
	const entries = columns[column.name];
	if (!Array.isArray(entries)) {
		throw new InvalidScreenerFile(`column ${column.name} is not an array`);
	}
	const index = entries.findIndex((entry) => !column.accepts(entry));
	if (index !== -1) {
		throw new InvalidScreenerFile(
			`entry ${index} of ${column.name} is not ${column.expected}`,
		);
	}
	return entries as T[];
}

function readObject(value: unknown, label: string): Record<string, unknown> {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		throw new InvalidScreenerFile(`${label} is not an object`);
	}
	return value as Record<string, unknown>;
}

function isText(entry: unknown): entry is string {
	return typeof entry === "string" && entry.length > 0;
}

function isBoolean(entry: unknown): entry is boolean {
	return typeof entry === "boolean";
}

function isTextOrNull(entry: unknown): entry is string | null {
	return entry === null || isText(entry);
}

function isCik(entry: unknown): entry is string {
	return typeof entry === "string" && /^[0-9]{10}$/.test(entry);
}

function isCurrency(entry: unknown): entry is string {
	return typeof entry === "string" && /^[A-Z]{3}$/.test(entry);
}

function isDate(entry: unknown): entry is string {
	return (
		typeof entry === "string" && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(entry)
	);
}

function isDateOrNull(entry: unknown): entry is string | null {
	return entry === null || isDate(entry);
}

function isNumberOrNull(entry: unknown): entry is number | null {
	return (
		entry === null || (typeof entry === "number" && Number.isFinite(entry))
	);
}

function isCountOrNull(entry: unknown): entry is number | null {
	return entry === null || (Number.isInteger(entry) && (entry as number) >= 0);
}
