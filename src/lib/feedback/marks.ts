import { MAX_MARK_TEXT_LENGTH } from "./report";

/** One mark of a draft: a value the visitor pointed at in feedback mode, and what they expected. */
export interface DraftMark {
	readonly id: string;
	/** The path of the page of the mark, such as `/companies/AAPL/financials`. */
	readonly page: string;
	/** The text of the marked element, cut to `MAX_MARK_TEXT_LENGTH` characters. */
	readonly value: string;
	/** A CSS selector that finds the marked element again. */
	readonly selector: string;
	/** Where the value sits, such as "Cost of revenue, FY2025", or empty when the page names nothing. */
	readonly label: string;
	/** The answer to "What did you expect?". */
	readonly note: string;
	/** The screenshot of the marked element and the room around it, or `null` until one is taken. */
	readonly image: Blob | null;
}

/**
 * The element that a click in feedback mode marks. A click in a table cell marks the whole cell,
 * so the mark holds the full value and not one part of its text.
 *
 * @param clicked - The element under the pointer.
 */
export function markTarget(clicked: Element): Element {
	return clicked.closest("td, th") ?? clicked;
}

/**
 * Reads a new mark from an element of the page.
 *
 * @param element - The element that the visitor marked.
 * @param id - The ID of the new mark.
 */
export function readMark(element: Element, id: string): DraftMark {
	return {
		id,
		page: window.location.pathname,
		value: markValue(element),
		selector: cssSelector(element),
		label: markLabel(element),
		note: "",
		image: null,
	};
}

/**
 * The value of a marked element as a mark holds it: its text, cut to `MAX_MARK_TEXT_LENGTH`
 * characters.
 *
 * @param element - The marked element.
 */
export function markValue(element: Element): string {
	return clip(flatText(element));
}

/**
 * Where a marked element sits, in the words of the page. A table cell names its row and its
 * column, such as "Cost of revenue, FY2025". Any other element names the nearest heading before
 * it.
 *
 * @param element - The marked element.
 */
export function markLabel(element: Element): string {
	if (element instanceof HTMLTableCellElement) {
		return cellLabel(element);
	}
	return sectionHeading(element);
}

/**
 * A CSS selector that finds an element again: a path of `nth-of-type` steps from the nearest
 * ancestor with an ID, or from `body`. A path longer than `MAX_MARK_TEXT_LENGTH` keeps its last
 * steps.
 *
 * @param element - The element to find again.
 */
export function cssSelector(element: Element): string {
	const steps: string[] = [];
	let current: Element | null = element;
	while (current !== null && current.tagName !== "BODY") {
		if (current.id !== "") {
			steps.unshift(`#${CSS.escape(current.id)}`);
			break;
		}
		steps.unshift(step(current));
		current = current.parentElement;
	}
	if (current?.tagName === "BODY") {
		steps.unshift("body");
	}
	while (steps.join(" > ").length > MAX_MARK_TEXT_LENGTH) {
		steps.shift();
	}
	return steps.join(" > ");
}

function step(element: Element): string {
	const tag = element.tagName.toLowerCase();
	const parent = element.parentElement;
	if (parent === null) {
		return tag;
	}
	const sameTag = [...parent.children].filter(
		(child) => child.tagName === element.tagName,
	);
	return sameTag.length === 1
		? tag
		: `${tag}:nth-of-type(${sameTag.indexOf(element) + 1})`;
}

function cellLabel(cell: HTMLTableCellElement): string {
	const header = cell.closest("table")?.tHead?.rows[0]?.cells[cell.cellIndex];
	// A header cell can hold a second line, such as the month the period ends. Its first text
	// names the column.
	const columnName =
		header === undefined || header === cell ? "" : firstText(header);
	return [rowName(cell), columnName].filter((part) => part !== "").join(", ");
}

/**
 * The name of the row of a cell: its row header, or else the first other cell with words and no
 * digits. A value such as "$383.3B" holds letters too, so a cell with digits names no row.
 */
function rowName(cell: HTMLTableCellElement): string {
	const others = [...(cell.parentElement?.children ?? [])].filter(
		(other) => other !== cell,
	);
	const rowHeader = others.find((other) => other.tagName === "TH");
	if (rowHeader !== undefined) {
		return flatText(rowHeader);
	}
	return (
		others
			.map(flatText)
			.find((text) => /[A-Za-z]/.test(text) && !/\d/.test(text)) ?? ""
	);
}

function sectionHeading(element: Element): string {
	let current: Element | null = element.parentElement;
	while (current !== null) {
		const before = [...current.querySelectorAll("h1, h2, h3")].filter(
			(heading) =>
				heading.compareDocumentPosition(element) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		);
		const heading = before.at(-1);
		if (heading !== undefined) {
			return flatText(heading);
		}
		current = current.parentElement;
	}
	return "";
}

function firstText(element: Element): string {
	const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
	for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
		const text = (node.textContent ?? "").replace(/\s+/g, " ").trim();
		if (text !== "") {
			return text;
		}
	}
	return "";
}

function flatText(element: Element): string {
	return (element.textContent ?? "").replace(/\s+/g, " ").trim();
}

function clip(text: string): string {
	return text.length > MAX_MARK_TEXT_LENGTH
		? `${text.slice(0, MAX_MARK_TEXT_LENGTH - 1)}…`
		: text;
}
