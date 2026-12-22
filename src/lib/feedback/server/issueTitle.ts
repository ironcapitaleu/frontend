import { pageName } from "../marks";
import type { FeedbackKind } from "../questionnaire";
import type { FeedbackMark, FeedbackReport } from "../report";
import { choiceLabel } from "./issueBody";

/** The most characters of a quote, and of the list of pages, in the title of an issue. */
export const MAX_TITLE_PART_LENGTH = 60;

/** How a title counts the marks of each kind, for one mark and for several, in the order it names them. */
const KIND_COUNT_WORDS: Readonly<
	Record<FeedbackKind, { readonly one: string; readonly several: string }>
> = {
	broke: { one: "bug", several: "bugs" },
	"looks-wrong": { one: "data error", several: "data errors" },
	idea: { one: "improvement", several: "improvements" },
};

const DAY = new Intl.DateTimeFormat("en-GB", {
	day: "numeric",
	month: "short",
	timeZone: "UTC",
});

/**
 * The title of the issue of a report: the pages of its marks, what it says, and the day it arrived
 * in UTC. One mark is quoted. Several marks are counted, because no single note speaks for the
 * others. A report without marks is quoted and names no page.
 *
 * @param report - The checked report.
 * @param nowSeconds - The current time in Unix seconds.
 */
export function feedbackTitle(
	report: FeedbackReport,
	nowSeconds: number,
): string {
	const day = DAY.format(nowSeconds * 1000);
	return `[USER FEEDBACK] ${subject(report)} · ${day}`;
}

function subject(report: FeedbackReport): string {
	const [first, ...others] = report.marks;
	if (first === undefined) {
		return quoted(panelText(report));
	}
	const pages = new Set(report.marks.map((mark) => pageName(mark.page)));
	const content =
		others.length === 0 ? quoted(first.note) : markCount(report.marks);
	return `${shorten([...pages].join(", "))}: ${content}`;
}

/** The count of the marks, and of each kind the visitor picked. */
function markCount(marks: readonly FeedbackMark[]): string {
	const kinds = Object.entries(KIND_COUNT_WORDS).flatMap(([kind, words]) => {
		const count = marks.filter((mark) => mark.kind === kind).length;
		return count === 0
			? []
			: [`${count} ${count === 1 ? words.one : words.several}`];
	});
	return `${marks.length} marks${kinds.length === 0 ? "" : ` (${kinds.join(", ")})`}`;
}

/** The first written text of the panel, or the first picked choice when the visitor wrote none. */
function panelText(report: FeedbackReport): string {
	const written = [
		...report.answers.flatMap((answer) => [
			answer.detail,
			answer.other,
			answer.reason,
		]),
		report.note,
	].find((text) => text !== "");
	if (written !== undefined) {
		return written;
	}
	// A checked report without marks has a note or an answer, and an answer with no text has a choice.
	const [first] = report.answers;
	return first === undefined ? "" : choiceLabel(first, first.choices[0] ?? "");
}

function quoted(text: string): string {
	return `"${shorten(text.split("\n")[0] ?? "")}"`;
}

/** Cuts between whole characters, so an emoji at the end stays whole or goes. */
function shorten(text: string): string {
	const characters = [...text];
	return characters.length > MAX_TITLE_PART_LENGTH
		? `${characters.slice(0, MAX_TITLE_PART_LENGTH).join("")}…`
		: text;
}
