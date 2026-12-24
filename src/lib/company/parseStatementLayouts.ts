import type { IndustryTemplate } from "./companyFile";
import { InvalidStatementLayouts } from "./errors";
import type {
	LayoutRow,
	LayoutTerm,
	StatementLayout,
	StatementLayouts,
	Weight,
} from "./statementLayouts";

/** The schema version of `layouts.json` that the parser reads. */
const SCHEMA_VERSION = 1;

/**
 * Parses `layouts.json` of schema version 1 into the rows of each industry
 * template. It checks every row of the five templates that the app knows, and
 * ignores a template that it does not know.
 *
 * @throws InvalidStatementLayouts when the file has another schema version, or does not match its schema.
 */
export function parseStatementLayouts(json: unknown): StatementLayouts {
	const file = readObject(json, "the file");
	if (file.schema_version !== SCHEMA_VERSION) {
		throw new InvalidStatementLayouts(
			`schema_version is not ${SCHEMA_VERSION}`,
		);
	}
	const layouts = readObject(file.layouts, "layouts");
	const layoutOf = (template: IndustryTemplate) =>
		readLayout(layouts[template], `layouts.${template}`);
	return {
		industrial: layoutOf("industrial"),
		bank: layoutOf("bank"),
		insurer: layoutOf("insurer"),
		broker_dealer: layoutOf("broker_dealer"),
		real_estate: layoutOf("real_estate"),
	};
}

function readLayout(value: unknown, path: string): StatementLayout {
	const layout = readObject(value, path);
	const rowsOf = (statement: string) =>
		readFilledList(layout[statement], `${path}.${statement}`, readRow);
	return {
		income: rowsOf("income_statement"),
		balance: rowsOf("balance_sheet"),
		cashFlow: rowsOf("cash_flow"),
	};
}

function readRow(value: unknown, path: string): LayoutRow {
	const row = readObject(value, path);
	const base = {
		concept: readName(row.concept, `${path}.concept`),
		label: readName(row.label, `${path}.label`),
		depth: readDepth(row.depth, `${path}.depth`),
		weight: readWeight(row.weight, `${path}.weight`),
	};
	if (row.kind === "concept") return { kind: "concept", ...base };
	if (row.kind === "other") {
		const terms = readFilledList(row.terms, `${path}.terms`, readTerm);
		return { kind: "other", ...base, terms };
	}
	throw new InvalidStatementLayouts(`${path}.kind is not concept or other`);
}

function readTerm(value: unknown, path: string): LayoutTerm {
	const term = readObject(value, path);
	if (typeof term.start !== "boolean") {
		throw new InvalidStatementLayouts(`${path}.start is not true or false`);
	}
	return {
		concept: readName(term.concept, `${path}.concept`),
		weight: readWeight(term.weight, `${path}.weight`),
		start: term.start,
		children: readList(term.children, `${path}.children`, readTerm),
	};
}

function readObject(value: unknown, path: string): Record<string, unknown> {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		throw new InvalidStatementLayouts(`${path} is not an object`);
	}
	return value as Record<string, unknown>;
}

function readList<T>(
	value: unknown,
	path: string,
	readEntry: (entry: unknown, path: string) => T,
): readonly T[] {
	if (!Array.isArray(value)) {
		throw new InvalidStatementLayouts(`${path} is not an array`);
	}
	return value.map((entry, index) => readEntry(entry, `${path}[${index}]`));
}

function readFilledList<T>(
	value: unknown,
	path: string,
	readEntry: (entry: unknown, path: string) => T,
): readonly T[] {
	const list = readList(value, path, readEntry);
	if (list.length === 0) {
		throw new InvalidStatementLayouts(`${path} is empty`);
	}
	return list;
}

function readName(value: unknown, path: string): string {
	if (typeof value !== "string" || value === "") {
		throw new InvalidStatementLayouts(
			`${path} is not a text with at least one character`,
		);
	}
	return value;
}

function readDepth(value: unknown, path: string): number {
	if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
		throw new InvalidStatementLayouts(
			`${path} is not a whole number of 0 or more`,
		);
	}
	return value;
}

function readWeight(value: unknown, path: string): Weight {
	if (value !== 1 && value !== -1) {
		throw new InvalidStatementLayouts(`${path} is not 1 or -1`);
	}
	return value;
}
