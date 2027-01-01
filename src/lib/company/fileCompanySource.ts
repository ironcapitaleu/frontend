import { readableName, untaggedName } from "./name";
import { isCik } from "../domain/cik";
import type { Ticker } from "../domain/ticker";
import type { FetchFile } from "../screener/fileScreenerSource";
import type { CompanyFile } from "./companyFile";
import {
	FailedCompanyRequest,
	InvalidCompanyList,
	MissingCompany,
} from "./errors";
import { parseCompanyFile, parseFactsFile } from "./parseCompanyFile";
import { parseStatementLayouts } from "./parseStatementLayouts";
import type { ServedCompany } from "./servedCompany";
import type {
	CompanyListSource,
	FiledListing,
	CompanySource,
	StatementLayoutSource,
	ValueOriginSource,
} from "./source";

/** The path under which the site serves the gold files. */
export const GOLD_FILES_URL = "/data";

/** The file with the companies of the page `/companies`. The build writes it in the schema of `companies.json`. */
export const LISTED_COMPANIES_FILE = "listed-companies.json";

/** The schema version of `companies.json` that the adapter reads. */
const SCHEMA_VERSION = 2;

/** Where {@link fileCompanySource} reads the files, and how. */
export interface FileCompanySourceOptions {
	/** The URL that holds `companies.json`, `layouts.json`, `companies/`, and the facts files. {@link GOLD_FILES_URL} is the default. */
	readonly baseUrl?: string;
	/** The file with the list of companies. The default is `companies.json`. */
	readonly listFile?: string;
	/** The function that requests a file. The browser's `fetch` is the default. */
	readonly fetchFile?: FetchFile;
	/** The company that the host named in the page. Its file loads without the list of companies. */
	readonly served?: ServedCompany | null;
}

/**
 * The {@link CompanySource}, {@link CompanyListSource},
 * {@link StatementLayoutSource}, and {@link ValueOriginSource} that read the gold files. It lists the
 * companies of `listFile`, and loads a company by resolving its ticker or
 * its CIK to a CIK there, then reading `companies/{cik}.json`. It reads the
 * statement rows from `layouts.json`, and the origins of values from the
 * company file or from the facts file that it names. The company of `served` needs no list,
 * because its CIK is known.
 *
 * One source requests `listFile` once and `layouts.json` once, and keeps
 * each for every later load. It also keeps the last company file, so the page and
 * the head of the document share one request. It keeps the origins of the last
 * company file too, so the cards of a page share one request. A failed request keeps nothing, so
 * the next load asks again.
 * Create one source per page load, at module scope.
 */
export function fileCompanySource({
	baseUrl = GOLD_FILES_URL,
	listFile = "companies.json",
	fetchFile = (input) => fetch(input),
	served = null,
}: FileCompanySourceOptions = {}): CompanySource &
	CompanyListSource &
	StatementLayoutSource &
	ValueOriginSource {
	const loadCompanyList = keptOnSuccess(async () =>
		readListedFile(await requestJson(`${baseUrl}/${listFile}`, fetchFile)),
	);
	const loadLayouts = keptOnSuccess(async () =>
		parseStatementLayouts(
			await requestJson(`${baseUrl}/layouts.json`, fetchFile),
		),
	);
	const loadCompany = keptForLast(async (cik: string) =>
		parseCompanyFile(
			await requestJson(`${baseUrl}/companies/${cik}.json`, fetchFile),
		),
	);
	const loadOrigins = keptForLast(async ({ company, facts }: CompanyFile) =>
		facts.kind === "included"
			? facts.origins
			: parseFactsFile(
					await requestJson(`${baseUrl}/${facts.path}`, fetchFile),
					company.cik,
				),
	);
	return {
		list: async () => (await loadCompanyList()).listings,
		load: async (ticker: Ticker): Promise<CompanyFile> => {
			const cik =
				ticker.value === served?.symbol
					? served.cik
					: (await loadCompanyList()).ciks.get(ticker.value);
			if (cik === undefined) {
				throw new MissingCompany(ticker);
			}
			return loadCompany(cik);
		},
		layouts: loadLayouts,
		origins: loadOrigins,
	};
}

/** Returns `load` with its first success kept for every later call. A failure is not kept. */
function keptOnSuccess<T>(load: () => Promise<T>): () => Promise<T> {
	let kept: Promise<T> | null = null;
	return () => {
		if (kept === null) {
			kept = load();
			kept.catch(() => {
				kept = null;
			});
		}
		return kept;
	};
}

/**
 * Returns `load` with its first success kept for the last key, so a call with
 * another key loads again. A failure is not kept.
 */
function keptForLast<Key, T>(
	load: (key: Key) => Promise<T>,
): (key: Key) => Promise<T> {
	let last: { key: Key; load: () => Promise<T> } | null = null;
	return (key) => {
		if (last === null || last.key !== key) {
			last = { key, load: keptOnSuccess(() => load(key)) };
		}
		return last.load();
	};
}

/** The CIK of each company, by every ticker of the company in upper case and by the CIK itself. */
type CompanyList = ReadonlyMap<string, string>;

/** `companies.json` as the adapter keeps it: the CIKs by ticker, and the listings. */
interface ListedFile {
	readonly ciks: CompanyList;
	readonly listings: readonly FiledListing[];
}

/**
 * Reads the `cik` and `tickers` columns of a parsed `companies.json`, schema
 * version 2, into a map from each ticker, and from each CIK, to the CIK. It
 * checks the whole file, `name` included.
 *
 * @throws InvalidCompanyList when the file does not match its schema.
 */
export function parseCompanyList(json: unknown): CompanyList {
	return readListedFile(json).ciks;
}

/**
 * Reads the `cik`, `name` and `tickers` columns of a parsed `companies.json`, schema
 * version 2, into one listing per company. The tickers turn upper case, and the
 * name takes the forms of `readableName` and `untaggedName`.
 *
 * @throws InvalidCompanyList when the file does not match its schema.
 */
export function parseCompanyListings(json: unknown): FiledListing[] {
	return [...readListedFile(json).listings];
}

/** Checks a parsed `companies.json` once, and reads its CIKs by ticker and its listings. */
function readListedFile(json: unknown): ListedFile {
	const file = readObject(json, "the file");
	if (file.schema_version !== SCHEMA_VERSION) {
		throw new InvalidCompanyList(`schema_version is not ${SCHEMA_VERSION}`);
	}
	const columns = readObject(file.columns, "columns");
	const ciks = readColumn(columns, "cik", isCik, "a CIK of ten digits");
	const tickers = readColumn(columns, "tickers", isTickers, "a list of texts");
	const names = readColumn(columns, "name", isText, "a text");
	for (const [label, column] of [
		["tickers", tickers],
		["name", names],
	] as const) {
		if (column.length !== ciks.length) {
			throw new InvalidCompanyList(
				`columns.${label} has ${column.length} of ${ciks.length} entries`,
			);
		}
	}
	const list = new Map<string, string>();
	const listings = ciks.map((cik, index) => {
		const upper = tickers[index].map((ticker) => ticker.toUpperCase());
		list.set(cik, cik);
		for (const ticker of upper) {
			list.set(ticker, cik);
		}
		return {
			cik,
			name: readableName(names[index]),
			filedName: untaggedName(names[index]),
			tickers: upper,
		};
	});
	return { ciks: list, listings };
}

async function requestJson(
	url: string,
	fetchFile: FetchFile,
): Promise<unknown> {
	const response = await asRequestFailure(() => fetchFile(url));
	if (!response.ok) {
		throw new FailedCompanyRequest(`HTTP status ${response.status}`);
	}
	return asRequestFailure(() => response.json());
}

/** Runs `step`, and turns an error it throws into a {@link FailedCompanyRequest}. */
async function asRequestFailure<T>(step: () => Promise<T>): Promise<T> {
	try {
		return await step();
	} catch (error) {
		throw new FailedCompanyRequest(
			error instanceof Error ? error.message : undefined,
			error,
		);
	}
}

function readColumn<T>(
	columns: Record<string, unknown>,
	name: string,
	accepts: (entry: unknown) => entry is T,
	expected: string,
): readonly T[] {
	const entries = columns[name];
	if (!Array.isArray(entries)) {
		throw new InvalidCompanyList(`columns.${name} is not an array`);
	}
	const index = entries.findIndex((entry) => !accepts(entry));
	if (index !== -1) {
		throw new InvalidCompanyList(
			`columns.${name}[${index}] is not ${expected}`,
		);
	}
	return entries as T[];
}

function readObject(value: unknown, label: string): Record<string, unknown> {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		throw new InvalidCompanyList(`${label} is not an object`);
	}
	return value as Record<string, unknown>;
}

function isText(entry: unknown): entry is string {
	return typeof entry === "string";
}

function isTickers(entry: unknown): entry is readonly string[] {
	return (
		Array.isArray(entry) &&
		entry.every((ticker) => typeof ticker === "string" && ticker.length > 0)
	);
}
