import type { Ticker } from "../domain/ticker";
import type { FetchFile } from "../screener/fileScreenerSource";
import type { CompanyFile } from "./companyFile";
import {
	FailedCompanyRequest,
	InvalidCompanyList,
	MissingCompany,
} from "./errors";
import { parseCompanyFile } from "./parseCompanyFile";
import type { CompanySource } from "./source";

/** The path under which the site serves the gold files. */
export const GOLD_FILES_URL = "/data";

/** The schema version of `companies.json` that the adapter reads. */
const SCHEMA_VERSION = 2;

/** Where {@link fileCompanySource} reads the files, and how. */
export interface FileCompanySourceOptions {
	/** The URL that holds `companies.json` and `companies/`. {@link GOLD_FILES_URL} is the default. */
	readonly baseUrl?: string;
	/** The function that requests a file. The browser's `fetch` is the default. */
	readonly fetchFile?: FetchFile;
}

/**
 * The {@link CompanySource} that reads the gold files. It resolves the ticker
 * to a CIK through `companies.json`, then reads `companies/{cik}.json`.
 *
 * One source requests `companies.json` once and keeps the list for every
 * later load. A failed request keeps nothing, so the next load asks again.
 * Create one source per page load, at module scope.
 */
export function fileCompanySource({
	baseUrl = GOLD_FILES_URL,
	fetchFile = (input) => fetch(input),
}: FileCompanySourceOptions = {}): CompanySource {
	let companyList: Promise<CompanyList> | null = null;
	const loadCompanyList = (): Promise<CompanyList> => {
		if (companyList === null) {
			companyList = requestJson(`${baseUrl}/companies.json`, fetchFile).then(
				parseCompanyList,
			);
			companyList.catch(() => {
				companyList = null;
			});
		}
		return companyList;
	};
	return {
		load: async (ticker: Ticker): Promise<CompanyFile> => {
			const cik = (await loadCompanyList()).get(ticker.value);
			if (cik === undefined) {
				throw new MissingCompany(ticker);
			}
			return parseCompanyFile(
				await requestJson(`${baseUrl}/companies/${cik}.json`, fetchFile),
			);
		},
	};
}

/** The CIK of each company, by every ticker of the company in upper case. */
type CompanyList = ReadonlyMap<string, string>;

/**
 * Reads the `cik` and `tickers` columns of a parsed `companies.json`, schema
 * version 2, into a map from each ticker to its CIK.
 *
 * @throws InvalidCompanyList when the file does not match its schema.
 */
export function parseCompanyList(json: unknown): CompanyList {
	const file = readObject(json, "the file");
	if (file.schema_version !== SCHEMA_VERSION) {
		throw new InvalidCompanyList(`schema_version is not ${SCHEMA_VERSION}`);
	}
	const columns = readObject(file.columns, "columns");
	const ciks = readColumn(columns, "cik", isCik, "a CIK of ten digits");
	const tickers = readColumn(columns, "tickers", isTickers, "a list of texts");
	if (tickers.length !== ciks.length) {
		throw new InvalidCompanyList(
			`columns.tickers has ${tickers.length} of ${ciks.length} entries`,
		);
	}
	const list = new Map<string, string>();
	ciks.forEach((cik, index) => {
		for (const ticker of tickers[index]) {
			list.set(ticker.toUpperCase(), cik);
		}
	});
	return list;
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

function isCik(entry: unknown): entry is string {
	return typeof entry === "string" && /^[0-9]{10}$/.test(entry);
}

function isTickers(entry: unknown): entry is readonly string[] {
	return (
		Array.isArray(entry) &&
		entry.every((ticker) => typeof ticker === "string" && ticker.length > 0)
	);
}
