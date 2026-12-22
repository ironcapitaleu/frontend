import type { ResolvedTheme } from "../theme/theme";
import { shareableAddress } from "./address";
import type { Area } from "./markCapture";
import { windowSize } from "./pageContext";
import type { FeedbackKind } from "./questionnaire";
import { MAX_MARK_TEXT_LENGTH } from "./report";

/** The elements that make a part of the page, so an element that holds one is no single value. */
const PARTS =
	"[data-feedback-value], td, th, h1, h2, h3, h4, h5, h6, header, footer, nav, main, section, article, table, ul, ol, svg:not([aria-hidden=true])";

/** The least width or height of a drag, in CSS pixels, that marks an area and not a value. */
export const MIN_DRAG = 8;

/** One mark of a draft: a value the visitor pointed at in feedback mode, and their note about it. */
export interface DraftMark {
	readonly id: string;
	/** The page of the mark, as {@link currentPage} reads it. */
	readonly page: string;
	/** How the page looked when the visitor marked it, as {@link markSeen} writes it. */
	readonly seen: string;
	/**
	 * The text of the marked element, cut to `MAX_MARK_TEXT_LENGTH` characters, or empty when the
	 * element holds whole parts of the page, such as a card or a chart.
	 */
	readonly value: string;
	/** A CSS selector that finds the marked element again. */
	readonly selector: string;
	/** Where the value sits, such as "Cost of revenue, FY2025", or empty when the page names nothing. */
	readonly label: string;
	/** The name the visitor gave the mark, or empty when they kept the one of {@link markTitle}. */
	readonly name: string;
	/** What the mark is about, or `null` when the visitor picked no kind. */
	readonly kind: FeedbackKind | null;
	/** The answer to `MARK_QUESTION`. */
	readonly note: string;
	/** The screenshot of the marked element and the room around it, or `null` until one is taken. */
	readonly image: Blob | null;
	/**
	 * The area the visitor dragged across, from the top left corner of the marked element, or
	 * `null` for a mark on one value.
	 */
	readonly area: Area | null;
}

/** The most characters of a value that the title of a mark repeats. A longer one is a text or a list. */
const MAX_TITLE_VALUE_LENGTH = 40;

/**
 * The title of a mark: the name the visitor gave it, or else where it sits and its value, such as
 * "Cost of revenue, FY2025 · 221.0", or else its number, such as "Mark 3".
 *
 * @param mark - The mark.
 * @param number - The place of the mark in the report, from 1.
 */
export function markTitle(
	mark: Pick<DraftMark, "name" | "label" | "value">,
	number: number,
): string {
	const value = mark.value.length <= MAX_TITLE_VALUE_LENGTH ? mark.value : "";
	const place = [mark.label, value].filter((part) => part !== "").join(" · ");
	return mark.name || place || `Mark ${number}`;
}

/**
 * The name to keep for a mark: empty when the visitor cleared the field, or left the title that
 * the mark has without a name.
 *
 * @param typed - The text of the field.
 * @param mark - The mark.
 * @param number - The place of the mark in the report, from 1.
 */
export function givenName(
	typed: string,
	mark: Pick<DraftMark, "label" | "value">,
	number: number,
): string {
	const name = typed.trim();
	return name === markTitle({ ...mark, name: "" }, number) ? "" : name;
}

/**
 * The name of a page for a visitor: the ticker of a company page, or else the first part of its
 * address, such as "Side by side".
 *
 * @param page - The address of the page, without the site.
 */
export function pageName(page: string): string {
	const [section = "", symbol] = page
		.replace(/[?#].*/, "")
		.split("/")
		.filter((part) => part !== "");
	if (section === "companies" && symbol !== undefined) {
		return symbol.toUpperCase();
	}
	const words = section.replaceAll("-", " ");
	return words === "" ? "Home" : words[0]?.toUpperCase() + words.slice(1);
}

/** The attributes that name a value with no text of its own, such as a bar of a chart. */
export interface MarkName {
	readonly "data-feedback-value": string;
	readonly "data-feedback-label": string;
}

/**
 * Names a value with no text of its own, such as a bar, a slice or a point of a chart, so that a
 * mark on it holds the value and where it sits.
 *
 * @param value - The value as the chart writes it, such as `$416.2B`.
 * @param label - Where the value sits, such as `Revenue, FY2025`.
 */
export function markName(value: string, label: string): MarkName {
	return { "data-feedback-value": value, "data-feedback-label": label };
}

/**
 * The element that a click in feedback mode marks. A click on a named value of a chart marks
 * that value. A click in a table cell marks the whole cell, so the mark holds the full value and
 * not one part of its text.
 *
 * @param clicked - The element under the pointer.
 */
export function markTarget(clicked: Element): Element {
	return clicked.closest("[data-feedback-value], td, th") ?? clicked;
}

/**
 * The page the visitor sees now: its path and query, such as
 * `/companies/AAPL/financials?view=quarterly`, as {@link shareableAddress} keeps them, cut to
 * `MAX_MARK_TEXT_LENGTH` characters. A mark belongs to this page and outlines only on it.
 */
export function currentPage(): string {
	const { pathname, search } = shareableAddress(window.location.href);
	return `${pathname}${search}`.slice(0, MAX_MARK_TEXT_LENGTH);
}

/**
 * How the page looked when the visitor marked it: the theme, the window size and the time, such
 * as `dark theme, 1280 × 800 window, 2026-12-21T22:45:00.000Z`. A report refuses a mark whose
 * `seen` has any other form.
 *
 * @param theme - The theme the page shows, from the theme context.
 * @param width - The width of the window, in CSS pixels.
 * @param height - The height of the window, in CSS pixels.
 * @param time - When the visitor marked.
 */
export function markSeen(
	theme: ResolvedTheme,
	width: number,
	height: number,
	time: Date,
): string {
	return `${theme} theme, ${windowSize(width, height)} window, ${time.toISOString()}`;
}

/**
 * Reads a new mark from an element of the page.
 *
 * @param element - The element that the visitor marked.
 * @param id - The ID of the new mark.
 * @param seen - How the page looks, as {@link markSeen} writes it.
 */
export function readMark(
	element: Element,
	id: string,
	seen: string,
): DraftMark {
	return {
		id,
		page: currentPage(),
		seen,
		value: markValue(element),
		selector: cssSelector(element),
		label: markLabel(element),
		name: "",
		kind: null,
		note: "",
		image: null,
		area: null,
	};
}

/**
 * Reads a new mark of an area from the element that holds it. The area grows to hold whole each
 * value whose middle lies inside the drag. The value lists the values whose middle lies inside the
 * grown area, so the list names what the outline and the screenshot show. The label names the
 * nearest heading before the first value of the drag.
 *
 * @param element - The element that holds the grown area.
 * @param dragged - The area the visitor dragged, in CSS pixels of the viewport.
 * @param id - The ID of the new mark.
 * @param seen - How the page looks, as {@link markSeen} writes it.
 */
export function readAreaMark(
	element: Element,
	dragged: Area,
	id: string,
	seen: string,
): DraftMark {
	const bound = element.getBoundingClientRect();
	const area = areaOfWholeValues(element, dragged);
	// The element can hold the title of its card, and a heading inside it is not before it. So the
	// label comes from the first value of the drag.
	const [firstValue = element] = valuesInside(element, dragged);
	return {
		id,
		page: currentPage(),
		seen,
		value: areaValue(element, area),
		selector: cssSelector(element),
		label: sectionHeading(firstValue),
		name: "",
		kind: null,
		note: "",
		image: null,
		area: {
			left: area.left - bound.left,
			top: area.top - bound.top,
			right: area.right - bound.left,
			bottom: area.bottom - bound.top,
		},
	};
}

/**
 * Where a mark sits on the screen now, in CSS pixels of the viewport: its area, or else its
 * element.
 *
 * @param mark - The mark.
 * @param element - The marked element.
 */
export function markPlace(mark: DraftMark, element: Element): Area {
	const bound = element.getBoundingClientRect();
	if (mark.area === null) {
		return bound;
	}
	return {
		left: bound.left + mark.area.left,
		top: bound.top + mark.area.top,
		right: bound.left + mark.area.right,
		bottom: bound.top + mark.area.bottom,
	};
}

/**
 * The area between two corners of a drag.
 *
 * @param from - Where the drag starts.
 * @param to - Where the pointer is now.
 */
export function dragArea(
	from: { readonly x: number; readonly y: number },
	to: { readonly x: number; readonly y: number },
): Area {
	return {
		left: Math.min(from.x, to.x),
		top: Math.min(from.y, to.y),
		right: Math.max(from.x, to.x),
		bottom: Math.max(from.y, to.y),
	};
}

/**
 * The values inside an area, as a mark of the area holds them: the named values of a chart and
 * the table cells whose middle lies inside it, in the order of the page. An area with neither
 * holds the text of its element.
 *
 * @param element - The element that holds the area.
 * @param area - The area, in CSS pixels of the viewport.
 */
export function areaValue(element: Element, area: Area): string {
	const inside = valuesInside(element, area);
	if (inside.length === 0) {
		return markValue(element);
	}
	return clip(
		inside
			.map(markValue)
			.filter((value) => value !== "")
			.join(", "),
	);
}

/**
 * An area grown to hold each value inside it whole, so its outline cuts through none of their
 * numbers. It never shrinks, so a title or an axis that the visitor dragged across stays inside.
 *
 * @param element - The element that holds the area.
 * @param area - The area, in CSS pixels of the viewport.
 */
export function areaOfWholeValues(element: Element, area: Area): Area {
	const bounds = valuesInside(element, area).map((value) =>
		value.getBoundingClientRect(),
	);
	return {
		left: Math.min(area.left, ...bounds.map((bound) => bound.left)),
		top: Math.min(area.top, ...bounds.map((bound) => bound.top)),
		right: Math.max(area.right, ...bounds.map((bound) => bound.right)),
		bottom: Math.max(area.bottom, ...bounds.map((bound) => bound.bottom)),
	};
}

/** The named values and table cells of an element whose middle lies inside an area. */
function valuesInside(element: Element, area: Area): Element[] {
	return [...element.querySelectorAll("[data-feedback-value], td, th")].filter(
		(candidate) => {
			const bound = candidate.getBoundingClientRect();
			const x = (bound.left + bound.right) / 2;
			const y = (bound.top + bound.bottom) / 2;
			return (
				x >= area.left && x <= area.right && y >= area.top && y <= area.bottom
			);
		},
	);
}

/**
 * The value of a marked element as a mark holds it: the value its name gives, or else its text,
 * cut to `MAX_MARK_TEXT_LENGTH` characters. An element that holds whole parts of the page, such
 * as a card, a chart or the page itself, has no value. Its text runs the words of its parts
 * together, and the screenshot of the mark shows what it holds.
 *
 * @param element - The marked element.
 */
export function markValue(element: Element): string {
	const named = element.getAttribute("data-feedback-value");
	if (named !== null) {
		return clip(named);
	}
	return holdsParts(element) ? "" : clip(flatText(element));
}

/**
 * Whether an element is a chart, or holds a value, a cell, a heading, a table, a list, another
 * chart or a region of the page. An icon hidden from screen readers counts as no chart.
 */
function holdsParts(element: Element): boolean {
	return (
		element.matches("svg:not([aria-hidden=true])") ||
		element.querySelector(PARTS) !== null
	);
}

/**
 * Where a marked element sits, in the words of the page. A named value of a chart gives its own
 * label. A table cell names its row and its column, such as "Cost of revenue, FY2025". Any other
 * element names the nearest heading before it.
 *
 * @param element - The marked element.
 */
export function markLabel(element: Element): string {
	const named = element.getAttribute("data-feedback-label");
	if (named !== null) {
		return named;
	}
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
